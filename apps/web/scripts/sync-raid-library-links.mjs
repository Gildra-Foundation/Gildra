// Library addresses of the raid guides' spells and enemies, looked up by game ID.
// node --experimental-strip-types --no-warnings --import ./tests/atlas/resolve.mjs scripts/sync-raid-library-links.mjs [origin]
//   → data/wow/raid-reviews/library-links.json: { spells: { [spellId]: [recordId, slugEn, slugRu, icon?] }, npcs: … }
//   → public/assets/wow/raids/spell-icons/<spellId>.jpg|png for the abilities whose guide has no picture of its own
import { mkdirSync, writeFileSync } from "node:fs";
import { dreamriftGuide } from "../lib/data/wow/raid/dreamriftGuide.ts";
import { queldanasGuide } from "../lib/data/wow/raid/queldanasGuide.ts";
import { sporefallGuide } from "../lib/data/wow/raid/sporefallGuide.ts";
import { venomousGuide } from "../lib/data/wow/raid/venomousGuide.ts";
import { voidspireVideoGuides } from "../lib/data/wow/raid/voidspireVideoGuide.ts";
import { voidspireInterruptTargets } from "../lib/data/wow/raid/voidspireInterruptTargets.ts";
import { kithixEnemies } from "../components/wow/raid/kithixGuideData.ts";
import voidspireRecords from "../components/wow/raid/voidspireBossRecords.json" with { type: "json" };
import { voidspireReviewedPulls } from "../components/wow/raid/voidspireReviewedPulls.ts";

const origin = process.argv[2] ?? "https://wowarcana.com";
const spells = new Set(), npcs = new Set(), iconless = new Set();
for (const boss of [dreamriftGuide, ...queldanasGuide.bosses, sporefallGuide, ...venomousGuide.bosses]) {
  for (const mechanic of boss.mechanics) { spells.add(mechanic.spellId); if (!mechanic.spellIcon) iconless.add(mechanic.spellId); }
  for (const add of boss.adds) { npcs.add(add.npcId); if (add.cast) spells.add(add.cast.spellId); }
}
for (const boss of voidspireVideoGuides) for (const { spellId } of boss.mechanics) { spells.add(spellId); if (!voidspireRecords.spells[spellId]) iconless.add(spellId); }
for (const target of Object.values(voidspireInterruptTargets).flatMap((boss) => Object.values(boss))) {
  spells.add(target.spellId);
  for (const enemy of target.enemies) npcs.add(enemy.npcId);
}
for (const enemy of kithixEnemies) npcs.add(enemy.npcId);
for (const pull of voidspireReviewedPulls) {
  for (const ability of pull.abilities) spells.add(ability.spellId);
  for (const enemy of pull.enemies) npcs.add(enemy.npcId);
}

async function find(dataset, id, lang) {
  const url = `${origin}/api/platform/library/suggest?dataset=${dataset}&q=${id}&lang=${lang}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch(url, { signal: AbortSignal.timeout(20_000) }).catch(() => null);
    if (response?.ok) return (await response.json()).records.find((record) => record.externalId === id);
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  throw new Error(`${dataset} ${id} ${lang}: no answer`);
}

const icons = new URL("../public/assets/wow/raids/spell-icons/", import.meta.url);
mkdirSync(icons, { recursive: true });
async function saveIcon(id, url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  const type = { "image/jpeg": "jpg", "image/png": "png" }[response.headers.get("content-type")];
  if (!response.ok || !type) throw new Error(`icon ${id}: ${response.status}`);
  writeFileSync(new URL(`${id}.${type}`, icons), Buffer.from(await response.arrayBuffer()));
  return `${id}.${type}`;
}

const slug = (record) => decodeURIComponent(record.href.split("/").at(-1));
const out = {};
for (const [dataset, ids] of Object.entries({ spells, npcs })) {
  out[dataset] = {};
  const queue = [...ids].filter(Boolean).sort((a, b) => a - b), total = queue.length;
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let id; (id = queue.shift()); ) {
      const [en, ru] = await Promise.all([find(dataset, id, "en"), find(dataset, id, "ru")]);
      if (!en) continue;
      out[dataset][id] = [en.id, slug(en), slug(ru ?? en)];
      if (dataset === "spells" && iconless.has(id) && en.iconUrl) out[dataset][id].push(await saveIcon(id, en.iconUrl));
    }
  }));
  console.log(dataset, Object.keys(out[dataset]).length, "/", total);
}
writeFileSync(new URL("../data/wow/raid-reviews/library-links.json", import.meta.url), JSON.stringify(out) + "\n");
