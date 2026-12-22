import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import * as tokens from "../../../../packages/atlas-ui/src/motionTokens.ts";

const web = new URL("../../", import.meta.url);
const kit = new URL("../../../../packages/atlas-ui/src/", import.meta.url);
const read = (base: URL, path: string) => readFileSync(new URL(path, base), "utf8");

test("scripted motion uses the CSS tempo of the atlas", () => {
  const theme = read(web, "app/styles/atlas-theme.css");
  const token = (name: string) => {
    const value = theme.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1].trim();
    assert.ok(value, `--${name} is declared`);
    return value;
  };
  const ms = (value: string) => (value.endsWith("ms") ? parseFloat(value) : parseFloat(value) * 1000);
  assert.equal(token("atlas-ease").replace(/\s+/g, ""), tokens.ATLAS_EASE.replace(/\s+/g, ""));
  assert.equal(ms(token("atlas-duration-fast")), tokens.ATLAS_DURATION_FAST);
  assert.equal(ms(token("atlas-duration")), tokens.ATLAS_DURATION);
  assert.equal(ms(token("atlas-duration-slow")), tokens.ATLAS_DURATION_SLOW);
  assert.equal(ms(token("atlas-duration-art")), tokens.ATLAS_DURATION_ART);
  assert.equal(ms(token("atlas-duration-enter")), tokens.ATLAS_DURATION_ENTER);
  assert.equal(ms(token("atlas-stagger")), tokens.ATLAS_STAGGER);
  assert.equal(ms(token("atlas-duration-sweep")), tokens.ATLAS_DURATION_SWEEP);
  assert.equal(ms(token("atlas-duration-draw")), tokens.ATLAS_DURATION_DRAW);
  assert.equal(ms(token("atlas-duration-pulse")), tokens.ATLAS_DURATION_PULSE);
  assert.equal(ms(token("atlas-duration-spin")), tokens.ATLAS_DURATION_SPIN);
});

test("shared stylesheets take their durations from the motion tokens", () => {
  const files: [URL, string][] = [
    ...readdirSync(new URL("app/styles/", web)).filter((file) => file.endsWith(".css") && file !== "talents.css").map((file): [URL, string] => [web, `app/styles/${file}`]),
    ...readdirSync(kit).filter((file) => file.endsWith(".module.css")).map((file): [URL, string] => [kit, file]),
    ...readdirSync(new URL("components/layout/", web)).filter((file) => file.endsWith(".css")).map((file): [URL, string] => [web, `components/layout/${file}`]),
    [web, "components/atlas/AtlasFrame.module.css"],
    [web, "components/platform/navigation/atlasToolbar.module.css"],
    [web, "components/motion/routeTransition.module.css"],
  ];
  // Not a motion of the UI: the progress crawl.
  const allowed = [/route-progress 2\.4s/];
  const literal: string[] = [];
  for (const [base, path] of files) {
    const css = read(base, path).replace(/\/\*[\s\S]*?\*\//g, "");
    for (const [declaration, , , value] of css.matchAll(/(transition|animation)(-duration|-delay)?\s*:([^;}]*)/g)) {
      const bare = value.replace(/var\([^)]*\)/g, "").replace(/cubic-bezier\([^)]*\)/g, "");
      const times = [...bare.matchAll(/(?:^|[\s,(])(\d*\.?\d+)(ms|s)\b/g)].filter(([, number, unit]) => Number(number) !== 0 && !(number === "1" && unit === "ms"));
      if (times.length && !allowed.some((pattern) => pattern.test(declaration))) literal.push(`${path}: ${declaration.replace(/\s+/g, " ").trim()}`);
    }
  }
  assert.deepEqual(literal, []);
});

test("a page change swaps the content at once: nothing hides it", () => {
  const runtime = read(web, "components/motion/RouteTransitionRuntime.tsx");
  assert.doesNotMatch(runtime, /ViewTransition|\.animate\(|opacity/);
  const css = read(web, "components/motion/routeTransition.module.css");
  assert.doesNotMatch(css.slice(css.indexOf(".frame"), css.indexOf(".progress")), /opacity|animation|transition/);
});
