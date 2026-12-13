"use client";
import { record, historyOf, duration, bestTime } from "./dungeonHistory";
import { useEffect, useRef, useState } from "react";
import { Check, Maximize2, Minimize2, RotateCcw, Route, Timer } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { lessMotion } from "@gildra/atlas-ui/motionPreference";
import { navigateDungeon } from "./map/navigation";
import { useCollected, useRun } from "./useDungeonSave";
import styles from "./run.module.css";

export function StartRun({ slug, ru, floors }: { floors: number[]; slug: string; ru: boolean }) {
  const [run, save] = useRun(slug);
  return <AtlasButton variant="primary" icon={<Route />} onClick={() => {
    if (run.finished) {
      (document.getElementById("run-summary") as HTMLDialogElement | null)?.showModal();
      return;
    }
    if (!run.started) save({ ...run, started: Date.now() });
    const index = floors.findIndex((_, i) => !run.done.includes(i));
    if (index >= 0) navigateDungeon(`#pull-${index + 1}`, floors[index]);
    const map = document.getElementById("map");
    if (map) {
      map.tabIndex = -1;
      map.focus({ preventScroll: true });
      map.scrollIntoView({ behavior: lessMotion() ? "instant" : "smooth" });
    }
  }}>{run.finished ? (ru ? "Итоги прохождения" : "Run summary") : run.started ? (ru ? "Продолжить" : "Resume run") : (ru ? "Начать прохождение" : "Start run")}</AtlasButton>;
}

function Elapsed({ start, end }: { start: number; end?: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (end) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [end]);
  const s = Math.max(0, Math.floor(((end ?? now) - start) / 1000));
  return <span><Timer size={15} /> {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}</span>;
}

type Props = { visible: number[]; title: string; bosses: number; loot: { id: number; name: string }[]; slug: string; ru: boolean; total: number; index: number; next: (i: number) => void; expanded: boolean; expand: () => void };
export function RunControls({ visible, title, bosses, loot, slug, ru, total, index, next, expanded, expand }: Props) {
  const [run, save] = useRun(slug);
  const history = historyOf(run);
  const summary = useRef<HTMLDialogElement>(null);
  const [collected] = useCollected(slug);
  const earned = loot.filter(item => collected.includes(item.id));
  const done = run.done.filter(i => i >= 0 && i < total);
  const marked = done.includes(index);
  function toggle() {
    const updated = marked ? done.filter(i => i !== index) : [...done, index];
    const now = Date.now();
    save(record(run, updated, total, now));
    if (updated.length === total) summary.current?.showModal();
    if (!marked && updated.length < total) {
      const remaining = visible.filter(i => !updated.includes(i));
      if (remaining.length) next(remaining.find(i => i > index) ?? remaining[0]);
    }
  }
  const screen = expanded ? (ru ? "Свернуть" : "Exit full screen") : (ru ? "На весь экран" : "Full screen");
  return <div className={styles.bar}>
    <dialog id="run-summary" ref={summary} className={styles.modal} aria-labelledby="run-title">
      <div className={styles.result}>
        <span aria-hidden />
        <small>{ru ? "Подземелье пройдено" : "Dungeon complete"}</small>
        <h2 id="run-title">{title}</h2>
        {!!history.length && <small>{ru ? "Личный рекорд" : "Personal best"} · {duration(bestTime(history))}</small>}
        <strong>{ru ? "Пулы" : "Pulls"} · {total}　{ru ? "Бои с боссами" : "Boss encounters"} · {bosses}</strong>
        {run.started && run.finished && <Elapsed start={run.started} end={run.finished} />}
        <p>{ru ? "В коллекции подземелья" : "In your dungeon collection"} · {earned.length} / {loot.length}</p>
        {!!earned.length && <ul>{earned.map(item => <li key={item.id}>{item.name}</li>)}</ul>}
        <AtlasButton onClick={() => summary.current?.close()}>{ru ? "Закрыть" : "Close"}</AtlasButton>
      </div>
    </dialog>
    <div className={styles.track}>
      <strong aria-live="polite">{done.length === total ? (ru ? "Пройдено" : "Complete") : (ru ? "Пулы" : "Pulls")} {done.length} / {total}</strong>
      {run.started && <Elapsed start={run.started} end={run.finished} />}
      <progress aria-label={ru ? "Прогресс" : "Progress"} max={total} value={done.length} />
    </div>
    <AtlasButton size="sm" disabled={index < 0} icon={<Check />} aria-pressed={marked} onClick={toggle}>
      {marked ? (ru ? "Снять отметку" : "Undo clear") : (ru ? "Пул пройден" : "Clear pull")}
    </AtlasButton>
    {run.started && <AtlasButton size="sm" variant="ghost" aria-label={ru ? "Сбросить" : "Reset run"} title={ru ? "Сбросить" : "Reset run"} onClick={() => {
      if (window.confirm(ru ? "Сбросить таймер и все отметки этого подземелья?" : "Reset this dungeon’s timer and cleared pulls?")) { save({ done: [], history: historyOf(run) }); next(visible[0]); }
    }}><RotateCcw size={16} /></AtlasButton>}
    <AtlasButton size="sm" aria-label={screen} title={screen} onClick={expand}>{expanded ? <Minimize2 /> : <Maximize2 />}</AtlasButton>
  </div>;
}

export function RunProgress({ slug, ru, total }: { slug: string; ru: boolean; total: number }) {
  const [run] = useRun(slug);
  if (!run.started) return null;
  return <div className={styles.bar}>
    <strong>{run.finished ? (ru ? "Подземелье пройдено" : "Dungeon complete") : (ru ? "Пройдено пулов" : "Pulls cleared")} · {run.done.length} / {total}</strong>
    <Elapsed start={run.started} end={run.finished} />
    <small>{ru ? "Сохранено в этом браузере" : "Saved in this browser"}</small>
  </div>;
}
