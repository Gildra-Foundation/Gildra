import { useEffect, useRef } from "react";
import { useDungeonLocation } from "../../shared/dungeons/useDungeonLocation";
import type { Lang } from "@/lib/i18n-paths";
import timeline from "./timeline.json";
import { timelineCopy } from "./timelineCopy";
import s from "./raid.module.css";

export function RaidTimeline({ boss, lang }: { boss: string; lang: Lang }) {
  const block = timeline[boss as keyof typeof timeline];
  const ref = useRef<HTMLDetailsElement>(null);
  const target = useDungeonLocation().split("#")[1];
  useEffect(() => {
    if (!ref.current || !/^ability-[1-9]\d*$/.test(target)) return;
    const event = ref.current.querySelector("#" + target);
    if (!event) return;
    ref.current.open = true;
    event.scrollIntoView({ block: "center" });
  }, [target, boss]);
  if (!block) return null;
  const c = timelineCopy[lang];
  return <details ref={ref} className={s.events}>
    <summary>{c.title} · {block.events.length}</summary>
    <p>{c[block.base as keyof typeof c]}. {c.caution}</p>
    <ol>{block.events.map((event, i) => <li id={`ability-${i + 1}`} aria-current={target === `ability-${i + 1}` ? "location" : undefined} key={i}>
      <strong>{event.at}</strong>
      <span>{event.name[lang]}{lang === "ru" && <small lang="en">{event.name.en}</small>}
        <span>{event.action[lang]}</span>
      </span>
    </li>)}</ol>
    <a target="_blank" rel="noreferrer" href={block.href + "#timeline"}>{c.source} · PullPlan ↗</a>
  </details>;
}
