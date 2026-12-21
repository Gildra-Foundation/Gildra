#!/bin/bash
# Live preview of this checkout: next dev with hot reload against the dev API, so an edit is on
# screen in under a second instead of after an image build. Memory and CPU are bounded.
#   bash scripts/dev-live.sh [port]      # Ctrl+C stops it; http://127.0.0.1:<port>/ru
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")/.."
port=${1:-5190}
export PATH="$HOME/.local/node-v22.23.2/bin:$PATH"
[ -d node_modules ] || npm ci --prefer-offline --no-audit --no-fund
[ -f apps/web/lib/api/schema.d.ts ] || npm run generate:api
api=$(sudo -n docker inspect wowarcana-dev-api-1 --format '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}')
echo "http://127.0.0.1:$port/ru"
# next dev rewrites this tracked file; put it back unless it already had changes.
if git diff --quiet -- apps/web/next-env.d.ts; then trap 'git checkout -q -- apps/web/next-env.d.ts' EXIT; fi
systemd-run --user --scope --quiet -p MemoryHigh=3G -p MemoryMax=4G -p CPUQuota=300% \
  env API_INTERNAL_URL="http://$api:8080" GILDRA_STAGING=1 GILDRA_DEV_ARTICLES=1 CATALOG_ACCESS_MODE=public \
  WOW_META_API_ENABLED=true CHARACTER_UPGRADES_ENABLED=true PLAUSIBLE_TRACKING=off NEXT_TELEMETRY_DISABLED=1 \
  npm run dev -w @gildra/web -- --hostname 127.0.0.1 --port "$port"
