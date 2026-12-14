import type { Lang } from "@/lib/i18n-paths";
import s from "./raid.module.css";
import { changesTitle, notes } from "./raidChangesCopy";

export function RaidChanges({ subject, lang }: { subject: string; lang: Lang }) {
  const note = notes[subject]?.[lang];
  if (!note) return null;
  return <details className={s.events} data-raid-changes={subject}>
    <summary>{changesTitle[lang]}</summary>
    <p>{note}</p>
    <a target="_blank" rel="noreferrer" href="https://us.forums.blizzard.com/en/wow/t/wow-forever-raid-adjustments-%E2%80%93-december-10/2446356/1">Blizzard ↗</a>
  </details>;
}
