import "server-only";
import { readFile } from "node:fs/promises";
import { gunzip } from "node:zlib";
import { promisify } from "node:util";
import path from "node:path";
import { npcAliases } from "./questRecipient";
import illustrations from "./illustrations.json";
import { FOREVER_BUILD, FOREVER_TYPES, isForeverType, type ForeverLocale, type ForeverRecord, type ForeverSummary, type ForeverType } from "./contract";

// Runtime-only files: never import this module from a client component.
const root = path.join(process.cwd(), "data/wow/forever/database");
const unzip = promisify(gunzip);
// The five record-type indexes stay for the life of the process (~34 MiB by the estimate below): every list
// and every search reads them, and a crawl through the records must not push them out of memory.
const indexes = new Map<string, unknown>();
// Record shards come and go: the most recently read, within the rest of the old 48 MiB budget.
const cache = new Map<string, { value: unknown; bytes: number }>();
const pending = new Map<string, Promise<unknown>>();
const CACHE_BYTES = 14 * 1024 * 1024;
let cacheBytes = 0;
async function read<T>(name: string, prepare: (value: unknown) => T = value => value as T, keep = false): Promise<T> {
  if (indexes.has(name)) return indexes.get(name) as T;
  const cached = cache.get(name);
  if (cached) {
    cache.delete(name);
    cache.set(name, cached);
    return cached.value as T;
  }
  let result = pending.get(name);
  if (!result) {
    result = (async () => {
      const bytes = await unzip(await readFile(path.join(root, name)));
      const value = prepare(JSON.parse(bytes.toString("utf8")));
      // Budget parsed objects and search strings conservatively, not compressed file sizes.
      const size = bytes.length * 3;
      if (keep) indexes.set(name, value);
      else if (size <= CACHE_BYTES) {
        while (cache.size && (cacheBytes + size > CACHE_BYTES || cache.size >= 48)) {
          const oldest = cache.keys().next().value!;
          cacheBytes -= cache.get(oldest)!.bytes;
          cache.delete(oldest);
        }
        cache.set(name, { value, bytes: size });
        cacheBytes += size;
      }
      return value;
    })().finally(() => pending.delete(name));
    pending.set(name, result);
  }
  return result as Promise<T>;
}
let totals: Promise<Record<ForeverType, number>> | undefined;
/** How many records of each type the snapshot holds: the manifest's own count, no index is read for it. */
export function foreverTotals() {
  totals ??= readFile(path.join(root, "manifest.json"), "utf8").then(text => {
    const manifest = JSON.parse(text) as { edition: string; build: string; inventory: Record<string, { imported: number }> };
    if (manifest.edition !== "forever" || manifest.build !== FOREVER_BUILD) throw new Error("Forever snapshot identity mismatch");
    return Object.fromEntries(FOREVER_TYPES.map(type => [type, manifest.inventory[type].imported])) as Record<ForeverType, number>;
  });
  // A failed read is not remembered: the next request tries again.
  totals.catch(() => { totals = undefined; });
  return totals;
}
export async function foreverRecord(type: ForeverType, id: number): Promise<ForeverRecord | null> {
  if (!isForeverType(type) || !Number.isSafeInteger(id) || id <= 0) return null;
  const shard = await read<Record<string, ForeverRecord>>(`${type}/${id % 64}.json.gz`);
  const record=shard[String(id)] ?? null;
  if(record && (record.edition!=="forever" || record.build!==FOREVER_BUILD)) throw new Error("Forever snapshot identity mismatch");
  if (!record && type === "quest") return (await import("./dungeonQuest")).dungeonQuest(id);
  return record;
}
export interface ForeverQuery { type?: string; q?: string; page?: string; quality?: string; category?: string; minLevel?: string; maxLevel?: string; related?: string; edge?: string }
const normalizeSearch = (value: string) => value.normalize("NFKC").toLocaleLowerCase().replace(/ё/g,"е").replace(/[’`]/g,"'");
// This snapshot is immutable for a build. Share results across page numbers
// and between the five-type totals and the selected list on a library search.
// Store offsets only. A broad filter can match the entire item index.
const filteredOffsets = new Map<string, Uint32Array>();
const OFFSET_BYTES = 1024 * 1024;
let offsetBytes = 0;

function rememberOffsets(key: string, offsets: Uint32Array) {
  if (key.length > 512 || offsets.byteLength > OFFSET_BYTES) return;
  while (filteredOffsets.size >= 128 || offsetBytes + offsets.byteLength > OFFSET_BYTES) {
    const oldest = filteredOffsets.keys().next().value!;
    offsetBytes -= filteredOffsets.get(oldest)!.byteLength;
    filteredOffsets.delete(oldest);
  }
  filteredOffsets.set(key, offsets);
  offsetBytes += offsets.byteLength;
}

function searchIndex(type: ForeverType) {
  return read(`${type}/index.json.gz`, value => {
    const index = value as ForeverSummary[];
    if(index.some(record=>record.edition!=="forever" || record.build!==FOREVER_BUILD)) throw new Error("Forever snapshot identity mismatch");
    // Terms are split on whitespace, so a match can never span a newline.
    // Search one contiguous string rather than invoking includes for each row.
    const starts = new Uint32Array(index.length + 1);
    const names = index.map((row, i) => {
      const alias = type === "npc" && npcAliases[row.id];
      const name = normalizeSearch(`${row.name.en} ${row.name.ru ?? ""}${alias ? " " + alias : ""}`);
      starts[i + 1] = starts[i] + name.length + 1;
      return name;
    }).join("\n");
    const categories = [...new Set(index.map(x => x.category).filter((x): x is string => Boolean(x)))].sort();
    return { index, names, starts, categories };
  }, true);
}

// One ordering per type and language for the immutable snapshot. Keep references
// to the search rows, never resort the search index or load neighboring shards.
function browseIndex(rows: ForeverSummary[], lang: ForeverLocale) {
  const collator = new Intl.Collator(lang, { sensitivity: "base", numeric: true });
  const ordered = rows.slice().sort((a, b) =>
    (a.slotId ?? 0) - (b.slotId ?? 0) ||
    (a.category ?? "").localeCompare(b.category ?? "") ||
    (a.level ?? 0) - (b.level ?? 0) ||
    collator.compare(a.name[lang] || a.name.en, b.name[lang] || b.name.en) ||
    a.id - b.id);
  return { ordered, positions: new Map(ordered.map((row, i) => [row.id, i])) };
}

const browsing = new Map<string, ReturnType<typeof browseIndex>>();

// Group cosmetic variants as well as spells that share a game texture.
// Generic artwork (temp, engineering, question mark) is not a family.

const spellArt: Record<number, number> = illustrations.spell;
function spellFamily(row: ForeverSummary) {
  // An editorial illustration shared by variants is separate from the
  // original icon of an unrelated spell (e.g. a mount and a hunter skill).
  if (spellArt[row.id]) return -spellArt[row.id];
  const icon = row.icon;
  return icon && ![134400, 136235, 136243].includes(icon) ? icon : undefined;
}

let families: Map<number, ForeverSummary[]> | undefined;
function spellFamilies(rows: ForeverSummary[]) {
  if (families) return families;
  families = new Map();
  for (const row of rows) {
    const key = spellFamily(row);
    if (!key) continue;
    const group = families.get(key) ?? [];
    group.push(row);
    families.set(key, group);
  }
  return families;
}

export async function libraryNeighbors(record: ForeverRecord, lang: ForeverLocale, limit: number) {
  if (limit <= 0) return [];
  const { type, id } = record;
  const { index } = await searchIndex(type);
  const key = type + lang;
  let browse = browsing.get(key);
  if (!browse) {
    browse = browseIndex(index, lang);
    browsing.set(key, browse);
  }
  const { ordered, positions } = browse;
  const center = positions.get(id);
  const result: ForeverSummary[] = [];
  if (center === undefined) return result;
  const excluded = new Set(record.relations.filter(edge => edge.type === type).map(edge => edge.id));
  const label = (row: ForeverSummary) => normalizeSearch(row.name[lang] || row.name.en);
  const seen = new Set([label(record)]);
  const add = (row: ForeverSummary) => {
    if (excluded.has(row.id)) return;
    const name = label(row);
    if (seen.has(name)) return;
    seen.add(name);
    result.push(row);
  };
  const family = type === "spell" && spellFamily(record);
  if (family) {
    for (const row of spellFamilies(index).get(family) ?? []) {
      if (row.category === record.category) add(row);
      if (result.length === limit) return result;
    }
  }
  // One name per link even when dozens of hidden ranks share that name.
  const alternatives: ForeverSummary[] = [];
  for (let distance = 1; distance <= 256 && result.length < limit; distance++) {
    for (const offset of [center + distance, center - distance]) {
      const row = ordered[offset];
      if (!row) continue;
      if (row.slotId !== record.slotId || row.category !== record.category) alternatives.push(row);
      else add(row);
      if (result.length === limit) break;
    }
  }
  for (const row of alternatives) {
    if (result.length === limit) break;
    add(row);
  }
  return result;
}

export async function foreverSearch(query: ForeverQuery) {
  const type = isForeverType(query.type) ? query.type : "item";
  const terms = normalizeSearch((query.q ?? "").trim().slice(0, 120)).split(/\s+/).filter(Boolean);
  // All words are required, so let the longest word narrow the scan before
  // checking short, frequent words on each candidate. Keep index order.
  if (terms.length > 1) terms.sort((a, b) => b.length - a.length);
  const quality = /^\d$/.test(query.quality ?? "") ? Number(query.quality) : undefined;
  const min = /^\d{1,3}$/.test(query.minLevel ?? "") ? Number(query.minLevel) : undefined;
  const max = /^\d{1,3}$/.test(query.maxLevel ?? "") ? Number(query.maxLevel) : undefined;
  const { index, names, starts, categories } = await searchIndex(type);
  let related: Set<number> | undefined;
  if (query.related) {
    const [kind, id] = query.related.split(":");
    const source = isForeverType(kind) && /^[1-9]\d{0,9}$/.test(id ?? "") ? await foreverRecord(kind, Number(id)) : null;
    related = new Set(source?.relations.filter(x => x.type === type && (!query.edge || x.kind === query.edge)).map(x => x.id) ?? []);
  }
  let offsets: Uint32Array | undefined;
  const category = query.category;
  if (terms.length || related || quality !== undefined || category || min !== undefined || max !== undefined) {
    const key = JSON.stringify([type, terms, query.related, query.edge, quality, category, min, max]);
    offsets = filteredOffsets.get(key);
    if (offsets) {
      filteredOffsets.delete(key);
      filteredOffsets.set(key, offsets);
    } else {
      const hits: number[] = [];
      scan: for (let i = 0; i < index.length; i++) {
        if (terms.length) {
          const match = names.indexOf(terms[0], starts[i]);
          if (match < 0) break;
          while (starts[i + 1] <= match) i++;
        }
        const row = index[i];
        if (related && !related.has(row.id)) continue;
        if (quality !== undefined && row.quality !== quality) continue;
        if (category && row.category !== category && !row.categories?.includes(category)) continue;
        if (min !== undefined && (row.level ?? row.requiredLevel ?? -1) < min) continue;
        if (max !== undefined && (row.level ?? row.requiredLevel ?? Infinity) > max) continue;
        if (terms.length > 1) {
          const name = names.slice(starts[i], starts[i + 1] - 1);
          for (let j = 1; j < terms.length; j++) {
            if (!name.includes(terms[j])) continue scan;
          }
        }
        hits.push(i);
      }
      offsets = Uint32Array.from(hits);
      rememberOffsets(key, offsets);
    }
  }
  const total = offsets?.length ?? index.length;
  const pages = Math.max(1, Math.ceil(total / 48));
  const requested = /^\d{1,7}$/.test(query.page ?? "") ? Number(query.page) : 1;
  const page = Math.min(pages, Math.max(1, requested));
  const start = (page - 1) * 48;
  const records = offsets ? Array.from(offsets.subarray(start, start + 48), i => index[i]) : index.slice(start, start + 48);
  return { edition: "forever" as const, type, page, pages, total, categories, records };
}

/** Only ambiguous quest rows need a second line. Resolve their links from this page and the cached NPC index. */
export async function questRowNotes(rows: ForeverSummary[], lang: ForeverLocale, endsAt: string) {
  const name = (row: ForeverSummary) => row.name[lang] || row.name.en;
  const counts = new Map<string, number>();
  for (const row of rows) counts.set(name(row), (counts.get(name(row)) ?? 0) + 1);
  const duplicates = rows.filter(row => row.type === "quest" && counts.get(name(row))! > 1);
  const result = new Map<number, string>();
  if (!duplicates.length) return result;
  const { index } = await searchIndex("npc");
  const details = await Promise.all(duplicates.map(async row => {
    const quest = await foreverRecord("quest", row.id);
    const recipient = quest?.relations.find(edge => edge.kind === "endsAt" && edge.type === "npc");
    const npc = recipient && index.find(entry => entry.id === recipient.id);
    const objective = quest?.description?.[lang]?.trim().split(/(?<=[.!?])\s+/, 1)[0];
    return { id: row.id, title: name(row), recipient: npc && name(npc), objective };
  }));
  for (const { id, title, recipient, objective } of details) {
    // Consecutive steps can share both the quest name and the turn-in NPC.
    const shared = details.some(step => step.id !== id && step.title === title && step.recipient === recipient);
    if (objective && (shared || !recipient)) result.set(id, objective);
    else if (recipient) result.set(id, `${endsAt} · ${recipient}`);
  }
  return result;
}
