import type { Lang } from "@/lib/i18n";
import { gameTextCopy } from "./gameTextCopy";

/** Quest text addresses the player by name, class and race: the page reads them as the game's own words for a hero. */
export function formatQuestText(text: string, lang: Lang) {
  return text
    .replaceAll(/\{name\}/gi, gameTextCopy[lang].adventurer)
    .replaceAll(/\{(?:class|race)\}/gi, gameTextCopy[lang].hero);
}

// The catalog writes a value it could not resolve for the build as a phrase
// ("Deals a game-defined value Fire damage", "Наносит значение, определяемое игрой ед. урона").
// A player reads such a value as X, the way the game's own unfinished tooltips do.
const UNKNOWN_VALUE = /\ba game-defined value\b|значени(?:е|я|ем|ю), определяем(?:ое|ого|ым|ому) игрой/gi;

/** Description or effect text as a player reads it: unresolved values as X, quest addresses as words. */
export function playerText(text: string, lang: Lang) {
  if (!text) return text;
  if (/\$@spellname\d+/i.test(text)) return "";
  // An aura reference can arrive next to a separate, readable effect block.
  const readable = text.replace(/\$@spellaura\d+/gi, "");
  return formatQuestText(readable.replaceAll(UNKNOWN_VALUE, "X"), lang)
    // A jumping effect can have no target cap in this build. Its slowing aura
    // stores a signed modifier, but the verb already expresses a decrease.
    .replace(/\bAffects X targets(?=[.!?]|$)|Поражает X целей(?=[.!?]|$)/gi, gameTextCopy[lang].unknownTargetCount)
    .replace(/(\b(?:slow(?:s|ing)?|reduc(?:es|ing)) (?:its |the target's )?attack speed by |снижа(?:я|ет) скорость (?:(?:его|е[её]|цели) )?атаки на )[-−](?=\d+(?:[.,]\d+)?%)/gi, "$1")
    // A level cap needs a number. The same unresolved counter may arrive in either language.
    .replace(/\s*Cannot be used by players higher than level (?:the maximum level|\$ctrmax\d+)\./gi, "")
    .replace(/\s*Игроки выше (?:the maximum level|максимальный уровень|\$ctrmax\d+)-го уровня не могут применить этот предмет\./gi, "")
    // A substituted period can already include the unit printed by the effect template.
    .replace(/(\d)\s+(sec|сек)\.?\s+\2(?=[.\s,;!]|$)/gi, "$1 $2")
    .replace(/(\d)\s+sec\.?\s+seconds?\b/gi, "$1 sec")
    .replace(/Получение урон от истечения кровью раз в (?=\d)/g, "Урон от кровотечения раз в ")
    // Collapse a whole unresolved combo table only when every duration agrees.
    .replace(/:\s+1 point\s*:\s*X damage over (\d+) sec\.(?:\s+[2-5] points:\s*X damage over \1 sec\.){4}\s*$/i, ". Damage is dealt over $1 sec.")
    .replace(/:\s+1 при[её]м\s*:\s*X ед\. урона за (\d+) сек\.(?:\s+[2-5] при[её]м(?:а|ов):\s*X ед\. урона за \1 сек\.){4}\s*$/i, ". Урон наносится в течение $1 с.")
    .replace(/\bHealing X health(?= every \d)/gi, "Restores health")
    .replace(/Восполняет X ед\. здоровья(?= раз в \d)/gi, "Восстанавливает здоровье")
    // "X%" / "X сек." read as they are; "на X." at the end of a sentence too. Doubled spaces from the source go.
    .replaceAll(/[ \t]{2,}/g, " ");
}
