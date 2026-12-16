"use client";
import { dungeonText } from "../shared/dungeons/dungeonCopy";
import { ZoneTiles } from "../shared/dungeons/ZoneTiles";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AtlasSegmented } from "@gildra/atlas-ui/AtlasSegmented";
import { p, type Lang } from "@/lib/i18n-paths";
import { positionPins } from "../shared/dungeons/foreverMap/positionPins";
import type { DungeonCardFacts } from "./instanceFacts";
import { EntranceMap } from "./EntranceMap";
import positions from "./dungeonWorld.json";
import css from "./catalog.module.css";

const coords = (slug: string) => positions[slug as keyof typeof positions];

export function DungeonWorld({ rows, lang, open }: { open: boolean; rows: DungeonCardFacts[]; lang: Lang }) {
  const ru = lang === "ru";
  const [mounted, mount] = useState(false);
  useEffect(() => { if (open) mount(true); }, [open]);
  const [slug, select] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const [size, measure] = useState({ width: 0, height: 0 });
  useEffect(() => {
    if (!open || !ref.current) return;
    const observer = new ResizeObserver(([e]) => measure({ width: e.contentRect.width, height: e.contentRect.height }));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [open, mounted, rows.length]);
  if (!mounted || !rows.length) return null;
  const active = rows.find(d => d.slug === slug) ?? rows[0];
  const continent = coords(active.slug)[0];
  const base = `/maps/tiles/era/classic/${ru ? "ru/" : ""}${continent}/2`;
  const visible = rows.filter(d => coords(d.slug)[0] === continent);
  // Crop the ocean at both sides while keeping the continent's original aspect ratio.
  const points = visible.map(d => {
    const [, x, y] = coords(d.slug);
    return { x: x * 2 - 50, y };
  });
  const pins = positionPins(points, size.width, size.height, 17, 0);
  return <div className={css.world}>
      <div>
        <AtlasSegmented aria-label={dungeonText(ru).continent} size="sm" value={String(continent)}
          onValueChange={id => select(rows.find(d => coords(d.slug)[0] === Number(id))!.slug)}
          options={[12,13].filter(id => rows.some(d => coords(d.slug)[0] === id)).map(id => ({
            value: String(id), label: id === 12 ? (dungeonText(ru).kalimdor) : (dungeonText(ru).easternKingdoms),
          }))} />
        <div className={css.continent} ref={ref}>
          <div className={css.tiles}>{<ZoneTiles key={base} base={base} ru={ru} />}</div>
          <svg aria-hidden>{points.map((point,i) => <line key={i} x1={point.x + "%"} y1={point.y + "%"} x2={pins[i].x} y2={pins[i].y} />)}</svg>
          {visible.map((d,i) => <button key={d.slug} type="button" title={d.name} aria-label={d.name} aria-pressed={d === active}
            style={{ left: pins[i].x, top: pins[i].y }} onClick={() => select(d.slug)}>{i+1}</button>)}
        </div>
      </div>
      <div className={css.key}>
        <Link prefetch={false} href={p(lang, "/wow/forever/dungeons/" + active.slug)}>{active.name} →</Link>
        <small>{active.location} · {active.min}–{active.max}</small>
        {active.slug === "kroldok-stronghold" && <small>{dungeonText(ru).rivergladesNote}</small>}
        <EntranceMap key={active.slug} slug={active.slug} lang={lang} />
        <nav aria-label={dungeonText(ru).entrances}>
          {visible.map((d,i) => <button key={d.slug} type="button" aria-pressed={d === active} onClick={() => select(d.slug)}>{i+1}. {d.name}</button>)}
        </nav>
      </div>
    </div>;
}
