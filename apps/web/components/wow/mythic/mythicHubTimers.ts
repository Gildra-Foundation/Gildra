import { upgradeMarks } from "@/lib/games/wow/mythicPlusRunTypes";

/** A key time limit is a fixed duration, never a running countdown. */
export function formatHubTimer(seconds: number): string {
  if (!Number.isSafeInteger(seconds) || seconds < 0) return "—";
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

/** The latest finish for each upgrade of the key: +1 is the timer itself. */
export function keyCutoffs(timerSeconds: number): { chests: number; seconds: number }[] {
  return [{ chests: 1, seconds: timerSeconds }, ...upgradeMarks.map(({ chests, share }) => ({ chests, seconds: Math.floor(timerSeconds * share + 1e-6) }))];
}
