import "server-only";

import { guideCounters, guideRole, guideSpecs } from "./voidspireGuideCounters";
import type { CounterKind, GuideRole, RaidLocale } from "./raidGuideTypes";

export type RaidPlayerTool = { id: number; name: string; icon: string; talent?: boolean; note?: string };
export type RaidPlayerSpec = { id: number; classId: number; className: string; name: string; role: GuideRole; tools: Record<CounterKind, number[]> };
export type RaidPlayers = { specs: RaidPlayerSpec[]; tools: RaidPlayerTool[] };

const kinds: CounterKind[] = ["interrupt", "stun", "magic", "defend", "aoe"];

/** What every specialization has against a mechanic, in one language: the browser never loads the full catalogue. */
export function raidPlayers(locale: RaidLocale): RaidPlayers {
  const tools: RaidPlayerTool[] = [];
  const index = new Map<string, number>();
  const toolIndex = ({ spell, talent, note }: ReturnType<typeof guideCounters>[number]) => {
    const key = `${spell.id}:${talent}:${note?.en ?? ""}`;
    if (!index.has(key)) {
      index.set(key, tools.length);
      tools.push({ id: spell.id, name: spell.name[locale], icon: spell.iconUrl, ...(talent ? { talent } : {}), ...(note ? { note: note[locale] } : {}) });
    }
    return index.get(key)!;
  };
  const specs = guideSpecs.map((spec) => ({
    id: spec.id, classId: spec.classId, className: spec.className[locale], name: spec.name[locale], role: guideRole(spec.id)!,
    tools: Object.fromEntries(kinds.map((kind) => [kind, guideCounters(kind, spec.id).map(toolIndex)])) as Record<CounterKind, number[]>,
  // By class name here, not in the browser: its first locale-aware comparison costs a phone a long task.
  })).sort((a, b) => a.className.localeCompare(b.className, locale));
  return { specs, tools };
}
