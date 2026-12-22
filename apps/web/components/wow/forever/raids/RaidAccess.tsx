"use client";
import type { Lang } from "@/lib/i18n-paths";
import { useRun } from "../../shared/dungeons/useDungeonSave";
import { accessCopy } from "./accessCopy";
import type { RaidId } from "./raidInfo";
import s from "./raid.module.css";

/** The steps before the first pull; ticks stay on this device. */
export function RaidAccess({ slug, lang }: { slug: RaidId; lang: Lang }) {
  const [record, save] = useRun("raid-preparation-" + slug);
  const done = new Set(record.done);
  return <ul className={s.checklist}>{accessCopy[lang][slug].steps.map((step, i) => <li key={step}><label>
    <input type="checkbox" checked={done.has(i)} onChange={event => {
      const next = new Set(done);
      if (event.target.checked) next.add(i);
      else next.delete(i);
      save({ done: [...next] });
    }} />{step}
  </label></li>)}</ul>;
}
