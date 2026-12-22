#!/usr/bin/env node
/**
 * Builds apps/web/data/wow/rotation/abilities.json: what the game calls each ability of the /wow/rotation/<spec>
 * priority lists. The simulation worker names an action by its token ("reapers-mark") without a spell; this map
 * gives the token of every specialization its spell, icon file and official English and Russian names.
 *
 *   node apps/web/scripts/build-wow-rotation-abilities.mjs                        tokens already in the file
 *   node apps/web/scripts/build-wow-rotation-abilities.mjs --site <origin>        tokens of the lists a site shows now
 *   … --refresh                                                                   download the inputs again
 *
 * Inputs: backend/internal/rotationlab/gear_actions.json (measured actions), the talent trees the site already reads
 * (Raidbots static data; they also name the build) and the game tables of that build (wago.tools CSV).
 * A token is matched by the exact English name of a spell that belongs to the specialization. One that has no such
 * spell is stored as null and printed; nothing is guessed. Caches live in .artifacts/rotation-cache (git-ignored).
 */
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";

const web = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const root = path.resolve(web, "../..");
const outFile = path.join(web, "data/wow/rotation/abilities.json");
const cacheDir = path.join(root, ".artifacts/rotation-cache");
const args = process.argv.slice(2);
const refresh = args.includes("--refresh");
const site = args.includes("--site") ? args[args.indexOf("--site") + 1]?.replace(/\/$/, "") : undefined;
fs.mkdirSync(cacheDir, { recursive: true });

/** The one ability whose cat and bear versions share a name, and the only list that uses the cat one. */
const picked = { "feral-druid:thrash": 106830 };

const nameKey = (value) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
const push = (map, key, value) => map.has(key) ? map.get(key).push(value) : map.set(key, [value]);

async function cached(name, url) {
  const file = path.join(cacheDir, name);
  if (refresh || !fs.existsSync(file)) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
    fs.writeFileSync(`${file}.part`, Buffer.from(await response.arrayBuffer()));
    fs.renameSync(`${file}.part`, file);
  }
  return file;
}

async function pool(items, size, work) {
  const queue = [...items];
  await Promise.all(Array.from({ length: size }, async () => { while (queue.length) await work(queue.shift()); }));
}

/** Cells of one CSV line; the tables read here keep every record on one line. */
function cells(line) {
  if (!line.includes('"')) return line.split(",");
  return [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((match) => match[1]?.replaceAll('""', '"') ?? match[2]);
}

const metadata = JSON.parse(fs.readFileSync(await cached("metadata.json", "https://www.raidbots.com/static/data/live/metadata.json"), "utf8"));
const build = metadata.wowBuild;
const trees = JSON.parse(fs.readFileSync(await cached(`${build}.talents.json`, "https://www.raidbots.com/static/data/live/talents.json"), "utf8"));
const measured = JSON.parse(fs.readFileSync(path.join(root, "backend/internal/rotationlab/gear_actions.json"), "utf8"));

/** Calls `visit` with a column reader for every row of a game table of the build. */
async function table(name, visit, locale = "enUS") {
  const file = await cached(`${build}.${name}.${locale}.csv`, `https://wago.tools/db2/${name}/csv?build=${build}&locale=${locale}`);
  let columns;
  for await (const line of readline.createInterface({ input: fs.createReadStream(file), crlfDelay: Infinity })) {
    const row = cells(line);
    if (!columns) columns = new Map(row.map((column, index) => [column, index]));
    else visit((column) => {
      if (!columns.has(column)) throw new Error(`${name}: no column ${column}`);
      return row[columns.get(column)] ?? "";
    });
  }
}

const names = { en: new Map(), ru: new Map() }, spellsByName = new Map(), icons = new Map(), passive = new Set();
/** spell → specializations; "spec:replaced spell" → its replacement; spell → class skill lines; spell → spells that put it on a button. */
const specSpells = new Map(), replacements = new Map(), lines = new Map(), overriddenBy = new Map(), lineNames = new Map();
await table("SkillLine", (cell) => lineNames.set(cell("ID"), cell("DisplayName_lang")));
await Promise.all([
  table("SpellName", (cell) => {
    const id = Number(cell("ID")), name = cell("Name_lang");
    names.en.set(id, name);
    push(spellsByName, nameKey(name), id);
    // The worker shortens "Invoke Niuzao, the Black Ox" to its first part.
    if (name.includes(",")) push(spellsByName, nameKey(name.split(",")[0]), id);
  }),
  table("SpellName", (cell) => names.ru.set(Number(cell("ID")), cell("Name_lang")), "ruRU"),
  table("SpecializationSpells", (cell) => {
    push(specSpells, Number(cell("SpellID")), Number(cell("SpecID")));
    if (Number(cell("OverridesSpellID"))) replacements.set(`${cell("SpecID")}:${cell("OverridesSpellID")}`, Number(cell("SpellID")));
  }),
  table("SkillLineAbility", (cell) => push(lines, Number(cell("Spell")), { line: lineNames.get(cell("SkillLine")) ?? "", mask: Number(cell("ClassMask")), learned: ["2", "4"].includes(cell("AcquireMethod")) })),
  table("SpellMisc", (cell) => {
    if (cell("DifficultyID") !== "0") return;
    icons.set(Number(cell("SpellID")), Number(cell("SpellIconFileDataID")));
    if (Number(cell("Attributes_0")) & 0x40) passive.add(Number(cell("SpellID")));
  }),
  table("SpellEffect", (cell) => {
    if (["332", "333"].includes(cell("EffectAura"))) push(overriddenBy, Math.trunc(Number(cell("EffectBasePointsF"))), Number(cell("SpellID")));
  }),
]);

const isRussian = (value) => /[А-Яа-яЁё]/.test(value ?? "");
const iconUrl = (icon) => `https://render.worldofwarcraft.com/eu/icons/56/${icon}.jpg`;
const served = new Map();
const iconServed = (icon) => {
  if (!served.has(icon)) served.set(icon, fetch(iconUrl(icon), { method: "HEAD", signal: AbortSignal.timeout(10_000) }).then((response) => response.ok));
  return served.get(icon);
};

/** The icon's file name as the site's tooltip source gives it, for a file the render host serves only by name. */
async function iconFileName(spellId) {
  const response = await fetch(`https://nether.wowhead.com/tooltip/spell/${spellId}?dataEnv=1`, { signal: AbortSignal.timeout(10_000) });
  return response.ok ? (await response.json()).icon : undefined;
}

/** Names of everything a specialization can have: its talents, class spells and specialization spells. */
function ownNames(tree) {
  const own = new Set(["classNodes", "specNodes", "heroNodes"].flatMap((kind) => tree[kind]).flatMap((node) => node.entries).map((entry) => entry.name));
  for (const [id, rows] of lines) if (rows.some((row) => row.line === tree.className)) own.add(names.en.get(id));
  for (const [id, specs] of specSpells) if (specs.includes(tree.specId)) own.add(names.en.get(id));
  return own;
}

/** The spell behind a token, by the strongest evidence that it is a button of this specialization. */
function resolveSpell(slug, token, tree, known) {
  const talents = ["classNodes", "specNodes", "heroNodes"].flatMap((kind) => tree[kind]).flatMap((node) => node.entries).filter((entry) => entry.spellId && entry.name);
  const sameName = spellsByName.get(nameKey(token)) ?? [];
  const active = sameName.filter((id) => !passive.has(id));
  const talentsNamed = talents.filter((entry) => nameKey(entry.name) === nameKey(token) || nameKey(entry.name.split(",")[0]) === nameKey(token));
  const classBit = 1 << (tree.classId - 1);
  const line = (id, test) => (lines.get(id) ?? []).some((row) => row.learned && test(row));
  const talentIcons = new Set(talentsNamed.map((entry) => icons.get(entry.spellId)));
  const evidence = [
    () => [picked[`${slug}:${token}`] ?? measured[slug]?.find((action) => action.key === token)?.spell].filter(Boolean),
    () => talentsNamed.filter((entry) => entry.type === "active" && !passive.has(entry.spellId)).map((entry) => entry.spellId),
    () => active.filter((id) => specSpells.get(id)?.includes(tree.specId)),
    () => active.filter((id) => line(id, (row) => row.line === tree.className && row.mask & classBit)),
    () => active.filter((id) => line(id, (row) => row.line === tree.className)),
    () => active.filter((id) => line(id, (row) => row.line.startsWith("Racial") && row.mask & classBit)),
    // A button that appears in place of another one ("Annihilation" during Metamorphosis).
    () => active.filter((id) => (overriddenBy.get(id) ?? []).some((by) => known.has(names.en.get(by)) || nameKey(names.en.get(by) ?? "") === nameKey(token))),
    // An active talent whose tree entry is the passive that teaches the button of the same name and icon.
    () => active.filter((id) => talentsNamed.some((entry) => entry.type === "active") && talentIcons.has(icons.get(id))),
  ];
  for (const candidates of evidence) {
    let ids = [...new Set(candidates())].sort((a, b) => a - b);
    // Versions of one ability (at the cursor or at the target) share its name and icon: the first is the ability itself.
    if (talentIcons.size && ids.some((id) => talentIcons.has(icons.get(id)))) ids = ids.filter((id) => talentIcons.has(icons.get(id)));
    if (ids.length && new Set(ids.map((id) => icons.get(id))).size === 1) {
      const spellId = replacements.get(`${tree.specId}:${ids[0]}`) ?? ids[0];
      // "Holy Armaments" teaches a spell of another name: the talent's own name stays.
      const talent = talentsNamed.find((entry) => entry.spellId === spellId && nameKey(entry.name) !== nameKey(names.en.get(spellId) ?? ""));
      const named = talent ? sameName.find((id) => names.en.get(id) === talent.name && isRussian(names.ru.get(id))) ?? spellId : spellId;
      return { spellId, icons: [icons.get(spellId), ...talentsNamed.map((entry) => entry.icon)], en: names.en.get(named), ru: names.ru.get(named) };
    }
  }
  return null;
}

const previous = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, "utf8")) : { specs: {} };
const slugOf = (tree) => `${tree.specName} ${tree.className}`.toLowerCase().replaceAll(" ", "-");

/** The tokens of a specialization's list as the site shows it; an ability that already names its spell needs no entry. */
async function siteTokens(slug) {
  const response = await fetch(`${site}/wow/rotation/${slug}`, { signal: AbortSignal.timeout(40_000) });
  if (!response.ok) throw new Error(`${slug}: HTTP ${response.status}`);
  const flight = [...(await response.text()).matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)].map((match) => JSON.parse(match[1])).join("");
  const rules = /"defaultRules":(\[[^\]]*\])/.exec(flight)?.[1];
  const list = /"abilities":\[(.*?)\],"defaultRules"/s.exec(flight)?.[1];
  if (!rules || !list) throw new Error(`${slug}: the page has no priority list`);
  return [...new Set([...list.matchAll(/\{"id":"([^"]+)"/g)].map((match) => match[1]))].filter((id) => !/^(?:spell|core)-\d+$/.test(id));
}

const specs = {}, unresolved = [];
await pool(trees.toSorted((a, b) => slugOf(a).localeCompare(slugOf(b))), 4, async (tree) => {
  const slug = slugOf(tree);
  specs[slug] = {};
  const known = ownNames(tree);
  for (const token of site ? await siteTokens(slug) : Object.keys(previous.specs[slug] ?? {})) {
    const spell = resolveSpell(slug, token, tree, known);
    let icon;
    for (const candidate of spell?.icons ?? []) if (!icon && candidate && await iconServed(candidate)) icon = String(candidate);
    if (spell && !icon) {
      const name = await iconFileName(spell.spellId);
      if (name && await iconServed(name)) icon = name;
    }
    const complete = spell && icon && spell.en && isRussian(spell.ru);
    if (!complete) unresolved.push(`${slug}: ${token}`);
    specs[slug][token] = complete ? { spellId: spell.spellId, icon, en: spell.en, ru: spell.ru } : null;
  }
});

const ordered = Object.keys(specs).sort();
const line = (slug) => {
  const entries = Object.entries(specs[slug]).map(([token, value]) => `   ${JSON.stringify(token)}: ${JSON.stringify(value)}`);
  return `  ${JSON.stringify(slug)}: {${entries.length ? `\n${entries.join(",\n")}\n  ` : ""}}`;
};
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, `{\n "build": ${JSON.stringify(build)},\n "specs": {\n${ordered.map(line).join(",\n")}\n }\n}\n`);
const total = ordered.reduce((sum, slug) => sum + Object.keys(specs[slug]).length, 0);
console.log(`[rotation] ${build}: ${ordered.length} specializations, ${total - unresolved.length} of ${total} abilities`);
if (unresolved.length) console.log(`[rotation] no spell, icon or Russian name: ${unresolved.join("; ")}`);
