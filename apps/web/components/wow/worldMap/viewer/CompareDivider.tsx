"use client";

import type { KeyboardEvent, PointerEvent as ReactPointerEvent, RefObject } from "react";
import { ChevronsLeftRight } from "lucide-react";
import type { Lang } from "@/lib/wow/worldMap/bundle";
import { clamp } from "@/components/wow/worldMap/engine/camera";
import { worldMapCopy } from "../worldMapCopy";
import styles from "../worldMapViewer.module.css";

/** A side of the comparison; `patch` tells two pictures of one name apart. */
type Side = { name: string; accent?: string; patch?: string };
const KEYS: Record<string, (at: number) => number> = {
  ArrowLeft: (at) => at - 0.04, ArrowRight: (at) => at + 0.04, PageDown: (at) => at - 0.2, PageUp: (at) => at + 0.2, Home: () => 0, End: () => 1,
};

/** The line between two eras of the map. `at`: where it stands (0..1 of the stage); `room`: the stretch the panels leave free, which its tags keep inside. */
export function CompareDivider({ lang, stage, at, room, left, right, onMove }: {
  lang: Lang; stage: RefObject<HTMLElement | null>; at: number; room: readonly [number, number]; left: Side; right: Side; onMove(at: number): void;
}) {
  const move = (to: number) => onMove(clamp(to, 0.04, 0.96));
  // It follows the pointer once per frame, however fast that moves.
  const drag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el: HTMLDivElement = event.currentTarget, rect = stage.current?.getBoundingClientRect();
    if (!rect) return;
    el.setPointerCapture(event.pointerId);
    const off = new AbortController(), { signal } = off;
    let x = 0, frame = 0;
    el.addEventListener("pointermove", (e) => {
      x = e.clientX;
      frame ||= requestAnimationFrame(() => { frame = 0; move((x - rect.left) / rect.width); });
    }, { signal });
    el.addEventListener("pointerup", () => off.abort(), { signal });
    el.addEventListener("pointercancel", () => off.abort(), { signal });
  };
  const key = (event: KeyboardEvent) => {
    const to = KEYS[event.key];
    if (!to) return;
    event.preventDefault();
    move(to(at));
  };
  const tag = (side: "left" | "right", { name, accent, patch }: Side) => (
    <span className={styles.compareTag} data-side={side} style={accent ? { ["--era-accent" as string]: accent } : undefined}>
      <span className={styles.compareSwatch} aria-hidden="true" />{name}{patch ? ` · ${patch}` : ""}
    </span>
  );
  const percent = Math.round(at * 100);
  return (
    <div className={styles.compare} style={{ transform: `translate3d(${(at * 100).toFixed(3)}%, 0, 0)` }} data-map-ui
      data-cramped={at - room[0] < 0.17 ? "left" : room[1] - at < 0.17 ? "right" : undefined}>
      {tag("left", left)}
      {tag("right", right)}
      <div className={styles.compareHandle} role="slider" tabIndex={0} aria-label={worldMapCopy[lang].divider} aria-orientation="horizontal"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-valuetext={`${left.name} ${percent}% · ${right.name}`}
        onPointerDown={drag} onKeyDown={key}>
        <ChevronsLeftRight aria-hidden="true" />
      </div>
    </div>
  );
}
