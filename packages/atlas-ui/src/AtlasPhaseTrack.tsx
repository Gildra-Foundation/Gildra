import type { CSSProperties, ReactNode } from "react";
import clsx from "clsx";
import { AtlasHidden } from "./AtlasHidden";
import { formatClock } from "./format";
import styles from "./AtlasPhaseTrack.module.css";

export type AtlasTrackMark = {
  /** Seconds from the start. */
  at: number;
  /** What happens, for the title and screen readers. */
  label: string;
  /** How long it lasts, in seconds: drawn as a bar. */
  length?: number;
};
export type AtlasTrackLane = { id: string; label: ReactNode; icon?: ReactNode; color?: string; marks: readonly AtlasTrackMark[] };

/** A fight by the second: phases on top, one line for every ability. On a phone it scrolls sideways and the names stay. */
export function AtlasPhaseTrack({ label, duration, phases, lanes, step = 30, className }: {
  label: string;
  /** Length of the fight in seconds. */
  duration: number;
  /** Where every phase begins, in seconds. */
  phases: ReadonlyArray<{ at: number; label: string }>;
  /** One line for every ability. */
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
              <li key={mark.at} style={{ left: place(mark.at), width: mark.length ? place(Math.min(mark.length, duration - mark.at)) : undefined }} data-long={mark.length ? "" : undefined} title={`${formatClock(mark.at)} ${mark.label}`}>
                <AtlasHidden>{formatClock(mark.at)} {mark.label}</AtlasHidden>
              </li>
            ))}
          </ol>
        </div>
      ))}
      <div className={styles.ruler} aria-hidden="true"><span /><div>{ruler.map((second) => <i key={second} style={{ left: place(second) }}>{formatClock(second)}</i>)}</div></div>
    </div>
  );
}
