#!/usr/bin/env node
// Every static check and unit test of the site at once: one line per check, details only for what failed.
// Run: npm run verify            all of it (about two minutes, the first run is longer)
//      npm run verify -- lint    only the named ones
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const web = path.resolve(import.meta.dirname, "..");
const root = path.resolve(web, "../..");
const cache = path.join(root, "node_modules/.cache/verify");
fs.mkdirSync(cache, { recursive: true });

/** Unit tests: every tests/<area>/*.test.ts or .mjs. The auction's own suites need its engine and run from tests/auction. */
const suites = fs.readdirSync(path.join(web, "tests")).filter((area) => area !== "seo" && area !== "auction")
  .flatMap((area) => fs.statSync(path.join(web, "tests", area)).isDirectory() ? fs.readdirSync(path.join(web, "tests", area)).filter((file) => /\.test\.(ts|mjs)$/.test(file)).map((file) => `tests/${area}/${file}`) : []);
const engine = path.join(root, "packages/farsight");
const engineSuites = fs.readdirSync(path.join(engine, "tests")).filter((file) => file.endsWith(".test.ts")).map((file) => `tests/${file}`);
/** name → [folder, command]; the slow ones start first and two run at a time beside the quick ones. */
const checks = {
  types: [root, `npx tsc --noEmit -p apps/web --incremental --tsBuildInfoFile ${cache}/web.tsbuildinfo`],
  lint: [root, `npx eslint apps/web packages --quiet --cache --cache-location ${cache}/eslint`],
  tests: [web, `node --experimental-strip-types --no-warnings --import ./tests/atlas/resolve.mjs --test --test-concurrency=4 ${suites.join(" ")}`],
  farsight: [engine, `npx tsc -p . && node --experimental-strip-types --no-warnings --import ./tests/resolve.mjs --test ${engineSuites.join(" ")}`],
  modules: [web, "node scripts/check-modules.mjs"],
  tokens: [web, "node scripts/check-atlas-tokens.mjs"],
  routes: [web, "npm run --silent routes:check"],
  valyro: [root, "npm run --silent valyro:check"],
};

const asked = process.argv.slice(2);
const unknown = asked.filter((name) => !checks[name]);
if (unknown.length) { console.error(`no such check: ${unknown.join(", ")}; there are: ${Object.keys(checks).join(", ")}`); process.exit(2); }
const queue = Object.entries(checks).filter(([name]) => !asked.length || asked.includes(name));

const NOISE = /^\s*(ok \d+|#|---|\.\.\.|duration_ms|type:|\d+\.\.\d+|TAP version|$)/;
let failed = 0;
function run([name, [cwd, command]]) {
  const started = Date.now();
  return new Promise((done) => {
    let output = "";
    const child = spawn(command, { cwd, shell: true, env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" } });
    child.stdout.on("data", (chunk) => { output += chunk; });
    child.stderr.on("data", (chunk) => { output += chunk; });
    child.on("close", (code) => {
      const seconds = Math.round((Date.now() - started) / 1000);
      console.log(`${code ? "FAIL" : "ok  "} ${name} ${seconds}s`);
      if (code) {
        failed += 1;
        const log = path.join(cache, `${name}.log`);
        fs.writeFileSync(log, output);
        const lines = output.split("\n").filter((line) => !NOISE.test(line));
        console.log(lines.slice(0, 40).map((line) => `     ${line.slice(0, 240)}`).join("\n"));
        if (lines.length > 40) console.log(`     … ${lines.length - 40} more lines in ${path.relative(root, log)}`);
      }
      done();
    });
  });
}
const worker = async () => { for (let next = queue.shift(); next; next = queue.shift()) await run(next); };
await Promise.all([worker(), worker(), worker()]);
process.exit(failed ? 1 : 0);
