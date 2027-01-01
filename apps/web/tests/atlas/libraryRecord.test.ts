import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  bossNeighbours, encounterInstance, instanceBosses, itemLevelCell, lootLookups, lootRows, mapLimit, mountAchievementName, relationGroups, sameName,
  type LootFacts, type Relationship,
} from "../../components/database/recordSections.ts";
import { formatQuestText, playerText } from "../../lib/gameText.ts";
import { itemRaceRequirement } from "../../components/database/tooltipText.ts";
import { itemStatNames } from "../../components/database/itemStats.ts";
import { chargeCount, powerCost, spellDescriptionText } from "../../components/database/tooltipValues.ts";

let next = 0;
const rel = (direction: Relationship["direction"], relation: string, entity: Partial<Relationship["entity"]>, attributes: Record<string, unknown> = {}): Relationship => {
  next += 1;
  return { direction, relation, attributes, entity: { id: `id-${next}`, type: "item", externalId: next, name: `Record ${next}`, ...entity } };
};

describe("library record: game text", () => {
  it("drops only the unresolved level cap from item effects", () => {
    assert.equal(playerText("Castable in combat. Cannot be used by players higher than level the maximum level.", "en"), "Castable in combat.");
    assert.equal(playerText("Можно применять в бою. Игроки выше the maximum level-го уровня не могут применить этот предмет.", "ru"), "Можно применять в бою.");
    const known = "Cannot be used by players higher than level 80.";
    assert.equal(playerText(known, "en"), known);
  });

  it("preserves bleed intervals and resolved damage while collapsing a wholly unknown combo table", () => {
    const en = [1, 2, 3, 4, 5].map(n => n + (n === 1 ? " point " : " points") + ": X damage over 12 sec.").join("\n");
    const ru = ["1 прием", "2 приема", "3 приема", "4 приема", "5 приемов"].map(n => n + ": X ед. урона за 12 сек.").join("\n");
    assert.equal(playerText("Bleed damage every 2 sec seconds. Damage scales:\n" + en, "en"), "Bleed damage every 2 sec. Damage scales. Damage is dealt over 12 sec.");
    assert.equal(playerText("Получение урон от истечения кровью раз в 2 сек сек. Урон растёт: " + ru, "ru"), "Урон от кровотечения раз в 2 сек. Урон растёт. Урон наносится в течение 12 с.");
    assert.match(playerText("Damage scales: " + en.replace("X", "15"), "en"), /15 damage over 12 sec/);
    assert.match(playerText("Урон растёт: " + ru.replace("12 сек", "10 сек"), "ru"), /10 сек/);
  });

  it("keeps a known healing interval without inventing a per-tick value", () => {
    assert.equal(playerText("Healing a game-defined value health every 3 sec sec.", "en"), "Restores health every 3 sec.");
    assert.equal(playerText("Восполняет значение, определяемое игрой ед. здоровья раз в 3 сек сек.", "ru"), "Восстанавливает здоровье раз в 3 сек.");
    assert.equal(playerText("Healing 300 health every 2 sec. sec.", "en"), "Healing 300 health every 2 sec.");
  });

  it("reads values the catalog could not resolve as X, in both languages", () => {
    assert.equal(playerText("Deals a game-defined value Fire damage to a random enemy.", "en"), "Deals X Fire damage to a random enemy.");
    assert.equal(playerText("Наносит значение, определяемое игрой ед. урона от огня.", "ru"), "Наносит X ед. урона от огня.");
    assert.equal(playerText("снижая скорость атаки на значение, определяемое игрой% в течение 12 сек.", "ru"), "снижая скорость атаки на X% в течение 12 сек.");
    assert.equal(playerText("Riding him is  truly a feat.", "en"), "Riding him is truly a feat.");
  });

  it("addresses the player as the game does, not with template braces", () => {
    assert.equal(formatQuestText("Meet me by Dreadmaul, {class}. Thanks, {name}!", "en"), "Meet me by Dreadmaul, hero. Thanks, adventurer!");
    assert.equal(playerText("Спасибо, {name}.", "ru"), "Спасибо, герой.");
  });

  it("lists known races without treating an empty mask as proof of restrictions", () => {
    assert.equal(itemRaceRequirement({ race_mask_0: "-1", race_mask_1: "-1" }, "ru"), "");
    assert.match(itemRaceRequirement({ race_mask_0: "0", race_mask_1: "0" }, "ru"), /нет данных/);
    assert.match(itemRaceRequirement({ race_mask_0: "4", race_mask_1: "0" }, "en"), /missing/);
    assert.equal(itemRaceRequirement({ races: ["Human", "Dwarf", "Human"] }, "en"), "Races: Human, Dwarf");
  });

  it("names the stats of an item whose build gives types without values", () => {
    const variants = [{ key: "base", stats: [] }, { key: "raidbots:encounter", stats: [{ type: 7, value: null }, { type: 73, value: null }, { type: 36, value: null }, { type: 7, value: null }, { type: 999 }] }];
    assert.deepEqual(itemStatNames(variants, "en"), ["Agility / Intellect", "Stamina", "Haste"]);
    assert.deepEqual(itemStatNames([{ stats: [] }], "en"), []);
  });
});

describe("library record: tooltip values", () => {
  it("prints a spell's cost in the units a player spends", () => {
    // Stored amounts of live spells (power block of the record) and their cost in the game.
    const costs: [string, number, number, number][] = [
      ["Mortal Strike, rage", 300, 1, 30], ["Slam, rage", 200, 1, 20], ["Ignore Pain, rage", 350, 1, 35],
      ["Death Coil, runic power", 300, 6, 30], ["Death Strike, runic power", 450, 6, 45],
      ["Chaos Bolt, soul shards", 20, 7, 2], ["Starfall, astral power", 500, 8, 50], ["Devouring Plague, insanity", 5000, 13, 50],
      ["Kill Command, focus", 30, 2, 30], ["Sinister Strike, energy", 45, 3, 45], ["Obliterate, runes", 2, 5, 2],
      ["Templar's Verdict, holy power", 3, 9, 3], ["Earth Shock, maelstrom", 60, 11, 60], ["Rising Sun Kick, chi", 2, 12, 2],
      ["Chaos Strike, fury", 40, 17, 40], ["Disintegrate, essence", 3, 19, 3], ["flat mana", 120, 0, 120], ["unknown power type", 7, 99, 7],
    ];
    for (const [name, stored, powerType, cost] of costs) assert.equal(powerCost(stored, powerType), cost, name);
  });

  it("counts an item's charges as the game does and never prints a negative count", () => {
    assert.equal(chargeCount(-1), 0, "a single-use potion has no charges line");
    assert.equal(chargeCount(0), 0);
    assert.equal(chargeCount(null), 0);
    assert.equal(chargeCount(undefined), 0);
    assert.equal(chargeCount("x"), 0);
    assert.equal(chargeCount(-3), 3, "Healthstone");
    assert.equal(chargeCount(-5), 5, "Wizard Oil");
    assert.equal(chargeCount(-10), 10, "Minor Recombobulator");
    assert.equal(chargeCount(2), 2);
  });

  it("reads a spell's description from the resolved text when the catalog has one", () => {
    const template = "A vicious strike that deals a game-defined value Physical damage and reduces the effectiveness of healing on the target by a game-defined value% for 10 sec.";
    const resolved = "A vicious strike that deals 182 Physical damage and reduces the effectiveness of healing on the target by 50% for 10 sec.";
    assert.equal(spellDescriptionText({ type: "spell", resolvedDescription: resolved }, template), resolved);
    assert.equal(spellDescriptionText({ type: "pvp_talent", resolvedDescription: resolved }, template), resolved);
    assert.equal(spellDescriptionText({ type: "spell", resolvedDescription: "" }, template), template);
    assert.equal(spellDescriptionText({ type: "spell", resolvedDescription: null }, template), template);
    assert.equal(spellDescriptionText({ type: "spell" }, template), template);
    assert.equal(spellDescriptionText({ type: "spell", resolvedDescription: "Deals $s1 damage." }, template), template, "a raw token is not a resolved text");
    assert.equal(spellDescriptionText({ type: "spell", resolvedDescription: "$@spellaura440513" }, template), template);
    assert.equal(spellDescriptionText({ type: "item", resolvedDescription: "Another text." }, "Flavour text."), "Flavour text.", "an item's quote is its own block");
    // Russian has no resolved numbers yet: the same sentence comes back and still reads as X.
    const russian = "Жестокий удар, наносящий значение, определяемое игрой ед. физического урона.";
    assert.equal(playerText(spellDescriptionText({ type: "spell", resolvedDescription: russian }, russian), "ru"), "Жестокий удар, наносящий X ед. физического урона.");
  });
});

describe("library record: related groups", () => {
  it("offers only playable specializations on class pages in either language", () => {
    for (const name of ["Initial", "Начальный"]) {
      const initial = rel("incoming", "belongs_to", { type: "specialization", externalId: 1456, name });
      const havoc = rel("incoming", "belongs_to", { type: "specialization", externalId: 577, name: "Havoc" });
      assert.deepEqual(relationGroups([initial, havoc])[0].entries, [havoc]);
      assert.deepEqual(relationGroups([initial]), []);
    }
  });

  it("leaves client placeholders out and shows a record once, in the group a player looks for first", () => {
    const recipe = { id: "recipe", type: "recipe", name: "Thunderfury" };
    const groups = relationGroups([
      rel("incoming", "creates", recipe),
      rel("incoming", "creates", { name: "TK34[DNT]", type: "recipe" }),
      rel("outgoing", "obtained_from", recipe),
      rel("incoming", "rewards", { type: "quest", name: "Rise, Thunderfury!" }),
    ]);
    assert.deepEqual(groups.map((group) => group.key), ["outgoing:obtained_from", "incoming:rewards"]);
    assert.equal(groups[0].entries[0].entity.id, "recipe");
  });
});

describe("library record: instances and bosses", () => {
  const instance = { id: "mc", type: "instance", name: "Molten Core" };
  const bosses = [
    rel("incoming", "belongs_to", { id: "rag", type: "encounter", name: "Ragnaros" }, { order_index: 10 }),
    rel("incoming", "belongs_to", { id: "luc", type: "encounter", name: "Lucifron" }, { order_index: 1 }),
    rel("incoming", "belongs_to", { id: "mag", type: "encounter", name: "Magmadar" }, { order_index: 2 }),
  ];

  it("lists the bosses in the Adventure Guide's order", () => {
    assert.deepEqual(instanceBosses(bosses).map((entry) => entry.entity.name), ["Lucifron", "Magmadar", "Ragnaros"]);
  });

  it("keeps both loot versions in one numbered slot with the same previous and next boss", () => {
    const duplicate = rel("incoming", "belongs_to", { id: "alt", type: "encounter", name: "Magmadar" }, { order_index: 2 });
    const raid = [...bosses, duplicate, duplicate];
    assert.equal(instanceBosses(raid).length, 3);
    for (const id of ["mag", "alt"]) {
      const { previous, next, versions } = bossNeighbours(raid, id);
      assert.deepEqual([previous?.id, next?.id], ["luc", "rag"]);
      assert.deepEqual(versions.map(v => v.id), ["mag", "alt"]);
    }
    assert.equal(instanceBosses([...bosses, { ...duplicate, attributes: { order_index: 3 } }]).length, 4);
  });

  it("steps from a boss to the ones before and after it", () => {
    const names = (id: string) => {
      const { previous, next } = bossNeighbours(bosses, id);
      return [previous?.name, next?.name];
    };
    assert.deepEqual(names("mag"), ["Lucifron", "Ragnaros"]);
    assert.deepEqual(names("luc"), [undefined, "Magmadar"]);
    assert.deepEqual(names("unknown"), [undefined, undefined]);
    assert.equal(encounterInstance([rel("outgoing", "belongs_to", instance)])?.name, "Molten Core");
  });

  it("matches a creature and a boss by their exact name", () => {
    assert.ok(sameName("Ragnaros", " ragnaros "));
    assert.ok(!sameName("Ragnaros", "Lil' Ragnaros"));
    assert.ok(!sameName("", ""));
  });
});

describe("library record: loot table", () => {
  const loot = [
    rel("incoming", "obtained_from", { id: "crown-37", name: "Crown of Flame", itemLevel: 37 }),
    rel("incoming", "obtained_from", { id: "crown-60", name: "Crown of Flame", itemLevel: 60, iconUrl: "https://api.wowarcana.com/v1/media/crown" }),
    rel("incoming", "obtained_from", { id: "sulfuras", name: "Sulfuras, the Extinguished Hand", itemLevel: 37, quality: 4 }),
    rel("incoming", "obtained_from", { id: "egg", name: "Smoldering Egg of Millagazor", itemLevel: 1 }),
    rel("incoming", "obtained_from", { id: "dnt", name: "TK34[DNT]" }),
    rel("outgoing", "belongs_to", { id: "fl", type: "instance", name: "Firelands" }),
  ];
  const facts = new Map<string, LootFacts>([
    ["crown-60", { quality: 4, slotCode: 1, slot: "Head", kind: "Mail" }],
    ["sulfuras", { slotCode: 17, slot: "Two-Hand", kind: "Two-Handed Mace" }],
  ]);

  it("shows one row per piece with its item levels, linked to the highest one, in paper-doll order", () => {
    const rows = lootRows(loot, facts);
    assert.deepEqual(rows.map((row) => row.name), ["Crown of Flame", "Sulfuras, the Extinguished Hand", "Smoldering Egg of Millagazor"]);
    assert.equal(rows[0].id, "crown-60");
    assert.deepEqual(rows[0].itemLevels, [37, 60]);
    assert.equal(itemLevelCell(rows[0].itemLevels), "37 / 60");
    assert.deepEqual([rows[0].quality, rows[0].slot, rows[0].kind], [4, "Head", "Mail"]);
    assert.equal(rows[1].quality, 4, "the summary's quality stays when the record adds none");
    assert.equal(itemLevelCell(rows[2].itemLevels), undefined, "item level 1 is no level for a player");
  });

  it("reads in full only the rows that still lack a fact, up to a limit", () => {
    const rows = lootRows(loot, facts);
    assert.deepEqual(lootLookups(rows), ["egg"]);
    assert.deepEqual(lootLookups(rows, 0), []);
  });
});

describe("library record: bounded reads", () => {
  it("keeps every result in place and turns a failure into an empty slot", async () => {
    let running = 0;
    let peak = 0;
    const results = await mapLimit([1, 2, 3, 4, 5], 2, async (value) => {
      running += 1;
      peak = Math.max(peak, running);
      await new Promise((resolve) => setTimeout(resolve, 5));
      running -= 1;
      if (value === 3) throw new Error("slow");
      return value * 10;
    });
    assert.deepEqual(results, [10, 20, undefined, 40, 50]);
    assert.ok(peak <= 2);
  });
});

it("refining uses localized item names, real quantities and separate quality labels", async () => {
  const { refiningRecipe, recipeItemNames } = await import("../../lib/library/crafting.ts");
  const marker = "|A:Professions-ChatIcon-Quality-12-Tier1:20:20|a";
  const english = `Refine 18 Duskshrouded Stone ${marker} to 1 Duskshrouded Stone ${marker.replace("Tier1", "Tier2")}.`;
  const input = { name: "Затемненный камень", quantity: 18, entity_id: "first" };
  const output = { name: "Затемненный камень", entity_id: "last" };
  const tooltip = { blocks: [{ type: "recipe_info", reagents: [input], outputs: [output] }, { type: "description", text: `ур. 18 ${marker}` }] };
  const projected = refiningRecipe(tooltip, english, "ru");
  assert.equal(projected?.description, "Затемненный камень · Качество 1 ×18 → Затемненный камень · Качество 2 ×1");
  const links = recipeItemNames(projected?.tooltip.blocks);
  assert.equal(links.get("last"), "Затемненный камень · Качество 2");
  assert.equal(links.get("first"), "Затемненный камень · Качество 1");
  assert.equal(refiningRecipe(tooltip, english.replace("18", "19"), "en"), undefined);
  assert.equal(input.name, "Затемненный камень");
});

it("keeps pet skill levels, known effects and literal durations without client formulas", async () => {
  const { battlePetBlocks } = await import("../../components/database/petAbilityText.ts");
  const effects = (text: string) => [{ type: "effect", text }];
  const ru = battlePetBlocks(effects("Укус (1): Вероятность попадания: [StandardAccuracy(1,1)] Наносит [StandardDamage(1,1)] ед. |3-9([School()])."), "ru");
  assert.deepEqual(ru[0], { type: "pet_ability", name: "Укус", level: 1, text: "Наносит урон." });
  const en = battlePetBlocks(effects("Eye (2): Increases damage by [abs(abilityStateMod(25,154))]% for 1 round."), "en");
  assert.deepEqual(en[0], { type: "pet_ability", name: "Eye", level: 2, text: "Increases damage for 1 round." });
  const beam = battlePetBlocks(effects("Beam (10): Damage increases by [FormatDamage(foo() * AttackBonus())] each time. Max [FormatDamage(points())] [School()] damage."), "en");
  assert.equal(beam[0].text, "Damage increases each time.");
  assert.equal(beam[0].level, 10);
  assert.deepEqual(battlePetBlocks(effects("Blink (15): Moves."), "en"), [{ type: "pet_ability", name: "Blink", level: 15, text: "Moves." }]);
  assert.equal(beam[1].type, "subtext");
});

it("toy flavour survives once while resolved effects take precedence over template quotes", async () => {
  const { toyBlocks } = await import("../../components/database/toyText.ts");
  const effect = { type: "effect", text: "Summon a Coffer Chomper for 5 min." };
  const duplicate = { type: "description", text: "Summon a Coffer Chomper for a game-defined value." };
  const flavour = { type: "description", text: "Let the hunt begin!" };
  assert.deepEqual(toyBlocks([duplicate, effect], "en"), [effect]);
  assert.deepEqual(toyBlocks([flavour, effect, { type: "description", text: flavour.text + "\n" + effect.text }], "en"), [flavour, effect]);
  const russian = { type: "effect", text: "Призывает Хрустящик на 5 мин." };
  assert.deepEqual(toyBlocks([russian, { type: "description", text: "Призывает Хрустящик на значение, определяемое игрой." }], "ru"), [russian]);
});

it("links a single named mount achievement without guessing for other sources", () => {
  assert.equal(mountAchievementName('Достижение: "Да я его в одиночку: Киндо\'джан"'), "Да я его в одиночку: Киндо'джан");
  assert.equal(mountAchievementName("Achievement: Let Me Solo Him: Kindo'Jan"), "Let Me Solo Him: Kindo'Jan");
  assert.equal(mountAchievementName("Achievement: Test\nZone: Other"), undefined);
  assert.equal(mountAchievementName("Vendor: Test"), undefined);
});
