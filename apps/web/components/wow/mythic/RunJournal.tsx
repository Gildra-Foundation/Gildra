"use client";
import { useRun } from "../shared/dungeons/useDungeonSave";
import { historyOf, duration, bestTime } from "../shared/dungeons/dungeonHistory";
import { translate, type Language } from "./guideCopy";
import s from "./guide.module.css";
export function RunJournal({ id, locale }: { id: string; locale: Language }) {
  const [run] = useRun(id);
  const times = historyOf(run),
    t = translate(locale);
  if (!times.length) return null;
  return (
    <details>
      <summary>
        {t("History", "История")} · {times.length} · {t("Best", "Рекорд")} {duration(bestTime(times))}
      </summary>
      <div className={s.grid}>
        {times
          .slice()
          .reverse()
          .map((pair) => (
            <span key={pair[0]}>
              {new Date(pair[1]).toLocaleString(locale)} · <b>{duration(pair)}</b>
            </span>
          ))}
      </div>
    </details>
  );
}
