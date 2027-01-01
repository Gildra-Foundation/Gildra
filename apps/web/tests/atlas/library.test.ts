import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  castTimeLabel, librarySuggestionFilters, libraryColumns, libraryListSearch, libraryRecordView, libraryRecordViews, matchLibraryDatasets, mergeLibraryRows, parseLibraryListQuery, rankLibrarySuggestions,
  type LibraryRecordView, type LibrarySummary,
} from "../../components/library/libraryRecordView.ts";
import { relationTitle, relationshipAttributes } from "../../components/database/entityDetailCopy.ts";
import { catalogIconUrl, isWowProduct, withCatalogIcon, wowIconUrl } from "../../lib/games/wow/assets.ts";

const id = "00004a86-3321-43ac-983d-9d73d79d11ae";
const summary = (patch: Partial<LibrarySummary> = {}): LibrarySummary => ({
  id, type: "item", externalId: 100, slug: "grievous-legguards", name: "Grievous Gladiator's Wyrmhide Legguards", product: "wow",
  iconUrl: "https://api.wowarcana.com/v1/media/x", quality: 4, itemLevel: 40,
  highlights: [{ key: "required_level", value: "Requires Level 35" }, { key: "inventory_type", value: "Legs" }], ...patch,
});
const view = (patch: Partial<LibraryRecordView>): LibraryRecordView => ({ id: patch.name ?? "x", externalId: 1, type: "item", href: "/", name: "x", typeLabel: "Item", ...patch });

describe("library: record icons", () => {
  const official = (name: string) => `https://render.worldofwarcraft.com/eu/icons/56/${name}.jpg`;

  it("builds the official icon address only from a plain game file name", () => {
    assert.equal(wowIconUrl("inv_misc_cutgemsuperior4"), official("inv_misc_cutgemsuperior4"));
    assert.equal(wowIconUrl("  INV_Misc_Gem_01 "), official("inv_misc_gem_01"), "trimmed and lower-cased");
    assert.equal(wowIconUrl("132940"), official("132940"), "a file id is a name too");
    assert.equal(wowIconUrl("pvpcurrency-conquest-horde"), official("pvpcurrency-conquest-horde"), "currency icons carry hyphens");
    for (const bad of ["", "   ", "inv misc", "../secret", "a/b", "icon.jpg", "icon?x=1", "icon#x", "%2e%2e", "https://evil.example/x", "иконка", "a\nb", null, undefined, 132940, {}, ["inv_misc"]]) {
      assert.equal(wowIconUrl(bad), undefined, `rejected: ${JSON.stringify(bad)}`);
    }
  });

  it("keeps a record's own icon and falls back to the official one for World of Warcraft only", () => {
    assert.equal(catalogIconUrl({ iconUrl: "https://api.wowarcana.com/v1/media/x", iconName: "inv_misc_gem_01", product: "wow" }), "https://api.wowarcana.com/v1/media/x");
    assert.equal(catalogIconUrl({ iconName: "inv_misc_gem_01", product: "wow" }), official("inv_misc_gem_01"));
    assert.equal(catalogIconUrl({ iconName: "inv_misc_gem_01", product: "wow_classic_era" }), official("inv_misc_gem_01"));
    assert.equal(catalogIconUrl({ iconUrl: null, iconName: "inv_misc_gem_01" }, "wow"), official("inv_misc_gem_01"), "a related record stands in the page's edition");
    assert.equal(catalogIconUrl({ iconName: "inv_misc_gem_01" }), undefined, "no edition, no guess");
    assert.equal(catalogIconUrl({ iconName: "inv_misc_gem_01", product: "genshin" }, "wow"), undefined, "the record's own edition wins");
    assert.equal(catalogIconUrl({ iconName: "ui_item_1", product: "league_of_legends" }), undefined);
    assert.equal(catalogIconUrl({ iconName: "pvpcurrency-conquest-horde", product: "wow" }), official("pvpcurrency-conquest-horde"));
    assert.equal(catalogIconUrl({ iconName: "inv misc gem", product: "wow" }), undefined);
    assert.equal(catalogIconUrl({ product: "wow" }), undefined);
    assert.deepEqual(["wow", "wow_classic", "wow_classic_hardcore", "wowhead", "genshin", "", undefined].map(isWowProduct), [true, true, true, false, false, false, false]);
  });

  it("fills the icon of a record without copying one that needs nothing", () => {
    const cached = { id: "1", iconUrl: "/v1/media/x", iconName: "inv_misc_gem_01", product: "wow" };
    assert.equal(withCatalogIcon(cached), cached);
    const bare = { id: "2", product: "wow" };
    assert.equal(withCatalogIcon(bare), bare);
    assert.deepEqual(withCatalogIcon({ id: "3", iconName: "ability_mount_ridinghorse" }, "wow"), { id: "3", iconName: "ability_mount_ridinghorse", iconUrl: official("ability_mount_ridinghorse") });
  });

  it("gives a list row the official icon when the catalog has no cached one", () => {
    assert.equal(libraryRecordView(summary(), "en").iconUrl, "https://api.wowarcana.com/v1/media/x");
    assert.equal(libraryRecordView(summary({ iconUrl: undefined, iconName: "inv_pants_leather_01" }), "en").iconUrl, official("inv_pants_leather_01"));
    assert.equal(libraryRecordView(summary({ iconUrl: undefined, iconName: "inv_pants_leather_01", product: undefined }), "en", "wow_classic").iconUrl, official("inv_pants_leather_01"));
    assert.equal("iconUrl" in libraryRecordView(summary({ iconUrl: undefined, iconName: "bad name" }), "en"), false);
    assert.equal("iconUrl" in libraryRecordView(summary({ iconUrl: undefined }), "en"), false);
  });
});

describe("library: record rows", () => {
  it("links a record to its own address, never the old four-segment one that redirects", () => {
    const row = libraryRecordView(summary(), "en");
    assert.equal(row.href, `/library/items/${id}/grievous-legguards`);
    assert.equal(libraryRecordView(summary({ type: "spell", slug: "" , externalId: 7 }), "ru").href, `/ru/library/spells/${id}/7`);
    assert.equal(libraryRecordView(summary({ product: "wow_classic" }), "en").href, `/library/items/${id}/grievous-legguards?product=wow_classic`);
  });

  it("reads the facts a table shows from the highlights", () => {
    const row = libraryRecordView(summary(), "en");
    assert.deepEqual([row.itemLevel, row.slot, row.requiredLevel, row.quality, row.typeLabel], [40, "Legs", 35, 4, "Item"]);
    const spell = libraryRecordView(summary({ type: "spell", quality: undefined, itemLevel: undefined, highlights: [{ key: "school", value: "physical+fire" }, { key: "cast_time", value: "Instant" }] }), "ru");
    assert.equal(spell.castTime, "Мгновенно");
    assert.equal(castTimeLabel("1500 ms", "en"), "1.5 sec", "the column heading says Cast: the cell does not repeat it");
    assert.equal(castTimeLabel("1500 ms", "ru"), "1,5 с");
    assert.equal(castTimeLabel("1750 ms", "ru"), "1,75 с");
    assert.match(spell.school ?? "", /\+/);
    assert.equal(spell.itemLevel, undefined);
  });

  it("keeps placeholders and internal records out of lists", () => {
    const rows = libraryRecordViews([summary(), summary({ id: "2", name: "zzOld Sword" }), summary({ id: "3", name: "Test [PH]" }), summary({ id: "4", name: "Ping DNT" })], "en");
    assert.deepEqual(rows.map((row) => row.id), [id]);
    assert.equal(libraryRecordView(summary({ description: "Deals $s1 damage." }), "en").description, undefined, "unresolved game templates never reach the page");
  });

  it("hides the game's bookkeeping records in both languages and keeps real names", () => {
    const hidden = ["Гонки драконов – личный рекорд – Калимдор", "Гонки драконов – лучшее время – фракция", "Dragon Racing - Best Time Display - Whole", "Torghast - Scoreboard - Floor Clear",
      "12.x Professions - Tracker - Insc Book", "10.2.7 Timewalking Season - Artifact", "Клыкарры – рыболовная сеть – зона 1 – сеть 2", "Champion of the Naaru <DND>", "REUSE",
      "<сплав высокого уровня B>", "Камзол владыки грабежа (216735)", "Cheese/Bread(OBSOLETE)", "Vignette Bunny", "", "   "];
    for (const name of hidden) assert.deepEqual(libraryRecordViews([summary({ name, type: "currency" })], "ru"), [], `hidden: ${name}`);
    const shown = ["Доблесть", "Honor", "Trader's Tender", "Знак завоевателя – 1-й сезон", "Сброс специализации инженерного дела", "Resonance Crystals", "Рубиновое святилище (эпохальный)",
      "Plans: Reusable Hammer", "Temple of the Jade Serpent", "Обсидиановый клинок (10)", "Mark of Honor"];
    for (const name of shown) assert.equal(libraryRecordViews([summary({ name, type: "currency" })], "ru").length, 1, `shown: ${name}`);
    assert.equal(libraryRecordViews([summary({ name: "Hero of the Alliance - Season 1 - Dragonflight", type: "achievement" })], "en").length, 1, "only currencies are read as counter paths");
  });

  it("lists a spell the catalog stores many times once and leaves script spells out", () => {
    const spell = (key: string, patch: Record<string, unknown>) => summary({ id: key, type: "spell", quality: undefined, itemLevel: undefined, highlights: [], description: "", iconName: "inv_misc_gem", ...patch });
    const ids = (list: ReturnType<typeof summary>[]) => libraryRecordViews(list, "en").map((row) => row.id);
    assert.deepEqual(ids([spell("a", { name: "Summon Treasure" }), spell("b", { name: "Summon Treasure" }), spell("c", { name: "Summon Treasure", description: "Another text." })]), ["a", "c"]);
    assert.deepEqual(ids([spell("a", { name: "Fireball" }), spell("b", { name: "Error", iconName: "trade_engineering" })]), ["a"]);
    assert.deepEqual(ids([spell("b", { name: "Error", iconName: "trade_engineering" })]), ["b"], "a page made only of them stays findable");
    assert.equal(libraryRecordViews([summary({ id: "x", type: "creature", name: "Guard" }), summary({ id: "y", type: "creature", name: "Guard" })], "en").length, 2, "creatures of one name are different creatures");
    assert.deepEqual(mergeLibraryRows(libraryRecordViews([spell("a", { name: "Fireball" })], "en"), libraryRecordViews([spell("b", { name: "Fireball" }), spell("c", { name: "Frostbolt" })], "en")).map((row) => row.id), ["a", "c"]);
  });

  it("ignores NPC race placeholders and repeated sources in spell cards", () => {
    const highlights = ["TBD NPC Race 1", "Драктир", "TBD NPC Race 2", "Драктир"]
      .map(value => ({ key: "spell_source", value }));
    assert.equal(libraryRecordView(summary({ type: "spell", externalId: 123, highlights }), "ru").spellContext, "ID 123 · Драктир");
  });

  it("identifies each spell by its class, specialization, range and own ID", () => {
    const mage = summary({ type: "spell", name: "Frostbolt", externalId: 116, highlights: [
      { key: "class_id", value: "8" }, { key: "specialization_id", value: "64" }, { key: "range_yards", value: "40" },
    ] });
    assert.equal(libraryRecordView(mage, "en").spellContext, "ID 116 · Mage · Frost · Range 40 yd");
    assert.equal(libraryRecordView(mage, "ru").spellContext, "ID 116 · Маг · Лед · Дальность 40 м");
    const unknown = { ...mage, id: "another", externalId: 999, highlights: [] };
    assert.deepEqual(libraryRecordViews([mage, unknown], "en").map((row) => row.spellContext), ["ID 116 · Mage · Frost · Range 40 yd", "ID 999"]);
  });

  it("names the slot from the summary's own field", () => {
    assert.equal(libraryRecordView(summary({ highlights: [], inventoryType: "SHIELD" }), "ru").slot, "Щит");
    assert.equal("slot" in libraryRecordView(summary({ highlights: [], inventoryType: "NON_EQUIP" }), "en"), false);
  });

  it("an English-only record keeps its English name on the Russian page", () => {
    assert.equal(libraryRecordView(summary({ name: "Grievous Legguards", localeFallback: true }), "ru").name, "Grievous Legguards");
  });

  it("shows only the columns the records really fill", () => {
    assert.deepEqual(libraryColumns("item"), ["quality", "slot", "itemLevel", "requiredLevel"]);
    assert.deepEqual(libraryColumns("creature"), []);
    const rows = [view({ itemLevel: 1, requiredLevel: 1 }), view({ itemLevel: 2 }), view({ itemLevel: 3, slot: "Legs", requiredLevel: 5 }), view({ itemLevel: 4, requiredLevel: 2 })];
    assert.deepEqual(libraryColumns("item", rows), ["itemLevel", "requiredLevel"], "a slot on one record in four is a column of dashes");
  });
});

describe("library: search suggestions", () => {
  it("folds same-named records of one type and puts the closest names and wanted kinds first", () => {
    const ranked = rankLibrarySuggestions([
      view({ name: "Invincible", type: "spell", id: "s1" }), view({ name: "Invincible", type: "spell", id: "s2" }),
      view({ name: "Invincible's Reins", type: "item", id: "i1", iconUrl: "x" }), view({ name: "Invincible", type: "mount", id: "m1", iconUrl: "x" }),
      view({ name: "Invincible", type: "creature", id: "c1" }),
    ], "invincible");
    assert.deepEqual(ranked.map((entry) => entry.id), ["m1", "c1", "s1", "i1"]);
  });

  it("leaves out records found only by their text when names match, keeps them for a query in the other language", () => {
    const ranked = rankLibrarySuggestions([view({ id: "a", name: "Strong Arms" }), view({ id: "b", name: "Invincible", type: "mount" })], "invinc");
    assert.deepEqual(ranked.map((entry) => entry.id), ["b"]);
    const cross = rankLibrarySuggestions([view({ id: "a", name: "Громовая Ярость" })], "thunderfury");
    assert.deepEqual(cross.map((entry) => entry.id), ["a"]);
  });

  it("caps the list and drops internal names", () => {
    const many = Array.from({ length: 20 }, (_, index) => view({ id: String(index), name: `Sword ${index}` }));
    assert.equal(rankLibrarySuggestions(many, "sword").length, 8);
    assert.equal(rankLibrarySuggestions([view({ name: "Sword DNT" })], "sword").length, 0);
  });

  it("suggests sections by the start of their name", () => {
    const sections = [{ name: "Предметы" }, { name: "Маунты" }, { name: "Боевые питомцы" }, { name: "Комплекты трансмогрификации" }];
    assert.deepEqual(matchLibraryDatasets(sections, "маунт").map((entry) => entry.name), ["Маунты"]);
    assert.deepEqual(matchLibraryDatasets(sections, "пит").map((entry) => entry.name), ["Боевые питомцы"]);
    assert.deepEqual(matchLibraryDatasets(sections, "п"), [], "one letter suggests nothing");
  });
});

describe("library: show-more query", () => {
  it("round-trips the dataset page query", () => {
    const query = { dataset: "items", product: "wow", q: "sword", facets: ["equipment/slots/legs"], minLevel: 600 };
    const parsed = parseLibraryListQuery(new URLSearchParams(libraryListSearch(query, "MDAw", "ru")));
    assert.ok(parsed);
    assert.deepEqual({ ...parsed }, { ...query, cursor: "MDAw", lang: "ru" });
  });

  it("takes the long cursors the catalog sends", () => {
    const cursor = Buffer.from(JSON.stringify({ v: 2, scope: "e".repeat(64), id: "4636e68c-87cd-43b0-9456-c2cf7a53c2ce", name: "a".repeat(100) })).toString("base64url");
    assert.ok(cursor.length > 256);
    assert.equal(parseLibraryListQuery(new URLSearchParams({ dataset: "items", cursor }))?.cursor, cursor);
    assert.equal(parseLibraryListQuery(new URLSearchParams({ dataset: "items", cursor: "a".repeat(1025) })), null);
  });

  it("rejects malformed input before it reaches the catalog", () => {
    const bad = ["dataset=Items&cursor=x", "dataset=items&cursor=a%20b", "dataset=items&cursor=x&minLevel=-1", "dataset=items&cursor=x&minLevel=1.5",
      `dataset=items&cursor=x&q=${"a".repeat(201)}`, `dataset=items&cursor=x&${Array.from({ length: 9 }, () => "facet=a").join("&")}`];
    for (const query of bad) assert.equal(parseLibraryListQuery(new URLSearchParams(query)), null, query);
  });

  it("keeps the edition only off retail", () => {
    assert.equal(libraryListSearch({ dataset: "items", product: "wow", q: "", facets: [] }, ""), "");
    assert.equal(libraryListSearch({ dataset: "items", product: "wow_classic", q: "", facets: [] }, ""), "product=wow_classic");
  });
});

describe("library: record relations", () => {
  it("names a relation from the side of the record on the page", () => {
    assert.equal(relationTitle("incoming", "obtained_from", "en"), "Loot");
    assert.equal(relationTitle("outgoing", "obtained_from", "ru"), "Где добыть");
    assert.equal(relationTitle("incoming", "creates", "en"), "Created by", "a recipe that creates the item is where it comes from");
    assert.equal(relationTitle("outgoing", "uses_reagent", "ru"), "Реагенты");
    assert.equal(relationTitle("outgoing", "belongs_to", "ru"), "Входит в");
    assert.equal(relationTitle("outgoing", "summoned_by", "en"), "Summoned by");
  });

  it("shows players' facts of a relation, not import bookkeeping", () => {
    const yesNo = { yes: "Yes", no: "No" };
    assert.deepEqual(relationshipAttributes({ chance_percent: null, difficulty_mask: -1, source_id: 130, source_type: "encounter" }, "en", yesNo), []);
    assert.deepEqual(relationshipAttributes({ order_index: 7, difficulty_mask: -1 }, "en", yesNo), []);
    assert.deepEqual(relationshipAttributes({ chance_percent: 12.5, quantity: 2 }, "ru", yesNo), ["Шанс добычи: 12.5%", "Количество: 2"]);
  });
});

it("search suggestions inherit all active facets and draft levels but not the old query", () => {
  const form = new FormData();
  form.set("q", "old");
  for (const facet of ["equipment/slots/legs", "cloth", ""]) form.append("facet", facet);
  form.set("minLevel", "80");
  form.set("minRequiredLevel", "0");
  form.set("maxLevel", "");
  const params = new URLSearchParams(librarySuggestionFilters(form));
  params.set("dataset", "items");
  const filters = parseLibraryListQuery(params);
  assert.deepEqual(filters?.facets, ["equipment/slots/legs", "cloth"]);
  assert.equal(filters?.minLevel, 80);
  assert.equal(filters?.minRequiredLevel, 0);
  assert.equal(filters?.q, "");
});

it("keeps all three Scatter Shot specializations distinct in results and suggestions", () => {
  const talents = [253, 254, 255].map((spec) => summary({ type: "pvp_talent", id: String(spec), name: "Scatter Shot",
    highlights: [{ key: "class_id", value: "3" }, { key: "specialization_id", value: String(spec) }] }));
  const rows = libraryRecordViews(talents, "en");
  assert.deepEqual(rows.map(row => row.spellContext), ["Hunter · Beast Mastery", "Hunter · Marksmanship", "Hunter · Survival"]);
  assert.equal(rankLibrarySuggestions(rows, "scatter").length, 3);
  assert.equal(libraryRecordView(talents[0], "ru").spellContext, "Охотник · Повелитель зверей");
});

it("reads the recipe quality instead of the game sprite code", () => {
  const sprite = "|A:Professions-ChatIcon-Quality-12-Tier2:20:20|a";
  const recipe = { type: "recipe", externalId: 1, id, name: `Refine Glass ${sprite}`, slug: "refine-glass-a-professions-chaticon-quality-12-tier2-20-20-a" };
  assert.equal(libraryRecordView(recipe, "en").name, "Refine Glass · Quality 2");
  assert.equal(libraryRecordView({ ...recipe, name: `Стекло ${sprite}` }, "ru").name, "Стекло · Качество 2");
  assert.equal(libraryRecordView(recipe, "en").href, `/library/recipes/${id}/refine-glass`);
});

it("groups item versions without promoting the first level and keeps the filters or the exact game ID", () => {
  const swords = [139037, 137225, 19019].map((externalId, index) => view({
    id: String(index), name: "Thunderfury", externalId, itemLevel: index === 0 ? 1 : 29, href: "/card/" + externalId,
  }));
  const [group] = rankLibrarySuggestions(swords, "Thunder");
  assert.equal(group.typeLabel, "Item · Multiple versions");
  assert.equal(group.itemLevel, undefined);
  assert.equal(group.href, "/search?q=Thunderfury&type=items");
  const [filtered] = rankLibrarySuggestions(swords, "Thunder", 8, { lang: "ru",
    filters: { q: "Thunderfury", dataset: "weapons", product: "wow_classic", minLevel: 20, facets: ["equipment/weapons/swords"] } });
  assert.match(filtered.typeLabel, /Несколько вариантов/);
  assert.equal(filtered.href, "/ru/library/weapons?product=wow_classic&q=Thunderfury&facet=equipment%2Fweapons%2Fswords&minLevel=20");
  const guards = swords.map(record => ({ ...record, type: "creature", name: "Stormwind Guard" }));
  const [groupedNPC] = rankLibrarySuggestions(guards, "Storm", 8, { product: "wow_classic" });
  assert.equal(groupedNPC.href, "/library/npcs?q=Stormwind+Guard&product=wow_classic");
  const [exact] = rankLibrarySuggestions(swords, "19019");
  assert.equal(exact.href, "/card/19019");
  assert.match(exact.typeLabel, /ID 19019/);
  assert.equal(exact.itemLevel, 29);
  assert.equal(swords[0].itemLevel, 1);
});
