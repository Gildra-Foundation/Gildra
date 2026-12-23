import type { CSSProperties, ReactNode } from "react";
import clsx from "clsx";
import { AtlasHidden } from "./AtlasHidden";
import styles from "./AtlasPhaseTrack.module.css";

export type AtlasTrackMark = { at: number; label: string; length?: number };
export type AtlasTrackLane = { id: string; label: ReactNode; icon?: ReactNode; color?: string; marks: readonly AtlasTrackMark[] };

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`;

/** A fight by the second: phases on top, one line for every ability. On a phone it scrolls, the names stay. */
export function AtlasPhaseTrack({ label, duration, phases, lanes, step = 30, className }: {
  label: string;
  /** Length of the fight in seconds. */
  duration: number;
  /** Where every phase begins, in seconds. */
  phases: ReadonlyArray<{ at: number; label: string }>;
  /** One line for every ability; a mark with `length` is drawn as a bar. */
  lanes: readonly AtlasTrackLane[];
  /** Seconds between the lines of the ruler. */
  step?: number;
  className?: string;
}) {
  const place = (seconds: number) => `${((Math.min(seconds, duration) / duration) * 100).toFixed(2)}%`;
  const ruler = Array.from({ length: Math.floor(duration / step) + 1 }, (_, index) => index * step);
  return (
    <div className={clsx(styles.track, className)} role="group" aria-label={label} tabIndex={0} style={{ "--track-width": `${Math.max(480, duration * 2.4)}px` } as CSSProperties}>
      <div className={styles.phases}>
        <span />
        <ol>{phases.map((phase, index) => <li key={phase.at} style={{ left: place(phase.at), width: place((phases[index + 1]?.at ?? duration) - phase.at) }}>{phase.label}</li>)}</ol>
      </div>
      {lanes.map((lane) => (
        <div key={lane.id} className={styles.lane} style={{ "--lane-color": lane.color } as CSSProperties}>
          <span className={styles.name}>{lane.icon}{lane.label}</span>
          <ol>
            {lane.marks.map((mark) => (
              <li key={mark.at} style={{ left: place(mark.at), width: mark.length ? place(mark.length) : undefined }} data-long={mark.length ? "" : undefined} title={`${clock(mark.at)} ${mark.label}`}>
                <AtlasHidden>{clock(mark.at)} {mark.label}</AtlasHidden>
              </li>
            ))}
          </ol>
        </div>
      ))}
      <div className={styles.ruler} aria-hidden="true"><span /><div>{ruler.map((second) => <i key={second} style={{ left: place(second) }}>{clock(second)}</i>)}</div></div>
    </div>
  );
}
