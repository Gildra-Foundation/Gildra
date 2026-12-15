import { SpellCategory } from "./SpellCategory";
import type { Lang } from "@/lib/i18n-paths";
import { AbilityIcon } from "./DungeonIcon";
import { dungeonCastCopy } from "./dungeonCastCopy";
import casts from "./dungeonCasts.json";
import styles from "./intel.module.css";

function timestamp(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

export function DungeonCasts({ boss, lang }: { boss: string; lang: Lang }) {
  const block = casts[boss as keyof typeof casts];
  if (!block) return null;
  const c = dungeonCastCopy[lang];
  return <details className={styles.facts} data-encounter-casts="">
    <summary>{c.title} · {block.events.length}</summary>
    <div>
      <a href={block.source} target="_blank" rel="noreferrer">ForeverDB · {c.sample} {block.fights} ↗</a>
      <small className={styles.note}>{c.note}</small>
      <ol className={styles.log}>
        {block.events.map(event => <li key={event.id + "-" + event.at}>
          <time dateTime={"PT" + event.at + "S"}>{timestamp(event.at)}</time>
          <AbilityIcon src={"/images/wow/forever/abilities/" + event.icon} />
          <span>{event[lang]}
            <SpellCategory id={event.id} lang={lang} />
            {event.interval != null && <small className={styles.note}>{c.repeat} ≈ {event.interval} {c.seconds}</small>}
          </span>
        </li>)}
      </ol>
    </div>
  </details>;
}
