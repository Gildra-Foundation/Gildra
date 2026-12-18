#!/usr/bin/env bash
# Called in a clean checkout on a GitHub-hosted runner.
set -euo pipefail
name=${1:?expected before or after}
port=3199
npm ci --prefer-offline --no-audit --no-fund
npm run generate:api
npm run build
npx playwright install --with-deps chromium

# Resolve Playwright from the checkout being measured.
cp "$RUNNER_TEMP/dev-perf-sample.mjs" apps/web/scripts/dev-perf-sample.mjs
(
  cd apps/web
  next_bin=$(node -p 'require.resolve("next/dist/bin/next")')
  exec node "$next_bin" start -H 127.0.0.1 -p "$port"
) &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
curl -fsS --retry 20 --retry-connrefused --retry-delay 1 "http://127.0.0.1:$port/wow/raids" >/dev/null
node apps/web/scripts/dev-perf-sample.mjs "$port" "$RUNNER_TEMP/$name.json"
