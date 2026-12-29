import { foreverRecordPath, type ForeverLocale, type ForeverRecord } from "./contract";

// Legacy spellings survive in quest objectives even when the NPC record changed.
export const npcAliases: Partial<Record<number, string>> = { 12696: "Сенани Громосерд" };

export function questRecipientMention(quest: ForeverRecord, npc: ForeverRecord, lang: ForeverLocale) {
  const text = quest.description?.[lang];
  const name = npc.name[lang];
  if (!text || !name || quest.type !== "quest" || npc.type !== "npc") return;
  if (!quest.relations.some(edge => edge.kind === "endsAt" && edge.type === "npc" && edge.id === npc.id)) return;
  const mention = [name, lang === "ru" && npcAliases[npc.id]].find(word => word && text.includes(word));
  if (!mention) return;
  const start = text.indexOf(mention);
  return { before: text.slice(0, start), name, href: foreverRecordPath("npc", npc.id, lang), after: text.slice(start + mention.length) };
}
