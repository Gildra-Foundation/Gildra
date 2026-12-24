#!/usr/bin/env bash
# Publishes the map engine to github.com/Gildra-Foundation/farsight. Options and steps: scripts/public-repo/publish.sh.
name=farsight
inputs=(packages/farsight scripts/farsight-repo LICENSE)
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$here/../public-repo/publish.sh"
export_to() { node "$here/export.mjs" "$1"; }
# (`npm ci` builds the package too.)
check_in() { npm ci --no-audit --no-fund --silent && npm run --silent typecheck && npm test --silent >/dev/null && npm run --silent build:demo >/dev/null; }
publish "$@"
