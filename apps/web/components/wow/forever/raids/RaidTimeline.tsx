import type { Lang } from "@/lib/i18n-paths";
import timeline from "./timeline.json";
import { timelineCopy } from "./timelineCopy";
import s from "./raid.module.css";

export function RaidTimeline({ boss, lang }: { boss: string; lang: Lang }) {
  const block = timeline[boss as keyof typeof timeline];
  if (!block) return null;
  const c = timelineCopy[lang];
  return <details className={s.events}>
    <summary>{c.title} · {block.events.length}</summary>
    <p>{c[block.base as keyof typeof c]}. {c.caution}</p>
    <ol>{block.events.map(event => <li key={event.at + event.name.en}>
      <strong>{event.at}</strong>
      <span>{event.name[lang]}{lang === "ru" && <small lang="en">{event.name.en}</small>}
        <span>{event.action[lang]}</span>
      </span>
    </li>)}</ol>
    <a target="_blank" rel="noreferrer" href={block.href + "#timeline"}>{c.source} · PullPlan ↗</a>
  </details>;
}
