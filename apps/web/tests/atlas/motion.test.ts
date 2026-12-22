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
    [web, "components/platform/navigation/wowVersionStrip.module.css"],
    [web, "components/platform/locale/localeSwitch.module.css"],
    [web, "components/database/catalogTooltip.css"],
    [web, "components/arcana/navigation.module.css"],
    [web, "components/motion/routeTransition.module.css"],
  ];
  // Not a motion of the UI: the progress crawl.
  const allowed = [/(route|locale)-progress 2\.4s/];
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

test("a page change swaps the content at once and softens it with the compositor only", () => {
  const css = read(web, "components/motion/routeTransition.module.css");
  assert.doesNotMatch(css.slice(css.indexOf(".frame"), css.indexOf(".progress")), /opacity|animation|transition/);
  const handOver = read(web, "components/motion/pageHandOver.ts");
  for (const source of [handOver, read(web, "components/motion/RouteTransitionRuntime.tsx"), read(kit, "motion.ts")]) {
    assert.doesNotMatch(source, /ViewTransition/, "no snapshot of the page is taken");
    // Animated properties: opacity, translate and transform; a size or a filter would lay out or repaint every frame.
    for (const [, frames] of source.matchAll(/\.animate\(\s*([\s\S]*?)\],\s*\{/g)) assert.doesNotMatch(frames, /\b(width|height|top|left|filter|clipPath|margin):/);
  }
  assert.match(handOver, /ATLAS_DURATION_SLOW/);
  // Content is readable in its first frame, however long a busy page holds it.
  assert.ok(Number(read(kit, "motion.ts").match(/const DIM = ([\d.]+)/)?.[1]) >= 0.4);
});

test("every switch slides its mark with the one shared movement", () => {
  const using = ["components/platform/navigation/WowVersionStrip.tsx", "components/platform/navigation/WorkspaceNavigatorContent.tsx", "components/arcana/Navigation.tsx",
    "components/wow/shared/rankings/RankParts.tsx", "components/wow/professions/ProfessionPage.tsx", "components/wow/forever/shared/ForeverTabs.tsx",
    "components/talents/TreeTabs.tsx", "components/TalentCalculator.tsx"];
  for (const path of using) assert.match(read(web, path), /AtlasGlide|useGlide/, path);
  assert.match(read(kit, "AtlasTabs.tsx"), /useGlide/);
});
