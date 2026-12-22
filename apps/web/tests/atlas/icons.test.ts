import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { register } from "node:module";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import type { AtlasIconComponent } from "../../../../packages/atlas-ui/src/icons/AtlasIcon";

// Node's type stripping has no JSX: compile the kit's .tsx files on import.
register("data:text/javascript," + encodeURIComponent(`
  import { readFileSync } from "node:fs";
  import ts from ${JSON.stringify(import.meta.resolve("typescript"))};
  export async function load(url, context, nextLoad) {
    if (!url.endsWith(".tsx")) return nextLoad(url, context);
    const compilerOptions = { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX };
    return { format: "module", shortCircuit: true, source: ts.transpileModule(readFileSync(new URL(url), "utf8"), { compilerOptions }).outputText };
  }
`));

const icons = new URL("../../../../packages/atlas-ui/src/icons/", import.meta.url);
const gameIcons = ("Tank Healer Damage Melee Ranged Interrupt Dispel Purge Enrage Stop Dodge Defensive Spread Stack Frontal Adds " +
  "Bloodlust Boss Elite Pull Keystone Timer Affix Forces Route Entrance Loot Death").split(" ").map(name => `${name}Icon`);

for (const set of ["game", "sections"]) {
  const file = new URL(`${set}.tsx`, icons);
  if (set !== "game" && !existsSync(file)) continue;
  const drawn = Object.entries(await import(file.href) as Record<string, unknown>)
    .filter((entry): entry is [string, AtlasIconComponent] => entry[0].endsWith("Icon") && typeof entry[1] === "function");

  describe(`icons/${set}`, () => {
    it("exports its icons under unique names", () => {
      assert.ok(drawn.length > 0);
      if (set === "game") assert.deepEqual(drawn.map(([name]) => name).sort(), [...gameIcons].sort());
      const names = drawn.map(([, Icon]) => /data-atlas-icon="([^"]+)"/.exec(renderToStaticMarkup(createElement(Icon)))?.[1]);
      assert.equal(new Set(names).size, drawn.length);
    });
    it("takes no colour from outside the text", () => {
      assert.doesNotMatch(readFileSync(file, "utf8"), /["'`]#[\da-f]{3,8}["'`]|\b(?:rgb|hsl|oklch)a?\(|url\(/i);
    });
    for (const [name, Icon] of drawn) it(name, () => {
      const plain = renderToStaticMarkup(createElement(Icon));
      const titled = renderToStaticMarkup(createElement(Icon, { title: "Название" }));
      assert.match(plain, /^<svg[^>]* viewBox="0 0 24 24"/);
      assert.match(plain, /<(?:path|circle|rect|line|ellipse|polygon|polyline)\b/);
      for (const [, colour] of plain.matchAll(/ (?:fill|stroke)="([^"]*)"/g)) assert.ok(["none", "currentColor"].includes(colour), colour);
      assert.doesNotMatch(plain, /#[\da-f]{3,8}\b| id="|<(?:text|filter|linearGradient|radialGradient|image|style)\b/i);
      assert.match(plain, /^<svg[^>]* aria-hidden="true"/);
      assert.doesNotMatch(plain, /role=|<title>/);
      assert.match(titled, /^<svg[^>]* role="img"[^>]*><title>Название<\/title>/);
      assert.doesNotMatch(titled, /aria-hidden/);
    });
  });
}
