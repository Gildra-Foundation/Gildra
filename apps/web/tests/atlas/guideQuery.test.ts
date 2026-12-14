import test from "node:test";
import assert from "node:assert/strict";
import { guideLink } from "../../components/wow/forever/guideQuery.ts";

test("filter edits preserve the open chapter, selected boss and other parameters", () => {
  const page = "https://example.test/x?boss=3&mapFloor=2#route";
  const changed = guideLink(page, { q: "Огонь + лёд", level: "30" });
  assert.equal(new URL(changed).searchParams.get("q"), "Огонь + лёд");
  assert.equal(guideLink(changed, { q: "", level: undefined }), page);
  assert.equal(guideLink(page, { boss: "1" }, "loot"), "https://example.test/x?boss=1&mapFloor=2#loot");
});
