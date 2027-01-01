import assert from "node:assert/strict";
import { test } from "node:test";
import { recordFacts } from "../../components/database/recordFacts.ts";
import { className, requiredSkillLabel, spellTalentRelationLabel, subclassLabel, talentRelationLabel } from "../../components/database/tooltipNames.ts";
import { acquisitionLabel, formatCastTime, formatDuration, formatMoney, formatPower, itemClassNames, safeTooltipText } from "../../components/database/tooltipText.ts";
import type { CatalogRecord } from "../../lib/api/client.ts";

test("numbers of a tooltip read as the game writes them", () => {
  assert.equal(formatDuration(120_000, "en"), "2 min");
  assert.equal(formatDuration(1500, "en"), "1.5 sec");
  assert.equal(formatPower({ percent: 2.5, power_type: 0 }, "ru"), "2.5% маны");
  assert.match(formatMoney(1_230_405, "en"), /^123 \S+ 4 \S+ 5 \S+$/);
  assert.match(formatMoney(0, "en"), /^0 \S+$/);
});

test("codes of the game become words, unknown ones stay out", () => {
  assert.equal(className(13, "ru"), "Пробудитель");
  assert.equal(className(99, "en"), "");
  assert.equal(subclassLabel(4, 3, "en"), "Mail");
  assert.equal(subclassLabel(2, 7, "ru"), "Меч");
  assert.equal(subclassLabel(9, 1, "en"), "");
  assert.match(requiredSkillLabel(171, 50, "en"), /Alchemy \(50\)$/);
  assert.deepEqual(itemClassNames({ class_mask: 3 }, "en"), ["Warrior", "Paladin"]);
  assert.deepEqual(itemClassNames({ class_mask: -1 }, "en"), []);
});

test("spell details and summaries keep the same exact local cast time", () => {
  assert.equal(formatCastTime(1750, "ru"), "Время применения 1,75 с");
  assert.equal(formatCastTime(1750, "en"), "Cast time 1.75 sec");
  const record = { tooltip: { blocks: [{ type: "cast_time", milliseconds: 1750 }, { type: "cooldown", milliseconds: 25000 }] } } as unknown as CatalogRecord;
  assert.deepEqual(recordFacts(record, "ru").map(({ label, value }) => `${label} ${value}`), ["Время применения 1,75 с", "Восстановление 25 с"]);
  assert.equal(spellTalentRelationLabel("modifies", "ru"), "изменяет это заклинание");
  assert.equal(talentRelationLabel("modifies", "ru"), "Изменяет");
  assert.equal(spellTalentRelationLabel("unknown", "ru"), "");
});

test("a source without a kind the page knows leaves no line", () => {
  assert.match(acquisitionLabel({ source_type: "encounter", name: "Vexie", location: "Undermine", chance_percent: 12 }, "en"), /Vexie — Undermine — 12%$/);
  assert.equal(acquisitionLabel({ source_type: "unknown", name: "x" }, "en"), "");
  assert.equal(safeTooltipText(null, "en"), "");
});

test("the facts of a record are the ones its tooltip has", () => {
  const record = { tooltip: { blocks: [{ type: "item_level", value: 160 }, { type: "slot", code: 1 }, { type: "stack_limit", value: 1 }, { type: "price", sell: 0 }] } } as unknown as CatalogRecord;
  assert.deepEqual(recordFacts(record, "en").map(({ key, value }) => [key, value]), [["itemLevel", "160"], ["slot", "Head"]]);
});

test("an unresolved aura reference leaves the readable part of the spell intact", () => {
  assert.equal(safeTooltipText("$@spellaura440513", "en"), "");
  assert.equal(safeTooltipText("Призывает маунта. $@spellaura440513", "ru").trim(), "Призывает маунта.");
});

test("chain effects distinguish an unknown cap from an exact target count and show the magnitude of an attack slow", () => {
  assert.equal(safeTooltipText("Affects a game-defined value targets. A cyclone, slowing its attack speed by -20% for 12 sec.", "en"),
    "The number of targets is unknown. A cyclone, slowing its attack speed by 20% for 12 sec.");
  assert.equal(safeTooltipText("Поражает значение, определяемое игрой целей. Вихрь, снижая скорость ее атаки на -20% в течение 12 сек.", "ru"),
    "Число целей неизвестно. Вихрь, снижая скорость ее атаки на 20% в течение 12 сек.");
  assert.equal(safeTooltipText("Affects 3 targets. Attack speed -20%.", "en"), "Affects 3 targets. Attack speed -20%.");
  assert.equal(safeTooltipText("Поражает 5 целей. Снижает скорость атаки на 5%.", "ru"), "Поражает 5 целей. Снижает скорость атаки на 5%.");
});
