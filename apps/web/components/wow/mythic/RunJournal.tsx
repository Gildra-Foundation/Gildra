"use client";
import { AtlasDisclosure } from "@/components/atlas";
import type { Lang } from "@/lib/i18n-paths";
import { bestTime, duration, historyOf } from "../shared/dungeons/dungeonHistory";
import { useRun } from "../shared/dungeons/useDungeonSave";
import { dungeonPageCopy } from "./dungeonPageCopy";

/** The reader's finished runs of this dungeon, newest first; nothing until there is one. */
export function RunJournal({ id, locale }: { id: string; locale: Lang }) {
  const [run] = useRun(id);
  const times = historyOf(run), copy = dungeonPageCopy[locale];
  if (!times.length) return null;
  return (
    <AtlasDisclosure summary={`${copy.history} · ${copy.best} ${duration(bestTime(times))}`}>
      <ol>{[...times].reverse().map((pair) => <li key={pair[0]}>{new Date(pair[1]).toLocaleString(locale)} · <b>{duration(pair)}</b></li>)}</ol>
    </AtlasDisclosure>
  );
}
