import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { it } from "node:test";
import { gunzipSync } from "node:zlib";
import { FOREVER_TYPES, type ForeverSummary } from "../../lib/forever/database/contract.ts";
import { foreverRecord, foreverSearch, libraryNeighbors } from "../../lib/forever/database/server.ts";

const normalize = (value: string) => value.normalize("NFKC").toLocaleLowerCase().replace(/ё/g, "е").replace(/[’`]/g, "'");

for (const type of FOREVER_TYPES) {
  it(`keeps ${type} search order, bilingual matches and page boundaries on cache hits`, async () => {
    const bytes = readFileSync(new URL(`../../data/wow/forever/database/${type}/index.json.gz`, import.meta.url));
    const index: ForeverSummary[] = JSON.parse(gunzipSync(bytes).toString());
    const names = index.map(row => normalize(`${row.name.en} ${row.name.ru ?? ""}`));
    const last = index[index.length - 1];
    for (const q of ["", "a", "МЕЧ", "огн", "a  e", "a a", "of shadow", "shadow of", "и клинок", last.name.en, "zzzz-no-match"]) {
      const terms = normalize(q.trim().slice(0, 120)).split(/\s+/).filter(Boolean);
      const matches = index.filter((_, i) => terms.every(term => names[i].includes(term)));
      for (const page of [1, 2, 9999999, 1]) {
        const actual = await foreverSearch({ type, q, page: String(page) });
        const expectedPage = Math.min(page, Math.max(1, Math.ceil(matches.length / 48)));
        assert.equal(actual.total, matches.length);
        assert.equal(actual.page, expectedPage);
        const expected = matches.slice(48 * (expectedPage - 1), 48 * expectedPage);
        assert.deepEqual(actual.records.map(row => row.id), expected.map(row => row.id));
      }
    }
  });
}

it("isolates quality, level, relation and category filters in the search cache", async () => {
  const all = await foreverSearch({ type: "item" });
  const selected = all.records.find(row => row.category && row.quality !== undefined)!;
  const query = { category: selected.category, quality: String(selected.quality) };
  const filtered = await foreverSearch(query);
  assert.ok(filtered.total > 0 && filtered.total < all.total);
  assert.ok(filtered.records.every(row => row.quality === selected.quality));
  assert.equal((await foreverSearch({ ...query, minLevel: "80", maxLevel: "1" })).total, 0);
  assert.equal((await foreverSearch({ ...query, related: "invalid" })).total, 0);
  assert.deepEqual(await foreverSearch(query), filtered);
});

it("offers distinct localized links without changing list order or duplicating direct relations", async () => {
  for (const [type, id] of [["item", 10590], ["item", 272001], ["spell", 1216350], ["npc", 46], ["quest", 9], ["recipe", 2149]] as const) {
    const current = await foreverRecord(type, id);
    assert.ok(current);
    const first = await foreverSearch({ type });
    for (const lang of ["en", "ru"] as const) {
      const neighbors = await libraryNeighbors(current, lang, 12);
      assert.equal(neighbors.length, 12);
      assert.equal(new Set([current, ...neighbors].map(row => normalize(row.name[lang] || row.name.en))).size, 13);
      assert.ok(neighbors.every(row => row.type === type && row.id !== id));
      assert.ok(!neighbors.some(row => current.relations.some(edge => edge.type === type && edge.id === row.id)));
    }
    assert.deepEqual(await foreverSearch({ type }), first);
  }
});

it("keeps mount variants first and skips a variant already linked from the card", async () => {
  const mount = await foreverRecord("spell", 1309346);
  assert.ok(mount);
  const links = await libraryNeighbors({ ...mount, relations: [{ type: "spell", id: 1309347, kind: "variant" }] }, "ru", 3);
  assert.deepEqual(links.map(row => row.id), [1309348, 1309349, 1309350]);
  assert.deepEqual(await libraryNeighbors(mount, "en", 0), []);
});

it("counts the applied spell range separately from name-only matches in both languages", async () => {
  for (const q of ["огонь", "fire"]) {
    const query = { type: "spell", q };
    const byName = await foreverSearch(query);
    assert.ok(byName.total > 0);
    const empty = await foreverSearch({ ...query, minLevel: "99", maxLevel: "99" });
    assert.equal(empty.total, 0);
    assert.deepEqual(empty.records, []);
    assert.equal((await foreverSearch(query)).total, byName.total);
  }
});
