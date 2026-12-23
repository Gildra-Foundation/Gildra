import { AtlasDisclosure } from "@gildra/atlas-ui/AtlasDisclosure";
import type { Lang } from "@/lib/i18n-paths";
import { changesTitle, firstDate, latestChanges, notes } from "./raidChangesCopy";
import s from "./raid.module.css";

export const hasRaidChanges = (subject: string, lang: Lang) => Boolean(notes[subject]?.[lang] || latestChanges[subject]);

/** What the hotfixes changed about a boss or a raid, newest first. */
export function RaidChangeNotes({ subject, lang }: { subject: string; lang: Lang }) {
  const note = notes[subject]?.[lang];
  const latest = latestChanges[subject];
  return <>
    {latest && <p><strong>{latest.date[lang]}.</strong> {latest.note[lang]}</p>}
    {note && <p><strong>{firstDate[lang]}.</strong> {note}</p>}
  </>;
}

/** The same, folded, under the enemies of the raid. */
export function RaidChanges({ subject, lang }: { subject: string; lang: Lang }) {
  if (!hasRaidChanges(subject, lang)) return null;
  return <AtlasDisclosure className={s.fold} summary={changesTitle[lang]}>
    <RaidChangeNotes subject={subject} lang={lang} />
  </AtlasDisclosure>;
}
