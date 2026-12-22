// Library addresses of the season's spells, items and bosses, looked up by game ID.
// node scripts/sync-mythic-library-links.mjs [origin]  → data/wow/mythic-reviews/library-links.json
import { readFileSync, writeFileSync } from "node:fs";

const origin = process.argv[2] ?? "https://wowarcana.com";
const dir = new URL("../data/wow/mythic-reviews/", import.meta.url);
const read = (name) => JSON.parse(readFileSync(new URL(name, dir)));
const combat = Object.values(read("combat.json")), guides = Object.values(read("fieldGuide.json"));
const wanted = {
  spells: [...new Set(combat.flatMap((d) => d.enemies.flatMap((e) => e.abilities.map((a) => a.spellId))))],
  items: [...new Set(guides.flatMap((g) => g.loot.map((x) => x.id)))],
  encounters: [...new Set(guides.flatMap((g) => g.bosses.map((b) => b.id)))],
};

/** Journal numbers are short and match many records, so bosses are searched by name; the ID still decides. */
const bossName = Object.fromEntries(guides.flatMap((g) => g.bosses.map((b) => [b.id, b.name])));

async function find(dataset, id, lang) {
  const query = dataset === "encounters" ? bossName[id][lang] : id;
  const url = `${origin}/api/platform/library/suggest?dataset=${dataset}&q=${encodeURIComponent(query)}&lang=${lang}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch(url, { signal: AbortSignal.timeout(20_000) }).catch(() => null);
    if (response?.ok) return (await response.json()).records.find((r) => r.externalId === id);
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  throw new Error(`${dataset} ${id} ${lang}: no answer`);
}

const slug = (record) => decodeURIComponent(record.href.split("/").at(-1));
const out = {};
for (const [dataset, ids] of Object.entries(wanted)) {
  out[dataset] = {};
  const queue = ids.toSorted((a, b) => a - b);
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let id; (id = queue.shift()); ) {
      const [en, ru] = await Promise.all([find(dataset, id, "en"), find(dataset, id, "ru")]);
      if (en) out[dataset][id] = [en.id, slug(en), slug(ru ?? en)];
    }
  }));
  console.log(dataset, Object.keys(out[dataset]).length, "/", ids.length);
}
writeFileSync(new URL("library-links.json", dir), JSON.stringify(out) + "\n");
