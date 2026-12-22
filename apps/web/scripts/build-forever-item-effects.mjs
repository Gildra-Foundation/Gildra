#!/usr/bin/env node
/**
 * Builds apps/web/data/wow/forever/item-effects-ru.json: the Russian text of every item effect of the Forever
 * snapshot. The snapshot gives effects in English only, but an effect is a spell and the spell has both texts:
 * a line is matched with the English text of a spell the item is linked to. A line without one is left out.
 *
 *   node apps/web/scripts/build-forever-item-effects.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";

const data = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../data/wow/forever");
const shard = (type, index) => Object.values(JSON.parse(gunzipSync(fs.readFileSync(path.join(data, "database", type, `${index}.json.gz`)))));
const records = (type) => Array.from({ length: 64 }, (_, index) => shard(type, index)).flat();
const plain = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

const spells = new Map(records("spell").map((spell) => [spell.id, spell]));
const found = new Map();
let missing = 0;
for (const item of records("item")) for (const line of item.effects ?? []) {
  const spell = item.relations.filter((relation) => relation.type === "spell").map((relation) => spells.get(relation.id))
    .find((entry) => entry?.description?.ru && plain(entry.description.en ?? "") === plain(line));
  if (spell) found.set(line, found.get(line) ?? spell.description.ru);
  else if (!found.has(line)) missing += 1;
}
const sorted = Object.fromEntries([...found].sort(([a], [b]) => (a < b ? -1 : 1)));
fs.writeFileSync(path.join(data, "item-effects-ru.json"), `${JSON.stringify(sorted, null, 1)}\n`);
console.log(`${found.size} lines, ${missing} without a Russian text`);
