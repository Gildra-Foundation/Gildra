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
cp "$RUNNER_TEMP"/dev-perf-{sample,timings}.mjs apps/web/scripts/
# Local synthetic sessions only. Both revisions use the same fixture and probe.
export DEV_PERF_FIXTURE=1 AUTH_TRUST_HOST=true AUTH_URL="http://127.0.0.1:$port"
export BATTLENET_CLIENT_ID=fixture BATTLENET_CLIENT_SECRET=fixture
AUTH_SECRET=$(node -p "require('node:crypto').randomBytes(32).toString('hex')")
export AUTH_SECRET
(
  cd apps/web
  next_bin=$(node -p 'require.resolve("next/dist/bin/next")')
  exec node --require "$RUNNER_TEMP/dev-perf-fixture.cjs" "$next_bin" start -H 127.0.0.1 -p "$port"
) &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
curl -fsS --retry 20 --retry-connrefused --retry-delay 1 "http://127.0.0.1:$port/wow/raids" >/dev/null
node apps/web/scripts/dev-perf-sample.mjs "$port" "$RUNNER_TEMP/$name.json"
node apps/web/scripts/dev-perf-timings.mjs "$port" "$RUNNER_TEMP/$name-timings.json"
