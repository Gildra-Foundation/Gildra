import type { Lang } from "@/lib/i18n-paths";
import { changesTitle, firstDate, latestChanges, notes } from "./raidChangesCopy";
import s from "./raid.module.css";

/** What the hotfixes changed about a boss or a raid, newest first. */
export function RaidChanges({ subject, lang }: { subject: string; lang: Lang }) {
  const note = notes[subject]?.[lang];
  const latest = latestChanges[subject];
  if (!note && !latest) return null;
  return <details className={s.fold} data-raid-changes={subject}>
    <summary>{changesTitle[lang]}</summary>
    {latest && <p><strong>{latest.date[lang]}.</strong> {latest.note[lang]}</p>}
    {note && <p><strong>{firstDate[lang]}.</strong> {note}</p>}
  </details>;
}
