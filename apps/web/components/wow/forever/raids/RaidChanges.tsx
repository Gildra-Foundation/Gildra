import type { Lang } from "@/lib/i18n-paths";
import s from "./raid.module.css";
import { changesTitle, foreverHotfixes, latestChanges, notes } from "./raidChangesCopy";

export function RaidChanges({ subject, lang }: { subject: string; lang: Lang }) {
  const note = notes[subject]?.[lang];
  const latest = latestChanges[subject];
  if (!note && !latest) return null;
  return <details className={s.events} data-raid-changes={subject}>
    <summary>{latest ? latest.date[lang] : changesTitle[lang]}</summary>
    {latest && <>
      <p>{latest.note[lang]}</p>
      <a target="_blank" rel="noreferrer" href={foreverHotfixes}>Blizzard ↗</a>

    </>}
    {note && <>
    {latest && <p><strong>{changesTitle[lang]}</strong></p>}
    <p>{note}</p>
    <a target="_blank" rel="noreferrer" href="https://us.forums.blizzard.com/en/wow/t/wow-forever-raid-adjustments-%E2%80%93-december-10/2446356/1">Blizzard ↗</a>
    </>}
  </details>;
}
