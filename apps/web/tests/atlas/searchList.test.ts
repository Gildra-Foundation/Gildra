import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { distinguishSpells, distinctRows, searchCursor, searchListParams } from "../../components/platform/search/searchList.ts";

describe("site search: show more", () => {
  it("carries the page's query and the cursor, and leaves the default kind out", () => {
    assert.equal(searchListParams({ q: "Огненный шар", kind: "all" }, "abc_-=1").toString(), "q=%D0%9E%D0%B3%D0%BD%D0%B5%D0%BD%D0%BD%D1%8B%D0%B9+%D1%88%D0%B0%D1%80&cursor=abc_-%3D1");
    assert.equal(searchListParams({ q: "topaz", kind: "items", game: "wow" }, "c1").toString(), "q=topaz&type=items&game=wow&cursor=c1");
  });

  it("retains the selected edition when opening more results", () => {
    const next = (product: string) => searchListParams({ q: "thunderfury", kind: "items", product }, "c1");
    assert.equal(next("wow_classic_hardcore").get("product"), "wow_classic_hardcore");
    assert.equal(next("wow").has("product"), false);
  });

  it("takes a cursor from the address bar only when it looks like one", () => {
    assert.equal(searchCursor("eyJpZCI6IjEyMyJ9"), "eyJpZCI6IjEyMyJ9");
    for (const bad of ["", "a b", "../x", "a/b", "x".repeat(129), ["a", "b"], null, undefined]) assert.equal(searchCursor(bad), "", `rejected: ${JSON.stringify(bad)}`);
  });
});

it("shows one row for records a reader cannot tell apart", () => {
  const row = { id: "a", name: "Thrall", typeLabel: "NPC", href: "/a", meta: [] };
  const rows = [row, { ...row, id: "b", href: "/b" }, { ...row, id: "c", description: "The Earthen Ring" }, { ...row, id: "d", typeLabel: "Spell" }, { ...row, id: "e", meta: ["Instant"] }];
  assert.deepEqual(distinctRows(rows).map(({ id }) => id), ["a", "c", "d", "e"]);
});

it("distinguishes same-name spells after appending a page without mutating stored rows", () => {
  const row = { id: "a", name: "Огонь", typeLabel: "Заклинание", spellId: 3, href: "/a", meta: ["Огонь"] };
  assert.deepEqual(distinguishSpells([row]), [row]);
  const rows = distinctRows([row, { ...row, id: "b", spellId: 7, href: "/b" }]);
  assert.deepEqual(distinguishSpells(rows).map((entry) => entry.meta[0]), ["ID 3", "ID 7"]);
  assert.deepEqual(row.meta, ["Огонь"]);
});

it("retains namesake NPCs with different game IDs and never prints internal keys", async () => {
  const { gameIdLabel } = await import("../../lib/library/gameId.ts");
  const rows = ["234700", 234701].map(id => ({
    id: String(id), name: "Orweyna", typeLabel: "NPC", meta: [gameIdLabel(id)!], href: "/npc",
  }));
  assert.deepEqual(distinctRows(rows).map(row => row.meta), [["ID 234700"], ["ID 234701"]]);
  for (const id of ["uuid", -1, 0, "0x1", "", null]) assert.equal(gameIdLabel(id), undefined);
});

it("merges talents with the same effect across record-specific icon URLs only", () => {
  const row = { id: "a", name: "Golden Hour", typeLabel: "Talent", talent: true as const, description: "Heals", iconUrl: "/a", href: "/a", meta: [] };
  const duplicate = { ...row, id: "b", iconUrl: "/b", href: "/b" };
  assert.deepEqual(distinctRows([row, duplicate, { ...duplicate, description: "Shields" }, { ...duplicate, meta: ["Rank 2"] }]).map(r => r.id), ["a", "b", "b"]);
  assert.equal(distinctRows([row, duplicate].map(r => ({ ...r, description: "" }))).length, 2);
  assert.equal(distinctRows([row, duplicate].map(r => ({ ...r, talent: undefined, typeLabel: "Item" }))).length, 2);
});
