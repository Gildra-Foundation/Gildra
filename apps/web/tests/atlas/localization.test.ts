import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogLocaleView } from "../../lib/catalogLocale.ts";
import { sourceSpellNames } from "../../lib/wow/sourceSpellNames.ts";
import { initialStops } from "../../lib/data/wow/mythic/rubyLifePoolsData.ts";
import { consoleEnglish } from "../../components/api-console/consoleCopy.ts";
import { rotationResourceLabel } from "../../lib/platform/rotation/locale.ts";
import { langOf, altPath } from "../../lib/i18n-paths.ts";
import { wowSourceName, wowSourceText, wowNpcName, wowSpellName } from "../../lib/wow/sourceLocale.ts";
import { fullWowNameTable } from "../../lib/wow/fullWowNameTable.ts";
import { localizeRotationCatalog, mergeRotationAbility, localizeRotationResult, rotationComboName } from "../../lib/platform/rotation/locale.ts";
import type { RotationPreset, RotationSimulationResult, SavedRotationCombo } from "../../lib/platform/rotation/types.ts";

test("catalog display uses requested original fields without changing source data", () => {
  const source = { name: "English original", description: "English description", locale: "ru_RU", resolvedLocale: "en_US", localeFallback: true,
    tooltip: { plainText: "English tooltip" }, localizations: { ru_RU: { name: "Оригинальное название", description: "Исходное описание", resolvedDescription: "Описание с числами" } } };
  const display = catalogLocaleView(source, "ru");
  assert.equal(display.name, "Оригинальное название");
  assert.equal(display.description, "Описание с числами");
  assert.equal(display.tooltip, undefined, "English fallback tooltips must not enter Russian records");
  assert.equal(source.name, "English original");
  assert.equal(source.tooltip.plainText, "English tooltip");
  const missing = catalogLocaleView({ name: "English original", description: "English description", localeFallback: true }, "ru");
  assert.equal(missing.name, "");
  assert.equal(missing.description, "");
  assert.equal(catalogLocaleView({ name: "English original", description: "Description", locale: "en_US" }, "en").name, "English original");
});

test("original names localize labels and prose, while brands and unknown names stay distinct", () => {
  assert.equal(sourceSpellNames[1249262].ru, "Темный коллапс");
  assert.equal(sourceSpellNames[1249262].en, "Umbral Collapse");
  assert.equal(wowSourceName("Murder Row", "ru"), "Закоулок душегубов");
  assert.equal(wowSourceName("Nymrissa Wavecaller", "ru"), "Нимрисса Волногон");
  assert.equal(wowSourceName("Nymrissa Wavecaller", "en"), "Nymrissa Wavecaller");
  assert.equal(wowSourceText("Midnight · Umbral Collapse", "ru"), "Midnight · Темный коллапс");
  assert.equal(wowSourceText("Unknown effect", "ru"), "Unknown effect", "Never manufacture a game translation");
  assert.equal(wowSourceName("Unknown record", "ru"), "Unknown record", "Without a confirmed translation the English original is shown");
});

test("rotation matches spell IDs and preserves locale when saved English payloads arrive", () => {
  const ability = { id: "source-action", spellId: 101, name: "Source name", hint: "Source hint", iconUrl: "icon" };
  const preset = { slug: "fixture", abilities: [ability, { ...ability, id: "unavailable-action", spellId: 102 }], defaultRules: [ability.id] } as RotationPreset;
  const localized = localizeRotationCatalog(preset, new Map([[101, { name: "Название из источника", description: "Описание из источника" }]]), "ru");
  assert.equal(localized.abilities[0].name, "Название из источника");
  assert.equal(localized.abilities[0].spellId, ability.spellId);
  assert.equal(localized.abilities[0].id, ability.id);
  assert.equal(localized.abilities[1].name, "Source name");
  assert.equal(mergeRotationAbility(localized.abilities[0], ability).name, "Название из источника");
  assert.equal(preset.abilities[0].name, "Source name");
  const result = { dps: 1000, resourceLabel: "Rage", metrics: [], casts: [], rage: [], findings: [], cooldowns: [{ abilityId: ability.id, name: ability.name, uses: [0] }] } as unknown as RotationSimulationResult;
  const display = localizeRotationResult(result, localized.abilities, "ru");
  assert.equal(display.cooldowns?.[0].name, "Название из источника");
  assert.equal(display.resourceLabel, "Ярость");
  assert.equal(display.dps, result.dps);
  assert.equal(display.casts, result.casts);
  const withProc = { ...result, procs: [{ name: "Murder Row", start: 0, end: 1 }] } as unknown as RotationSimulationResult;
  assert.equal(localizeRotationResult(withProc, localized.abilities, "ru", {}, fullWowNameTable).procs?.[0].name, "Закоулок душегубов", "Runtime names use the loaded source names");
  assert.equal(localizeRotationResult(withProc, localized.abilities, "en", {}, fullWowNameTable).procs?.[0].name, "Murder Row");
});

test("language switching preserves user names and canonical paths", () => {
  const path = "/wow/characters/eu--realm--hero";
  assert.equal(altPath(path, "ru"), "/ru" + path);
  assert.equal(altPath("/ru" + path, "en"), path);
  assert.equal(langOf("/ru/wow"), "ru");
  assert.equal(langOf("/rune"), "en");
  const saved = { name: "My personal билд", nameSource: "custom", buildName: "Build", scenario: "execute", targetCount: 1 } as SavedRotationCombo;
  assert.equal(rotationComboName(saved, "ru"), saved.name);
  assert.equal(rotationComboName({ ...saved, nameSource: "generated" }, "ru", "Текущий билд"), "Текущий билд · Добивание");
});


test("resource names keep their game meaning and console UI translations stay English", () => {
  assert.equal(rotationResourceLabel("Rage", "ru"), "Ярость");
  assert.equal(rotationResourceLabel("Fury", "ru"), "Гнев");
  for (const [source, translated] of Object.entries(consoleEnglish)) {
    assert.ok(!/[А-Яа-яЁё]/.test(translated), `${source}: the English console label contains Russian`);
  }
});

test("deep route names resolve original identities without changing stored keys", () => {
  assert.equal(wowNpcName("Defier Draghar", "ru", 187897), "Драгхар Отрицатель");
  assert.equal(wowNpcName("Flashfrost Chillweaver", "ru", 188067), "Ткач Холода Морозной Вспышки");
  assert.equal(wowSpellName("Cold Claws", "ru", 1305234), "Хладные когти");
  assert.equal(wowSpellName("Cold Claws", "en", 1305234), "Cold Claws");
  assert.equal(wowSpellName("Bloodthirsty Gaze", "ru", 1317906), "Bloodthirsty Gaze", "An untranslated spell keeps its English name instead of an ID");
  assert.equal(initialStops[0].enemies[0].name, "Flashfrost Chillweaver");
  assert.equal(initialStops[3].title, "Defier Draghar");
  assert.equal(initialStops[3].forces, 7);
});

test("catalog rejects English text mislabeled as ru_RU without altering the source", () => {
  const source = { name: "Bloodthirsty Gaze", description: "Original English description", locale: "ru_RU", resolvedLocale: "ru_RU", localeFallback: false,
    localizations: { ru_RU: { name: "Bloodthirsty Gaze", description: "Original English description", resolvedDescription: "Original English description" } } };
  const display = catalogLocaleView(source, "ru");
  assert.equal(display.name, "");
  assert.equal(display.description, "");
  assert.equal(source.name, "Bloodthirsty Gaze");
});

test("a Russian catalog name keeps the game's Latin words, numerals and abbreviations", () => {
  // Names of live records the Russian record pages lost (library audit, 12 Nov 2026).
  const russian = [
    ["profession", "Ювелирное дело Midnight"], ["profession", "Горное дело Midnight"], ["profession", "Снятие шкур Legion"],
    ["profession", "Снятие шкур Midnight"],
    ["achievement", "Боец II: 1-й сезон Dragonflight"], ["achievement", "Астральный гладиатор: 3-й сезон The War Within"],
    ["achievement", "Ужасающий гладиатор: 1-й сезон Battle for Azeroth"], ["achievement", "Рейд-питомник V: Котоклизм"],
    ["achievement", "Знаток вылазок Midnight – лекарь"],
    ["creature", "Од'рей III"], ["spell", "Ортогональная оптика типа \"AZ3-PNT\""], ["spell", "Контент Midnight высокого уровня"],
    ["map", "Черный храм – Legion"], ["map", "Таверна Hearthstone"], ["map", "Братство Трюмных Крыс C"],
    ["currency", "Знание ювелирного дела Midnight"], ["currency", "Гонки драконов – личный рекорд – 11 Z1 R3, обратный маршрут"],
    ["faction", "Демон Леотераса V"], ["faction", "Скачки на баранах: ловушка DND"],
    ["currency", "Валюта за участие в сезоне рейтинговых PvP-игр"], ["spell", "PvP-аксессуар"], ["achievement", "500 почетных побед в PvP"],
    ["spell", "Призыв Хроми (DPS)"],
  ] as const;
  for (const [type, name] of russian) {
    const tooltip = { plainText: name };
    const localized = catalogLocaleView({ name, type, description: "Описание записи", locale: "ru_RU", resolvedLocale: "ru_RU", localeFallback: false, tooltip,
      localizations: { ru_RU: { name, description: "Описание записи", resolvedDescription: "" }, en_US: { name: "English name", description: "", resolvedDescription: "" } } }, "ru");
    assert.equal(localized.name, name, `${type}: ${name}`);
    assert.equal(localized.description, "Описание записи", name);
    assert.equal(localized.tooltip, tooltip, `${name}: the tooltip stays`);
    // A summary row carries no localizations: the same rule reads its name.
    const summary = catalogLocaleView({ name, type, description: "", locale: "ru_RU", tooltip }, "ru");
    assert.equal(summary.name, name, `${type} summary: ${name}`);
    assert.equal(summary.tooltip, tooltip);
  }
});

test("an English name under ru_RU is still not a Russian name", () => {
  // Records the game left untranslated: the catalog repeats the English original under ru_RU.
  const english = [
    ["spell", "Bloodthirsty Gaze"], ["map", "Garrison - Horde - Jewelcrafting 2"], ["map", "NAG Alliance Garrison Level 3"], ["map", "AB Phase 1"],
    ["map", "Molten Cay (Islands 6)"], ["creature", "Vignette Bunny"], ["instance", "Midnight"], ["faction", "REUSE"], ["faction", "GarInvasion_Primals"],
    ["item", "Val-Sharah Artifact Gem #1 [Holy]"], ["quest", "Midnight (81-89) E"],
  ] as const;
  for (const [type, name] of english) {
    const localized = catalogLocaleView({ name, type, description: "Text", locale: "ru_RU", resolvedLocale: "ru_RU", localeFallback: false, tooltip: { plainText: name },
      localizations: { ru_RU: { name, description: "Text", resolvedDescription: "Text" }, en_US: { name, description: "Text", resolvedDescription: "Text" } } }, "ru");
    assert.equal(localized.name, "", `${type}: ${name}`);
    assert.equal(localized.description, "", name);
    assert.equal(localized.tooltip, undefined, `${name}: no English tooltip on a Russian page`);
    const summary = catalogLocaleView({ name, type, description: "Text", locale: "ru_RU", tooltip: { plainText: name } }, "ru");
    assert.equal(summary.name, "", `${type} summary: ${name}`);
    assert.equal(summary.tooltip, undefined);
    assert.equal(catalogLocaleView({ name, type, locale: "en_US" }, "en").name, name, "the English page keeps it");
  }
  // Names without letters and the game's own brands are no one's language.
  assert.equal(catalogLocaleView({ name: "1337", type: "map", locale: "ru_RU" }, "ru").name, "1337");
  assert.equal(catalogLocaleView({ name: "Midnight", type: "expansion", locale: "ru_RU" }, "ru").name, "Midnight");
  assert.equal(catalogLocaleView({ name: "World of Warcraft", type: "faction", locale: "ru_RU" }, "ru").name, "World of Warcraft");
  // A Russian name on an English page is as wrong as before, with or without Latin words beside it.
  assert.equal(catalogLocaleView({ name: "Ювелирное дело Midnight", type: "profession", locale: "en_US" }, "en").name, "");
  assert.equal(catalogLocaleView({ name: "Смертельный удар", type: "spell", locale: "en_US" }, "en").name, "");
});

test("Retail raid progress recognizes full journal titles and both apostrophes", () => {
  assert.equal(wowSourceName("The Tidebound Grotto", "ru"), "Приливный грот");
  for (const name of ["The Unbinding of Kith'ix", "The Unbinding of Kith’ix"]) {
    assert.equal(wowSourceName(name, "ru"), "Освобождение Кит’икса");
    assert.equal(wowSourceName(name, "en"), name);
  }
});

test("explicit English fallback keeps the achievement name and requirement for a labelled page", () => {
  const original = { name: "Dual Talent Specialization", description: "", resolvedDescription: "Visit your class trainer at level 40." };
  const display = catalogLocaleView({ type: "achievement", name: "", description: "", locale: "ru_RU", resolvedLocale: "en_US",
    localeFallback: true, localizations: { en_US: original } }, "ru");
  assert.equal(display.name, original.name);
  assert.equal(display.description, original.resolvedDescription);
  assert.equal(display.localeFallback, true);
});

test("package rows remain localized even when the heading falls back to English", () => {
  const reward = { type: "quest_reward_package", items: [{ name: "Кольцо", quantity: 1 }] };
  const record = { type: reward.type, localeFallback: true, resolvedLocale: "en_US", name: "Quest reward package #1",
    tooltip: { blocks: [{ type: "name", text: "English" }, reward] } };
  const ru = catalogLocaleView(record, "ru");
  assert.deepEqual(ru.tooltip?.blocks, [reward]);
  assert.deepEqual(catalogLocaleView(ru, "ru").tooltip?.blocks, [reward]);
  assert.equal(record.tooltip.blocks.length, 2);
});

test("Russian Skinning keeps the existing slug but uses the Cyrillic initial for display and search", async () => {
  const { catalogSearchQuery } = await import("@/lib/platform/catalog/searchQuery");
  const source = { name: "Cнятие шкур Midnight", type: "profession", slug: "cнятие-шкур-midnight" };
  const display = catalogLocaleView(source, "ru");
  assert.equal(display.name, "Снятие шкур Midnight");
  assert.equal(display.slug, source.slug);
  assert.equal(source.name[0], "C");
  assert.equal(catalogSearchQuery(source.name), catalogSearchQuery(display.name));
  assert.equal(catalogSearchQuery("cнятие шкур"), "снятие шкур");
  assert.equal(catalogSearchQuery("Classic Skinning"), "Classic Skinning");
});

test("an untranslated quest retains its game title and localized requirements and rewards on repeated projection", () => {
  const title = { name: "Midnight (80) E", description: "English text", resolvedDescription: "" };
  const facts = { type: "quest_info", requirements: { min_level: 80, max_level: 80 },
    rewards: [{ type: "experience", amount: 17650 }, { type: "item", name: "Контейнер с товарами поля битвы" }] };
  const tooltip = { blocks: [{ type: "description", text: title.description }, facts] };
  const quest = { ...title, type: "quest", tooltip, locale: "ru_RU", localeFallback: false };
  const variants: Record<string, typeof title>[] = [{ en_US: title, ru_RU: title }, { en_US: title }];
  for (const localizations of variants) {
    const display = catalogLocaleView({ ...quest, localizations }, "ru");
    assert.equal(display.name, title.name);
    assert.equal(display.localeFallback, true);
    assert.equal(display.description, "");
    assert.deepEqual(display.tooltip.blocks, [facts]);
    assert.deepEqual(catalogLocaleView(display, "ru"), display);
  }
  assert.equal(tooltip.blocks.length, 2);
  assert.equal(catalogLocaleView({ ...quest, locale: "en_US" }, "en").tooltip, tooltip);
});

test("an English-only Classic item keeps its source name and structured item stats on the RU page", () => {
  const title = { name: "Monster - Item, 2H Alliance Wood Axe", description: "", resolvedDescription: "" };
  const facts = [{ type: "item_level", value: 1 }, { type: "subclass", class_id: 2, subclass_id: 1 },
    { type: "required_level", value: 1 }, { type: "price", sell: 2 }];
  const item = { ...title, type: "item", locale: "ru_RU", localizations: { ru_RU: title, en_US: title },
    tooltip: { blocks: [{ type: "name", text: title.name }, ...facts] }, localeFallback: false };
  const projected = catalogLocaleView(item, "ru");
  assert.equal(projected.name, title.name);
  assert.equal(projected.localeFallback, true);
  assert.deepEqual(projected.tooltip.blocks, facts);
  assert.deepEqual(catalogLocaleView(projected, "ru"), projected);
  assert.equal(item.tooltip.blocks.length, 5);
});
