"use client";
import type { Lang } from "@/lib/i18n-paths";
import { useRun } from "../../shared/dungeons/useDungeonSave";
import type { RaidId } from "./raidInfo";
import { accessCopy } from "./accessCopy";
import s from "./raid.module.css";

export function RaidAccess({ slug, lang }: { slug: RaidId; lang: Lang }) {
  const [record, save] = useRun("raid-preparation-" + slug);
  const c = accessCopy[lang];
  const {gate, steps} = c[slug];
  const done = new Set(record.done.filter(i => i >= 0 && i < steps.length));
  return <details className={s.events}>
    <summary>{c.local} · {done.size}/{steps.length}</summary>
    <p>{gate}</p>
    {steps.map((step, i) => <label key={step}>
      <input type="checkbox" checked={done.has(i)} onChange={event => {
        const next = new Set(done);
        if (event.target.checked) next.add(i);
        else next.delete(i);
        save({done: [...next]});
      }} />{step}
    </label>)}
  </details>;
}
