import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { materialButtonStyle, materialIconFrameStyle, materialPlaqueStyle } from "../../components/wow/shared/material/materialKit.ts";

const kits = ["kings-rest", "the-unbinding-of-kithix", "venomous-abyss", "the-voidspire", "the-dreamrift", "march-on-queldanas", "sporefall", "library", "auction"] as const;

describe("material kits", () => {
  for (const kit of kits) {
    it(`${kit}: a kit is an accent, never artwork`, () => {
      for (const style of [materialPlaqueStyle(kit), materialButtonStyle(kit)] as Record<string, string>[]) {
        assert.deepEqual(Object.keys(style), ["--material-accent"]);
        assert.match(style["--material-accent"], /^#[0-9a-f]{6}$/);
      }
    });
  }
  it("game icons keep one shape in every kit", () => {
    assert.deepEqual(materialIconFrameStyle("kings-rest", 48), materialIconFrameStyle("library", 48));
  });
});
