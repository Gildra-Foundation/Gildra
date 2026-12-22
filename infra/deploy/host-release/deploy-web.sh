#!/bin/bash
# Web-only release of a host-built image to wowarcana.com (web container + nginx reload):
# deployment lock, previous manifest kept as /opt/gildra/<patch>-previous.env, smoke checks
# through nginx, automatic rollback (switch-lib.sh, docs/releases.md).
#   sudo bash deploy-web.sh <image> <patch> <expected-previous-image> <checks.tsv|/dev/null>
# Called by release.py (gildra-ship skill). checks.tsv: "path<TAB>substring" markers of the release.
set -euo pipefail
usage='usage: deploy-web.sh <image> <patch> <expected-previous> [checks.tsv]'
image=${1:?$usage} patch=${2:?$usage} expected_previous=${3:?$usage} checks=${4:-/dev/null}
service=web port=3000 probe=/ prefix=WEB bridge_env=() warm=()
. "$(dirname "$(readlink -f "$0")")/switch-lib.sh"

smoke() {
  local site=https://wowarcana.com
  smoke_urls $(printf "$site%s\n" \
      / /ru /wow /ru/wow /login /ru/login /tier-lists /ru/tier-lists /database /ru/database \
      /sitemap.xml /wow/raids /ru/wow/raids /wow/raids/venomous-abyss /ru/wow/raids/venomous-abyss \
      /wow/mythic-plus /ru/wow/mythic-plus /wow/mythic-plus/meta /ru/wow/mythic-plus/meta \
      /ru/wow/characters /ru/talents/fury-warrior /ru/search /library /ru/library /ru/privacy \
      /wow/auction /ru/wow/auction /wow/lairs /ru/wow/dungeons /ru/wow/gear \
      /ru/wow/rotation/fury-warrior) \
    https://api.wowarcana.com/readyz
}

begin "$image" "$expected_previous"
switch_service "$image"
healthy "$image"
smoke
# Markers of this release (checks.tsv); the catalog API may be briefly busy, so retry.
body=$(mktemp)
markers_ok() {
  local path needle
  while IFS=$'\t' read -r path needle; do
    [ -n "$path" ] && [ -n "$needle" ] && [ "${path#\#}" = "$path" ] || continue
    curl --fail --silent --show-error --cacert "$ca" --max-time 30 --resolve wowarcana.com:443:127.0.0.1 "https://wowarcana.com$path" > "$body" || return 1
    grep -Fq -- "$needle" "$body" || { echo "marker missing: $path $needle" >&2; return 1; }
  done < "$checks"
}
for attempt in 1 2 3 4 5 6; do markers_ok && break; [ "$attempt" = 6 ] && { echo "release markers failed" >&2; exit 1; }; sleep 10; done
rm -f "$body"
# Routes removed on purpose stay 404.
for path in /blueprints /analytics /ru/analytics /games/world-of-warcraft /wow/articles /reader /cms-preview; do
  code=$(curl --silent --output /dev/null --write-out '%{http_code}' --cacert "$ca" --max-time 20 --resolve wowarcana.com:443:127.0.0.1 "https://wowarcana.com$path")
  [ "$code" = 404 ] || { echo "expected 404 for $path, got $code" >&2; exit 1; }
done

write_manifest <<EOF
WEB_IMAGE=$image
WEB_SOURCE_REVISION=$(docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$image")
WEB_HOTFIX_SOURCE_REVISION=$patch
WEB_DEPLOYED_AT=$(date -u +%Y-%m-%dT%H:%M:%SZ)
EOF
finish "$image"
