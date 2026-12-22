import { Timer } from "lucide-react";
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
  return <details className={styles.casts} data-encounter-casts="">
    <summary><Timer size={16} aria-hidden="true" />{c.title}</summary>
    <ol className={styles.log}>
      {block.events.map(event => <li key={event.id + "-" + event.at}>
        <time dateTime={"PT" + event.at + "S"}>{timestamp(event.at)}</time>
        <AbilityIcon src={"/images/wow/forever/" + (event.icon.startsWith("icons/") ? event.icon : "abilities/" + event.icon)} />
        <span>{event[lang]}
          {boss === "Blackmaw Behemoth" && (event.id === 1244981 || event.id === 1244951) && <small>{c.clawbert}</small>}
          <SpellCategory id={event.id} lang={lang} />
          {event.interval != null && <small>{c.repeat} ≈ {event.interval.toLocaleString(lang)} {c.seconds}</small>}
        </span>
      </li>)}
    </ol>
  </details>;
}
