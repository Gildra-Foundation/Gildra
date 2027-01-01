import { isReputationActivity, recipeSkills } from "@/lib/library/skillLines";
import { isKeystoneGuide } from "@/lib/library/journalGuide";
import type { Lang } from "@/lib/i18n-paths";
import { clipDescription } from "@/lib/seo/metadata";
import { fitTitle, type PageWords } from "@/lib/seo/pageWords";
import { recordKinds, recordSeoCopy } from "./recordSeoCopy";

type Block = Record<string, unknown>;
type SeoRecord = { type: string; externalId?: number; name: string; description?: string; quality?: number; tooltip?: { blocks?: Block[] | null } | null };
/** A fact the record page prints (components/database recordFacts): `itemLevel`, `slot`, `cast`… */
type SeoFact = { key: string; value: string };

/**
 * The client's texts carry its own markup: colours (|cFFFFD200…|r), breaks (|n), textures (|T…|t),
 * battle-pet formulas ([StandardDamage(1,1)]) and unresolved values ($s1). A search result shows words only;
 * a sentence built around a missing value is left out with it.
 */
export function plainGameText(text: string) {
  return text
    .replace(/\|T[^|]*\|t|\|A[^|]*\|a/g, "")
    .replace(/\|c[0-9a-f]{8}|\|r|\|h/gi, "")
    .replace(/\|n|[\r\n]+/gi, ". ")
    .split(/(?<=[.!?…])\s+/)
    .filter((sentence) => !/\[[^\]]*\(|\$[@{<\w]|\{\w+\}|currency:\d/.test(sentence))
    .join(" ")
    .replace(/\s+([.,;:!?])/g, "$1")
    .replace(/([.!?:;,])(?:\s*\.)+/g, "$1")
    .replace(/^[\s.,;:–—-]+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

const list = (value: unknown): Block[] => (Array.isArray(value) ? value.filter((entry) => entry && typeof entry === "object") : []);
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const names = (value: unknown, limit = 3) => [...new Set(list(value).map((entry) => text(entry.name)).filter(Boolean))].slice(0, limit).join(", ");

/** "Not specified": the game's own type of creatures without one. */
const UNSPECIFIED_CREATURE = 10;

/** What tells this record from others of its type, short enough for a title, and the facts for its description. */
function recordDetails(record: SeoRecord, lang: Lang, facts: readonly SeoFact[]) {
  const copy = recordSeoCopy[lang];
  const block = (type: string) => record.tooltip?.blocks?.find((entry) => entry.type === type);
  const fact = (key: string) => facts.find((entry) => entry.key === key)?.value ?? "";
  const info = block("collection_info");
  const world = block("world_info");
  const range = world?.level_range as { min?: number; max?: number } | undefined;
  const levels = range?.max ? copy.level(range.min && range.min !== range.max ? `${range.min}–${range.max}` : String(range.max)) : "";
  switch (record.type) {
    case "item": {
      const quality = record.quality === undefined ? "" : copy.qualities[record.quality] ?? "";
      const level = fact("itemLevel") && copy.itemLevel(fact("itemLevel"));
      const line = plainGameText(text(block("name_description")?.text));
      return { before: quality, after: level, facts: [quality, fact("slot"), fact("subclass"), level, fact("requiredLevel") && copy.requires(fact("requiredLevel")), line] };
    }
    case "spell":
      return { before: "", after: "", facts: [fact("cast") && copy.cast(fact("cast")), fact("range") && copy.range(fact("range")), fact("cooldown") && copy.cooldown(fact("cooldown"))] };
    case "creature": {
      const creature = block("creature_info");
      const type = Number(creature?.creature_type_id) === UNSPECIFIED_CREATURE ? "" : text(creature?.creature_type);
      const elite = world?.classification === "elite" || world?.classification === "rareelite" ? copy.elite : "";
      return { before: elite, after: type, facts: [type, text(creature?.creature_family), elite, names(creature?.locations)] };
    }
    case "quest": {
      const quest = block("quest_info");
      const place = names(quest?.locations, 1);
      const level = Number(quest?.min_level) > 0 ? copy.level(String(quest!.min_level)) : "";
      return { before: "", after: place, facts: [names(quest?.locations), level, names(quest?.quest_lines, 1)] };
    }
    case "recipe": {
      const recipe = block("recipe_info");
      const profession = recipeSkills(list(recipe?.professions)).skills[0];
      const skill = Number(profession?.rank);
      return { before: text(profession?.name), after: "", facts: [text(profession?.name), skill > 1 && copy.skill(skill), names(recipe?.reagents) && copy.reagents(names(recipe?.reagents))] };
    }
    case "pvp_talent": {
      const owner = list(block("spell_owners")?.entries)[0];
      const spec = [text(owner?.name), text(owner?.class_name)].filter(Boolean).join(" ");
      return { before: spec, after: "", facts: [spec] };
    }
    case "transmog_set": {
      const own = [text(info?.group_name), text(info?.expansion_name)].filter((entry) => entry && entry !== record.name);
      return { before: "", after: own[0] ?? "", facts: [...own, fact("subclass")] };
    }
    case "achievement": {
      const category = names(block("achievement_info")?.categories ?? record.tooltip?.blocks?.find((entry) => Array.isArray(entry.categories))?.categories, 1);
      return { before: "", after: category, facts: [category] };
    }
    case "area":
    case "map": {
      const above = names(world?.ancestors, 1) || text((world?.world_map as Block | undefined)?.name);
      const place = above === record.name ? "" : above;
      return { before: "", after: place, facts: [place, levels] };
    }
    case "currency": {
      // The currency window's own group ("Player vs. Player"); its other lines are a cap or the word "Hidden".
      const line = plainGameText(text(block("subtext")?.text));
      const group = /:|\bhidden\b|скрыт/i.test(line) ? "" : line;
      return { before: "", after: group, facts: [group] };
    }
    default:
      return { before: "", after: "", facts: [] };
  }
}

const isText = (value: unknown): value is string => typeof value === "string" && value !== "";

/** Search title and description of one library record, from the facts and the text its page shows. */
export function recordWords(record: SeoRecord, lang: Lang, facts: readonly SeoFact[] = []): PageWords {
  const copy = recordSeoCopy[lang];
  const { name } = record;
  const kind = recordKinds[isReputationActivity(record) ? "activity" : isKeystoneGuide(record) ? "keystone_guide" : record.type]?.[lang] ?? copy.record;
  const details = recordDetails(record, lang, facts);
  const shown = details.facts.filter(isText);
  const known = shown.filter((entry, index) => !shown.slice(0, index).some((earlier) => earlier.includes(entry)));
  const title = lang === "ru"
    ? [[details.after, details.before].filter(Boolean).join(", "), details.after, details.before, ""].map((detail) => `${name} — ${kind} WoW${detail ? `, ${detail}` : ""}`)
    : [[details.before, details.after], ["", details.after], [details.before, ""], ["", ""]].map(([before, after]) => `${name} — WoW ${before ? `${before} ` : ""}${kind}${after ? `, ${after}` : ""}`);

  const own = plainGameText(record.description || text(record.tooltip?.blocks?.find((entry) => entry.type === "description")?.text));
  // "Paladins are …" and "Leymor was born …" keep the name; "Hearthstone. Returns you …" repeats it.
  const body = own.toLowerCase().startsWith(name.toLowerCase()) && /^(?:\s*[.,:;–—-]|$)/.test(own.slice(name.length))
    ? own.slice(name.length).replace(/^[\s.,:;–—-]+/, "") : own;
  // The source of a mount, a toy or a pet ("Drop: Doomwalker. Zone: Tanaris") is what its page is searched for.
  const source = plainGameText(text(record.tooltip?.blocks?.find((entry) => entry.type === "collection_info")?.source_text));
  const game = "World of Warcraft";
  const about = lang === "ru"
    ? `${name} — ${kind} ${game}${known.length ? `: ${known.join(", ")}` : ""}.`
    : `${name} is ${copy.article(kind)} ${kind === "NPC" || kind.startsWith("PvP") ? kind : kind.toLowerCase()} in ${game}${known.length ? `: ${known.join(", ")}` : ""}.`;
  const sentence = (value: string) => (value && !/[.!?…]$/.test(value) ? `${value}.` : value);
  const parts = [about, sentence(source), body];
  let description = "";
  for (const part of parts) if (part && !description.endsWith("…") && !description.includes(part)) description = clipDescription(`${description} ${part}`.trim());
  const more = description.length < 110 && copy.more.find((line) => description.length + 1 + line.length <= 160);
  if (more) description += ` ${more}`;
  return { title: fitTitle(...title.map((value) => `${value} — WowArcana`), title[title.length - 1], `${name} — WoW`), description };
}

/**
 * Records the game keeps for itself — quest counters, invisible actors, script spells, unfinished places —
 * by the words of their English slug, the one thing both a record page and its sitemap entry know.
 * Their pages open by link but stay out of search results and of the sitemaps.
 */
const HELPER_SLUG = /\b(?:do not (?:use|disturb|translate)|kill credit|placeholder)\b|\b(?:hidden copy|temp name)$|^not used\b|\bnot used$|^\d+$/;
const HELPER_SLUGS: Record<string, RegExp> = {
  item: /^monster item(?: |$)/,
  creature: /(?<!\b(?:dust|hexed|noblegarden) )\bbunny\b|\binvisible stalker\b|\bcredit(?: [a-z0-9])?$|\b(?:template|generic|cosmetic|visual)\b|^tracker (?:dragon|skyriding) glyph$|\btrigger$/,
  spell: /\b(?:conversation|cosmetics?|visual|bunny|debug|area trigger|player detection)\b|\b(?:trigger|scene)$|^error\b|^(?:send event|cancel aura|tracking quest|ride vehicle|script effect.*)$/,
  quest: /\btemplate\b|\b(?:tbd|wip)$/,
  area: /^(?:temp|dev)\b|\bdev (?:map|land|area)\b|\bdev$|\btest(?:ground|ing\d*)?\b|\bsmoketest\b|\b(?:copy|devland)\b/,
  map: /\bcopy$/,
  faction: /^(?:monster|inciter trigger)\b|\b(?:generic|hidden)$/,
  currency: /\bscoreboard\b|\bhidden$|\bpersonal tracker\b|\btracker$|^cosmetic$/,
  achievement: /^hidden (?:\d|tracking|account|zandalar|shadowlands|war campaign)|\bhidden character achievement$|\bgranted in script\b|\bcopy$/,
  encounter: /\btemplate\b/,
};

export function helperRecordSlug(slug: string, type?: string) {
  const words = slug.toLowerCase().replaceAll("-", " ");
  return HELPER_SLUG.test(words) || Boolean(type && HELPER_SLUGS[type]?.test(words));
}
