import { craftingText } from "@/lib/library/crafting";
import { formatNumber } from "@/lib/format";
import type { Lang } from "@/lib/i18n";
import { cleanGameText } from "./gameMarkup";
import { tooltipContentCopy } from "./tooltipContentCopy";
import { className, PLAYABLE_CLASS_IDS, powerName } from "./tooltipNames";
import { powerCost, UNRESOLVED_TEMPLATE } from "./tooltipValues";

/** One block of a record's tooltip, as the catalog sends it. */
export type Block = Record<string, unknown>;
export const rows = (value: unknown) => Array.isArray(value) ? value as Block[] : [];

export function safeTooltipText(value: unknown, lang: Lang) {
  const text = cleanGameText(String(value ?? ""), lang);
  if (!text || UNRESOLVED_TEMPLATE.test(text)) {
    return UNRESOLVED_TEMPLATE.test(text)
      ? tooltipContentCopy[lang].descriptionIsNotResolved
      : "";
  }
  return text;
}

export function cleanWowText(value: string, lang: Lang) {
  const copy = tooltipContentCopy[lang];
  const scaling = copy.aScalingAmount;
  return value
    .replace(/\|c[0-9a-f]{8}/gi, "")
    // Named colours of the game client: |cnNORMAL_FONT_COLOR:text|r
    .replace(/\|cn[A-Z0-9_]+:/gi, "")
    .replace(/\|r/gi, "")
    .replace(/\$@spelldesc(\d+)/gi, "Spell #$1")
    .replace(/\$z\b/g, copy.yourHomeLocation)
    .replace(/\$\d+s\d+/gi, scaling)
    .replace(/\$s\d+/gi, scaling)
    .replace(/\$w\d+/gi, scaling)
    .replace(/\$d\b/gi, copy.theListedDuration)
    .replace(/\$t\d+/gi, copy.theListedInterval)
    .replace(/\$x\d+/gi, copy.several)
    .replace(/\$\?[^[]+\[/g, "")
    .replace(/\]\[\]/g, "")
    .trim();
}

/** "Dropped by: Vexie — Liberation of Undermine" line of an acquisition block (tooltip and record hero). */
export function acquisitionLabel(block: Block, lang: Lang) {
  const copy = tooltipContentCopy[lang];
  const sourceType = String(block.source_type ?? "");
  const name = craftingText(String(block.name ?? ""), lang);
  const location = String(block.location ?? "");
  if (sourceType === "encounter") {
    const prefix = copy.droppedBy;
    const chance = Number(block.chance_percent ?? 0);
    return `${prefix}${name || `Encounter #${String(block.source_id ?? "")}`}${location ? ` — ${location}` : ""}${chance > 0 ? ` — ${chance}%` : ""}`;
  }
  if (sourceType === "crafting_recipe") return `${copy.craftedWith}${name || `Spell #${String(block.source_id ?? "")}`}`;
  return "";
}

export function itemClassNames(block: Block, lang: Lang) {
  const classMask = BigInt(String(block.class_mask ?? "-1"));
  return classMask === -1n ? [] : PLAYABLE_CLASS_IDS.filter((id) => (BigInt.asUintN(32, classMask) & (1n << BigInt(id - 1))) !== 0n).map((id) => className(id, lang));
}

/** An all-zero pair is also the import default for missing race data. Never claim a restriction from it. */
export function itemRaceRequirement(block: Block, lang: Lang) {
  const copy = tooltipContentCopy[lang];
  const races = Array.isArray(block.races) ? Array.from(new Set(block.races.filter((race) => typeof race === "string" && race.trim()))) : [];
  if (races.length) return `${copy.races}: ${races.join(", ")}`;
  if (String(block.race_mask_0 ?? "-1") === "-1" && String(block.race_mask_1 ?? "-1") === "-1") return "";
  return copy.raceUnavailable;
}

export function formatCastTime(milliseconds: number, lang: Lang) {
  const copy = tooltipContentCopy[lang];
  if (milliseconds <= 0) return copy.instant;
  return `${copy.factCast} ${formatDuration(milliseconds, lang)}`;
}

export function formatDuration(milliseconds: number, lang: Lang) {
  const copy = tooltipContentCopy[lang];
  const seconds = milliseconds / 1000;
  if (seconds >= 60 && seconds % 60 === 0) return `${seconds / 60} ${copy.min}`;
  return `${formatNumber(seconds, lang, 3)} ${copy.sec}`;
}

export function formatPower(block: Block, lang: Lang) {
  const amount = Number(block.amount ?? 0);
  const percent = Number(block.percent ?? 0);
  const powerType = Number(block.power_type ?? 0);
  return `${percent > 0 ? `${formatGameNumber(percent)}%` : formatGameNumber(powerCost(amount, powerType))} ${powerName(powerType, lang)}`;
}

export function formatGameNumber(value: number) {
  if (!Number.isFinite(value)) return "0";
  return formatNumber(Number(value.toFixed(4)), "en", { maximumFractionDigits: 4, useGrouping: false });
}

export function formatMoney(copper: number, lang: Lang) {
  const copy = tooltipContentCopy[lang];
  const whole = Math.floor(copper);
  const gold = Math.floor(whole / 10_000);
  const silver = Math.floor((whole % 10_000) / 100);
  const remainder = whole % 100;
  const parts = [];
  if (gold) parts.push(`${formatNumber(gold, lang, 3)} ${copy.unitG}`);
  if (silver) parts.push(`${silver} ${copy.unitS}`);
  if (remainder || !parts.length) parts.push(`${remainder} ${copy.unitC}`);
  return parts.join(" ");
}
