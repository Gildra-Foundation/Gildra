# Shared by deploy-web.sh and deploy-api.sh: replace one compose service of production without a
# gap, smoke requests in small batches, automatic rollback. Sourced, not run. The caller sets:
#   service     compose service (web | api)       port   its port
#   probe       path that answers when it is up   prefix manifest prefix (WEB | API)
#   patch       release label                     bridge_env  extra `compose run` arguments (array)
#   warm        paths the image loads into memory on first use (array): a new container gets them
#               before it is relied on
ca=$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/origin-ca.pem
root=${GILDRA_ROOT:-/opt/gildra}  # set by the tests; sudo drops it
manifest=$root/current-release.env
backup=$root/$patch-previous.env
lock=${GILDRA_LOCK:-/run/lock/gildra-deploy.lock}
bridge=gildra-$service-bridge
armed=false
smoke_pids=()

compose() {
  docker compose --project-directory "$root" --env-file "$root/.env" --env-file "$manifest" \
    -f "$root/compose.yml" -f "$root/compose.prod.yml" -f "$root/compose.runtime.yml" "$@"
}

# compose with <image> in place of the one in the manifest
with_image() {
  local image=$1
  shift
  ( export "${prefix}_IMAGE=$image"; compose "$@" )
}

healthy() {
  local container observed health
  container=$(compose ps -q "$service") || return 1
  [ -n "$container" ] || return 1
  observed=$(docker inspect --format '{{.Config.Image}}' "$container") || return 1
  [ "$observed" = "$1" ] || return 1
  health=$(docker inspect --format '{{.State.Health.Status}}' "$container") || return 1
  [ "$health" = healthy ] || return 1
}

reload_nginx() {
  local nginx
  nginx=$(compose ps -q nginx) || return 1
  [ -n "$nginx" ] || return 1
  docker exec "$nginx" nginx -t >/dev/null 2>&1 || return 1
  docker exec "$nginx" nginx -s reload >/dev/null || return 1
}

# <container> <seconds> <path>...: wait until the container answers every path.
answers() {
  local container=$1 deadline=$((SECONDS + $2)) address path
  shift 2
  address=$(docker inspect --format '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' "$container") || return 1
  for path in "$@"; do
    until curl --silent --fail --max-time 15 --output /dev/null "http://$address:$port$path"; do
      [ "$SECONDS" -lt "$deadline" ] || return 1
      [ "$(docker inspect --format '{{.State.Running}}' "$container" 2>/dev/null)" = true ] || return 1
      sleep 0.2
    done
  done
}

# The new image next to the old one under the service's own name. nginx learns both addresses on
# reload and passes a request to the other one when the first refuses it, so no request meets a
# closed port while the service container is replaced (19 of 22 deploys answered 502 before).
# A new image that does not start is found here, before production is touched.
bridge_up() {
  docker rm -f "$bridge" >/dev/null 2>&1 || true
  with_image "$1" run -d --no-deps --pull never --use-aliases --name "$bridge" "${bridge_env[@]}" "$service" >/dev/null || return 1
  answers "$bridge" "${GILDRA_BRIDGE_WAIT:-90}" "$probe" "${warm[@]}"
}

# SIGTERM first: the server finishes the requests it has and closes its port, so nginx sees a
# refusal and passes on. A killed container vanishes with its requests (502 or a hung request).
bridge_down() {
  local address pid
  address=$(docker inspect --format '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' "$bridge" 2>/dev/null) || return 0
  # Refuse new connections for a moment while the container still answers: every nginx worker
  # that tries it is refused at once, goes to the other address and stops trying this one.
  pid=$(docker inspect --format '{{.State.Pid}}' "$bridge" 2>/dev/null) || pid=0
  if [ "$pid" -gt 0 ] && nsenter --target "$pid" --net iptables -I INPUT -p tcp --dport "$port" --syn -j REJECT --reject-with tcp-reset 2>/dev/null; then sleep 1.5; fi
  docker stop --time 20 "$bridge" >/dev/null || true
  docker rm -f "$bridge" >/dev/null || return 1
  forget_address "$address"
  reload_nginx
}

# nginx keeps the hardware address of a container that is gone and would wait a minute for it to
# answer. Without the entry the connection fails within three seconds and goes to the other address.
forget_address() {
  local pid
  [ -n "$1" ] || return 0
  pid=$(docker inspect --format '{{.State.Pid}}' "$(compose ps -q nginx)" 2>/dev/null) || return 0
  nsenter --target "$pid" --net ip neigh flush to "$1" 2>/dev/null || true
}

recreate() {
  with_image "$1" up -d --no-deps --no-build --pull never --wait --wait-timeout 180 "$service"
}

# Replace the service container with <image> without a gap. The second container stays until the
# service container has loaded what it keeps in memory.
switch_service() {
  bridge_up "$1" || { echo "$patch: the new image did not start next to production" >&2; return 1; }
  reload_nginx || return 1
  recreate "$1" || return 1
  reload_nginx || return 1
  [ "${#warm[@]}" -eq 0 ] || answers "$(compose ps -q "$service")" 90 "${warm[@]}" || return 1
  bridge_down
}

drain_smoke() {
  local pid status=0
  for pid in "${smoke_pids[@]}"; do wait "$pid" || status=1; done
  smoke_pids=()
  return "$status"
}

# GET every URL through the production nginx on this host, four at a time.
smoke_urls() {
  local url
  for url in "$@"; do
    curl --fail --silent --show-error --cacert "$ca" --retry 5 --retry-delay 2 --max-time 20 \
      --resolve wowarcana.com:443:127.0.0.1 --resolve api.wowarcana.com:443:127.0.0.1 "$url" >/dev/null &
    smoke_pids+=("$!")
    if [ "${#smoke_pids[@]}" -ge 4 ]; then
      drain_smoke || { echo "smoke batch failed near: $url" >&2; return 1; }
    fi
  done
  drain_smoke || { echo "smoke batch failed" >&2; return 1; }
}

# The manifest with its <prefix>_ lines replaced by those on stdin; every other line stays.
write_manifest() {
  python3 -c '
from pathlib import Path
import os, sys
manifest, prefix = Path(sys.argv[1]), sys.argv[2] + "_"
new = manifest.with_name(manifest.name + ".new-" + prefix.lower() + str(os.getpid()))
mine = [x for x in sys.stdin.read().splitlines() if x.startswith(prefix)]
if not any(x.startswith(prefix + "IMAGE=") and len(x) > len(prefix) + 6 for x in mine): sys.exit("no image line for the manifest")
other = [x for x in manifest.read_text().splitlines() if not x.startswith(prefix)]
fd = os.open(new, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
with os.fdopen(fd, "w") as stream: stream.write("\n".join(other + mine) + "\n"); stream.flush(); os.fsync(stream.fileno())
os.replace(new, manifest)
' "$manifest" "$prefix"
}

rollback() {
  echo "$patch: restoring $previous" >&2
  # Without a gap as well; when a second container cannot start, the plain way.
  switch_service "$previous" || { recreate "$previous" && reload_nginx && bridge_down; } || return 1
  healthy "$previous" || return 1
  write_manifest < "$backup" || return 1
  smoke || return 1
  echo "$patch: rollback verified" >&2
}

on_exit() {
  local status=$?
  trap - EXIT HUP INT TERM
  drain_smoke || true
  if [ "$status" -ne 0 ] && [ "$armed" = true ]; then rollback || { echo "$patch: ROLLBACK FAILED" >&2; status=2; }; fi
  bridge_down || true
  exit "$status"
}

# <image> <expected previous image>: nobody else deploys, production is what the release was made for.
begin() {
  exec 9>"$lock"
  flock -n 9 || { echo "$patch: another deployment is running" >&2; exit 1; }
  [ "$(docker image inspect --format '{{index .Config.Labels "net.gildra.patch"}}' "$1")" = "$patch" ]
  previous=$(sed -n "s/^${prefix}_IMAGE=//p" "$manifest")
  [ "$previous" = "$2" ] || { echo "production changed: manifest ${prefix}_IMAGE=$previous" >&2; exit 1; }
  docker image inspect "$previous" >/dev/null
  healthy "$previous"
  smoke
  umask 077
  [ ! -e "$backup" ]
  cp -n "$manifest" "$backup"
  armed=true
  trap on_exit EXIT
  trap 'exit 129' HUP; trap 'exit 130' INT; trap 'exit 143' TERM
}

finish() {
  armed=false
  trap - EXIT HUP INT TERM
  echo "$patch: $1 is live, smoke checks passed; previous image $previous kept for rollback ($backup)"
}
