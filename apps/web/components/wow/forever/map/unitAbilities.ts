import type { Lang } from "@/lib/i18n-paths";
import type { PartyRole } from "../../shared/dungeons/useDungeonSave";
import type { Stop } from "./pullModel";
import spellIcons from "../spellIcons.json";

const icons: Record<number, string> = spellIcons;

export function unitAbilities<T extends { id: number; name: Record<Lang, string> }>(
  unit: Stop["units"][number], spells: T[], lang: Lang, role: PartyRole,
) {
  type Row = { title: string; icon: string; advice: string[]; spells: T[]; match: boolean };
  const rows = new Map<string, Row>();
  const key = (name: string) => name.trim().toLowerCase().replaceAll("’", "'");
  const byName = new Map<string, Row>();
  for (const skill of unit.skills) {
    const id = key(skill.label);
    const row: Row = rows.get(id) ?? { title: skill.label, icon: skill.icons[0], advice: [], spells: [], match: false };
    if (!row.advice.includes(skill.advice)) row.advice.push(skill.advice);
    row.match ||= skill.roles.includes(role);
    rows.set(id, row);
    for (const name of skill.ability.split(" · ")) byName.set(key(name), row);
  }
  for (const spell of spells) {
    const title = spell.name[lang];
    const id = key(title);
    const row = byName.get(key(spell.name.en)) ?? rows.get(id);
    if (row) {
      row.spells.push(spell);
    } else {
      rows.set(id, { title, icon: "/images/wow/forever/" + icons[spell.id], spells: [spell], advice: [], match: false });
    }
  }
  return [...rows.values()].sort((a,b) => Number(b.match) - Number(a.match));
}
