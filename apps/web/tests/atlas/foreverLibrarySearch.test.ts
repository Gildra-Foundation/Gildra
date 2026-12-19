import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { it } from "node:test";
import { gunzipSync } from "node:zlib";
import { FOREVER_TYPES, type ForeverSummary } from "../../lib/forever/database/contract.ts";
import { foreverSearch } from "../../lib/forever/database/server.ts";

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
