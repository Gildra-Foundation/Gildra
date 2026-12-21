#!/usr/bin/env bash
# Called in a clean checkout on a GitHub-hosted runner.
set -euo pipefail
name=${1:?expected before or after}
step=${2:?expected build or measure}
port=3199
if [ "$step" = build ]; then
  npm ci --prefer-offline --no-audit --no-fund
  # The previous revision was built by its own run (cache dev-build-<sha>, same
  # path, same runner image): measure that build instead of making it again.
  if [ -f apps/web/.next/BUILD_ID ]; then echo "Reusing the saved build of $name"; exit 0; fi
  npm run generate:api
  # Types are checked by the "types" job beside this one.
  GILDRA_TYPECHECK_STAGE=1 GILDRA_BUILD_CPUS=$(nproc) npm run build
  exit 0
fi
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
