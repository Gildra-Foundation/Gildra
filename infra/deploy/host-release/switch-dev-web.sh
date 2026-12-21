#!/bin/bash
# Point the web container of dev.wowarcana.com at <image>; put the previous image back if the new
# one does not become healthy. Called by release.py dev.
#   sudo bash switch-dev-web.sh <image> <revision> [/opt/wowarcana-dev]
set -euo pipefail
image=${1:?image}; revision=${2:?revision}; root=${3:-/opt/wowarcana-dev}
cd "$root"
exec 9>"$root/deploy-web.lock"
flock -w 120 9 || { echo 'another dev switch is running' >&2; exit 1; }
[ "$(docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$image")" = "$revision" ]
previous=$(sed -n 's/^DEV_WEB_IMAGE=//p' .env)
[ -n "$previous" ]

point() {
  local new
  new=$(mktemp "$root/.env.XXXXXX")
  sed "s|^DEV_WEB_IMAGE=.*|DEV_WEB_IMAGE=$1|" .env > "$new"
  chmod 600 "$new"
  mv -f "$new" .env
  docker compose up -d --no-deps --no-build --pull never --wait --wait-timeout 120 web
}

works() {
  local path
  for path in /ru /wow /ru/wow/raids /wow/forever; do
    curl --fail --silent --show-error --max-time 20 --output /dev/null "http://127.0.0.1:3240$path" || return 1
  done
}

if point "$image" && works; then
  echo "dev runs $image (previous: $previous)"
  exit 0
fi
echo "dev: $image is not healthy, restoring $previous" >&2
docker compose logs --tail 30 web >&2 || true
point "$previous" && works && echo "dev: $previous is back" >&2
exit 1
