import type { Lang } from "@/lib/i18n-paths";
import type { PartyRole } from "../../shared/dungeons/dungeonSaves";
import type { Stop } from "../guide.types";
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
    const titles = skill.label.split(" · ");
    const names = skill.ability.split(" · ");
    names.forEach((name, i) => {
      const title = titles[i] ?? name;
      const id = key(title);
      const row: Row = rows.get(id) ?? { title, icon: skill.icons[i], advice: [], spells: [], match: false };
      // A shared instruction belongs to the group, not every spell in it.
      if (i === names.length - 1 && !row.advice.includes(skill.advice)) row.advice.push(skill.advice);
      row.match ||= skill.roles.includes(role);
      rows.set(id, row);
      byName.set(key(name), row);
    });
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
