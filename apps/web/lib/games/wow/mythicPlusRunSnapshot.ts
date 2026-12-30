import type { RunDetail, RunSnapshot } from "./mythicPlusRunTypes";

// Keep only the public result, independently of Next's short-lived shared LRU.
// The language routes have separate server bundles in the same process.
const host = globalThis as typeof globalThis & { wowRunSnapshots?: Map<string, RunSnapshot> };
const saved = host.wowRunSnapshots ??= new Map<string, RunSnapshot>();
const lifetime = 7 * 24 * 60 * 60_000;

export function rememberResult(season: string, id: number, run: RunDetail | null, savedAt: number) {
  const key = `${season}:${id}`;
  if (!run) return saved.delete(key);
  if (run.season !== season || run.id !== id) throw new Error("Unexpected run identity");
  if ((saved.get(key)?.savedAt ?? 0) >= savedAt) return;
  saved.delete(key);
  const { dungeon, level, clearMs, timerMs } = run;
  saved.set(key, { id, dungeon, level, clearMs, timerMs, region: run.players[0]?.region ?? "", savedAt });
  if (saved.size > 4096) saved.delete(saved.keys().next().value!);
}

export function savedResult(season: string, id: number, now = Date.now()) {
  const key = `${season}:${id}`, result = saved.get(key);
  if (!result || now - result.savedAt <= lifetime) return result;
  saved.delete(key);
}
