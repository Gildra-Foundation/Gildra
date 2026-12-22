import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { foreverRecordWords } from "../../lib/forever/database/metadata.ts";
import { foreverThin } from "../../lib/forever/database/thin.ts";
import type { ForeverRecord } from "../../lib/forever/database/contract.ts";
import { helperRecordSlug, plainGameText, recordWords } from "../../lib/library/recordSeo.ts";
import { libraryRecordAddress } from "../../lib/library/routeGuard.ts";

const block = (type: string, fields: Record<string, unknown>) => ({ type, ...fields });

describe("library records: words for search results", () => {
  it("an item is named with its quality and level", () => {
    const item = { type: "item", name: "Cruel Greaves", quality: 4 };
    const facts = [{ key: "itemLevel", value: "623" }, { key: "slot", value: "Legs" }, { key: "requiredLevel", value: "80" }];
    const words = recordWords(item, "en", facts);
    assert.equal(words.title, "Cruel Greaves — WoW Epic Item, item level 623 — WowArcana");
    assert.match(words.description, /^Cruel Greaves is an item in World of Warcraft: Epic, Legs, item level 623, requires level 80\./);
    assert.equal(recordWords({ ...item, name: "Поножи" }, "ru", facts).title, "Поножи — предмет WoW, уровень предмета 623 — WowArcana");
    // The details give way, not the name.
    assert.equal(recordWords({ ...item, name: "Schematic: Deactivated Atomic Recalibrator" }, "en", facts).title, "Schematic: Deactivated Atomic Recalibrator — WoW Item — WowArcana");
  });

  it("a quest, an NPC and a talent say where they belong", () => {
    assert.equal(recordWords({ type: "quest", name: "Pearlhusk Crawler", tooltip: { blocks: [block("quest_info", { locations: [{ name: "Nazjatar" }] })] } }, "en").title, "Pearlhusk Crawler — WoW Quest, Nazjatar — WowArcana");
    const npc = (creature_type: string, creature_type_id: number) => ({ type: "creature", name: "Mehlar", tooltip: { blocks: [block("creature_info", { creature_type, creature_type_id }), block("world_info", { classification: "elite" })] } });
    assert.equal(recordWords(npc("Humanoid", 7), "en").title, "Mehlar — WoW Elite NPC, Humanoid — WowArcana");
    assert.equal(recordWords(npc("Not specified", 10), "en").title, "Mehlar — WoW Elite NPC — WowArcana");
    assert.equal(recordWords({ type: "pvp_talent", name: "Dragon Charge", tooltip: { blocks: [block("spell_owners", { entries: [{ name: "Fury", class_name: "Warrior" }] })] } }, "en").title, "Dragon Charge — WoW Fury Warrior PvP Talent — WowArcana");
  });

  it("the client's markup and values it left open never reach a search result", () => {
    assert.equal(plainGameText("|cFFFFD200Drop: |rDoomwalker|n|cFFFFD200Zone: |rTanaris"), "Drop: Doomwalker. Zone: Tanaris");
    assert.equal(plainGameText("[StandardAccuracy(1,1)] |cffffffffHit Chance|r\r\n\r\nThis move always goes first."), "This move always goes first.");
    assert.equal(plainGameText("Deals $s1 damage. Lasts 5 sec."), "Lasts 5 sec.");
    assert.equal(plainGameText("Vendor: Mukra|nCost: 125currency:1716"), "Vendor: Mukra.");
  });

  it("descriptions fit a snippet and are never empty", () => {
    const long = "Those who follow the way of the Light. ".repeat(12);
    for (const lang of ["en", "ru"] as const) for (const type of ["item", "spell", "faction", "map", "mount", "nosuch_type"]) for (const description of ["", "Short.", long]) {
      const words = recordWords({ type, name: "Thunderfury", description }, lang);
      assert.ok(words.description.length >= 60 && words.description.length <= 160, `${type}: ${words.description}`);
      assert.ok(words.title.length <= 65, words.title);
      assert.doesNotMatch(words.description, /undefined|……/);
    }
  });

  it("the game's helpers stay out of search, records a player looks for do not", () => {
    for (const [type, slug] of [["creature", "kill-credit"], ["creature", "spell-bunny"], ["creature", "invisible-stalker"], ["quest", "do-not-use"], ["spell", "intro-conversation"], ["area", "do-not-disturb"], ["area", "dev-area-h-copy"],
      ["faction", "monster-predator"], ["currency", "torghast-scoreboard-clear-percent"], ["achievement", "the-nexus-char-specific-hidden-copy"], ["encounter", "generic-template"]]) assert.ok(helperRecordSlug(slug, type), `${type} ${slug}`);
    for (const [type, slug] of [["creature", "dust-bunny"], ["creature", "coilfang-stalker"], ["battle_pet", "hexed-bunny"], ["quest", "a-book-by-its-cover"], ["achievement", "hidden-treasures-kun-lai-summit"], ["area", "the-hidden-pools"],
      ["item", "steam-tonk-controller"], ["spell", "fireball"], ["item", "copy-of-kirin-tor-monthly-november-issue"], ["toy", "crashin-thrashin-racer-controller"]]) assert.ok(!helperRecordSlug(slug, type), `${type} ${slug}`);
  });
});

describe("library records: the status of an address", () => {
  const id = "00116cf2-ca05-468b-9d7f-3c4053c9b8e2";
  const record = { type: "mount", id, slug: "white-stallion", externalId: 7, product: "wow" };
  const never = async () => { throw new Error("looked up"); };

  it("an id that is no id is a 404 for everyone, without a request", async () => {
    for (const path of ["/library/items/zzz/x", "/ru/library/items/19019/thunderfury"]) assert.equal(await libraryRecordAddress(path, null, false, never), "unknown", path);
    // The truncated 2026-10 address (/library/<dataset>/<type>/<id>) still moves; other library pages are not records.
    for (const path of [`/library/items/item/${id}`, "/library/items", "/library", `/library/items/item/${id}/x`, "/wow/forever/library/item/35"]) assert.equal(await libraryRecordAddress(path, null, false, never), null, path);
  });

  it("a crawler gets the 404 of an unknown record and the 308 of a stale address", async () => {
    const path = `/library/mounts/${id}/white-stallion`;
    assert.equal(await libraryRecordAddress(path, null, false, never), null, "a reader's request is not looked up");
    assert.equal(await libraryRecordAddress(path, null, true, async () => null), "unknown");
    assert.equal(await libraryRecordAddress(path, "wow_classic", true, async () => record), "unknown", "another edition's record");
    assert.equal(await libraryRecordAddress(path, null, true, async () => record), null);
    assert.equal(await libraryRecordAddress(path.replace("white-stallion", "old-name"), null, true, async () => record), path);
    assert.equal(await libraryRecordAddress(`/ru/library/records/${id}/white-stallion`, null, true, async () => record), `/ru${path}`);
    assert.equal(await libraryRecordAddress(path, null, true, async () => undefined), null, "the catalog did not answer: the page decides");
  });
});

describe("Forever records: words and thin pages", () => {
  const record = (fields: Partial<ForeverRecord>): ForeverRecord => ({ edition: "forever", build: "1", type: "item", id: 1, name: { en: "Brocade Gloves", ru: "Парчовые перчатки" }, facts: {}, relations: [], ...fields });

  it("the title names the game and the level, the description the facts of the page", () => {
    const gloves = record({ level: 21, requiredLevel: 16, slotId: 10, quality: 2 });
    assert.equal(foreverRecordWords(gloves, "en").title, "Brocade Gloves — WoW Forever Item, level 21 — WowArcana");
    assert.equal(foreverRecordWords(gloves, "ru").title, "Парчовые перчатки — предмет WoW Forever, уровень 21 — WowArcana");
    const { description } = foreverRecordWords(gloves, "en");
    assert.ok(description.length >= 100 && description.length <= 160 && description.includes("requires level 16"), description);
    assert.match(foreverRecordWords(record({ type: "spell", name: { en: "Fireball" }, facts: { rank: "Rank 3" } }), "en").title, /^Fireball \(Rank 3\) — WoW Forever Spell/);
  });

  it("a page with nothing but a name is thin; one fact, link or text makes it a page", () => {
    assert.ok(foreverThin(record({ level: 1, facts: { sell: 4 } })));
    assert.ok(foreverThin(record({ type: "spell", name: { en: "Kill Credit" }, description: { en: "Text" } })));
    for (const fields of [{ slotId: 10 }, { requiredLevel: 5 }, { effects: ["Restores mana."] }, { description: { en: "Text" } }, { relations: [{ type: "npc" as const, id: 2, kind: "reverse:sells" }] }, { locations: ["Durotar"] }]) assert.ok(!foreverThin(record(fields)), JSON.stringify(fields));
  });
});
