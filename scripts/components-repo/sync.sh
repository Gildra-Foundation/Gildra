#!/usr/bin/env bash
# Publishes the kit to github.com/Gildra-Foundation/components. Options and steps: scripts/public-repo/publish.sh.
name=components
inputs=(packages/atlas-ui apps/web/app/styles/atlas-theme.css scripts/components-repo LICENSE)
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$here/../public-repo/publish.sh"
export_to() { node "$here/export.mjs" --out "$1" --strict; }
check_in() { npm ci --no-audit --no-fund --silent && npm run --silent typecheck && npm run --silent build; }
publish "$@"
