#!/bin/bash
# API-only release of a host-built image (api container + nginx reload), for a revision that leaves
# the database schema alone (release.py checks that): same lock, backup, switch without a gap,
# smoke checks and automatic rollback as deploy-web.sh (switch-lib.sh).
#   sudo bash deploy-api.sh <image> <patch> <expected-previous-image>
set -euo pipefail
usage='usage: deploy-api.sh <image> <patch> <expected-previous>'
image=${1:?$usage} patch=${2:?$usage} expected_previous=${3:?$usage}
# The second copy answers requests only: background jobs stay with the service container.
service=api port=8080 probe=/readyz prefix=API bridge_env=(-e GILDRA_API_JOBS=off)
# The transmog index takes seconds to load; until then its requests answer 503.
warm=("/v1/wow/transmog/sets?limit=1")
. "$(dirname "$(readlink -f "$0")")/switch-lib.sh"

smoke() {
  smoke_urls https://api.wowarcana.com/{livez,readyz} \
    https://wowarcana.com/api/v1/{game/products,game/entity-types,library/datasets,meta/wow/tier-list,meta/wow/mythic-plus/meta} \
    https://wowarcana.com/{,ru,ru/library/items,library/spells,ru/wow/mythic-plus/leaderboard,tier-lists,ru/wow/transmog,sitemap.xml}
}

begin "$image" "$expected_previous"
switch_service "$image"
healthy "$image"
smoke
write_manifest <<EOF
API_IMAGE=$image
API_SOURCE_REVISION=$(docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$image")
API_HOTFIX_SOURCE_REVISION=$patch
API_DEPLOYED_AT=$(date -u +%Y-%m-%dT%H:%M:%SZ)
EOF
finish "$image"
