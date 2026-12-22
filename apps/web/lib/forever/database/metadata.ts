import type { Metadata } from "next";
import { libraryCopy } from "@/components/wow/forever/library/libraryCopy";
import { slotNames } from "@/components/wow/forever/library/slotNames";
import { instanceName } from "@/components/wow/forever/instanceLocalization";
import { plainGameText } from "@/lib/library/recordSeo";
import { clipDescription, pageOpenGraph } from "@/lib/seo/metadata";
import { fitTitle, joinDescription, type PageWords } from "@/lib/seo/pageWords";
import { foreverRecordPath, isForeverType, type ForeverLocale, type ForeverRecord } from "./contract";
import { withRussianEffects } from "./effects";
import { foreverHasRussian } from "./russian";
import { foreverRecord } from "./server";
import { foreverThin } from "./thin";

const words = {
  en: {
    kinds: { item: "Item", spell: "Spell", npc: "NPC", quest: "Quest", recipe: "Recipe" },
    about: (name: string, kind: string) => `${name} is ${/^(?:item|NPC)/.test(kind) ? "an" : "a"} ${kind} in World of Warcraft: Forever`,
    level: (value: number) => `level ${value}`, requires: (value: number) => `requires level ${value}`, skill: (value: number) => `skill ${value}`,
    rank: (value: string) => `Rank ${value}`,
    ways: {
      "reverse:sells": "sold by vendors", "reverse:drops": "drops from enemies", "reverse:reward": "a quest reward", "reverse:choice": "a quest reward",
      "reverse:creates": "crafted", "reverse:reagent": "used in recipes", "reverse:effect": "used by items", "reverse:ability": "used by recipes",
      "reverse:startsAt": "gives quests", "reverse:endsAt": "takes quests", sells: "sells goods", drops: "drops loot", reward: "gives a reward", choice: "a choice of rewards", next: "continues in another quest",
    },
    more: ["The in-game tooltip and related records in the WowArcana database.", "The in-game tooltip and related records."],
  },
  ru: {
    kinds: { item: "предмет", spell: "заклинание", npc: "персонаж", quest: "задание", recipe: "рецепт" },
    about: (name: string, kind: string) => `${name} — ${kind} World of Warcraft: Forever`,
    level: (value: number) => `уровень ${value}`, requires: (value: number) => `требуется уровень ${value}`, skill: (value: number) => `навык ${value}`,
    rank: (value: string) => `ранг ${value}`,
    ways: {
      "reverse:sells": "продаётся у торговцев", "reverse:drops": "падает с противников", "reverse:reward": "награда за задание", "reverse:choice": "награда за задание",
      "reverse:creates": "создаётся профессией", "reverse:reagent": "нужен для рецептов", "reverse:effect": "эффект предметов", "reverse:ability": "применяется в рецептах",
      "reverse:startsAt": "выдаёт задания", "reverse:endsAt": "принимает задания", sells: "продаёт товары", drops: "есть добыча", reward: "есть награда", choice: "награда на выбор", next: "есть продолжение",
    },
    more: ["Игровая подсказка и связанные записи в базе данных WowArcana.", "Игровая подсказка и связанные записи."],
  },
} as const;

/** Search title and description of a Forever record, from what its page shows: game text, levels, slot, profession, place. */
export function foreverRecordWords(record: ForeverRecord, lang: ForeverLocale): PageWords {
  const copy = libraryCopy[lang];
  const w = words[lang];
  const kind = w.kinds[record.type];
  const rank = /\d+/.exec(String(record.facts.rank ?? ""))?.[0];
  const name = `${record.name[lang] || record.name.en}${rank ? ` (${w.rank(rank)})` : ""}`;
  const profession = record.category && record.category in copy.professions ? copy.professions[record.category as keyof typeof copy.professions] : undefined;
  const skill = typeof record.facts.skill === "number" ? record.facts.skill : 0;
  const quality = record.type === "item" && record.quality !== undefined ? copy.qualities[record.quality] : undefined;
  // "Durotar · 56.3, 75.2": the zone alone says where.
  const place = record.locations?.[0]?.split(" · ")[0];
  const zone = place && instanceName(place, lang);
  // A zone the section has no Russian name for keeps its English one on the page; a Russian title goes without it.
  const level = record.level ? w.level(record.level) : record.type === "spell" && record.requiredLevel ? w.level(record.requiredLevel) : undefined;
  const detail = { item: level, spell: level, npc: lang === "ru" && zone && /[a-z]/i.test(zone) ? undefined : zone, quest: level, recipe: profession }[record.type];
  const base = lang === "ru" ? `${name} — ${kind} WoW Forever` : `${name} — WoW Forever ${kind}`;
  const title = fitTitle(...(detail ? [`${base}, ${detail} — WowArcana`] : []), `${base} — WowArcana`, base);

  const facts = [
    quality,
    record.slotId ? slotNames[lang][record.slotId] : undefined,
    profession,
    skill ? w.skill(skill) : undefined,
    record.level ? w.level(record.level) : undefined,
    record.requiredLevel ? w.requires(record.requiredLevel) : undefined,
    zone,
  ].filter(Boolean).join(", ");
  const about = `${w.about(name, lang === "en" && kind !== "NPC" ? kind.toLowerCase() : kind)}${facts ? ` (${facts})` : ""}.`;
  const text = plainGameText(record.description?.[lang] || record.description?.en || (lang === "ru" && withRussianEffects(record).effectsRu?.[0]) || record.effects?.[0] || "");
  const ways = [...new Set(record.relations.map((relation) => w.ways[relation.kind as keyof typeof w.ways]).filter(Boolean))].slice(0, 3).join(", ");
  const known = joinDescription(clipDescription(text ? `${about} ${text}` : about), ways && `${ways[0].toUpperCase()}${ways.slice(1)}.`);
  const description = known.length < 110 ? joinDescription(known, w.more.find((line) => known.length + line.length < 160) ?? "") : known;
  return { title, description };
}

/**
 * Metadata of one Forever record page. A Russian page of a record the snapshot has no Russian
 * name for repeats the English page: it stays out of the index and the English page names no
 * Russian twin (the sitemap lists the same pages, app/sitemaps/forever).
 */
export async function foreverRecordMetadata(lang: ForeverLocale, params: Promise<{ type: string; id: string }>): Promise<Metadata> {
  const { type, id } = await params;
  const record = isForeverType(type) && /^[1-9]\d{0,9}$/.test(id) ? await foreverRecord(type, Number(id)) : null;
  if (!record) return { title: "WoW Forever — WowArcana" };
  const en = foreverRecordPath(record.type, record.id, "en");
  const ru = foreverRecordPath(record.type, record.id, "ru");
  const own = foreverHasRussian(record);
  const canonical = lang === "ru" ? ru : en;
  const { title, description } = foreverRecordWords(record, lang);
  return {
    title,
    description,
    ...((lang === "ru" && !own) || foreverThin(record) ? { robots: { index: false, follow: true } } : {}),
    alternates: { canonical, languages: own ? { en, ru, "x-default": en } : { en, "x-default": en } },
    openGraph: pageOpenGraph(lang, { title, description, path: canonical }),
  };
}
