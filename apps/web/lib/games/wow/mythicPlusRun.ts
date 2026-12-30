import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { internalApiFetch } from "@/lib/api/internal";
import { rememberResult, savedResult } from "./mythicPlusRunSnapshot";
import type { RunsResponse } from "./mythicPlusRunsTypes";
import { toRunDetail, type RunLoad } from "./mythicPlusRunTypes";

/**
 * One Mythic+ run for /wow/mythic-plus/routes/<id>, read from Raider.IO's public
 * run-details endpoint. Only the trimmed facts are cached (six hours, served stale
 * while a fresh copy is fetched); a failed answer is never cached, the page falls
 * back to the sampled leaderboard record. Upstream calls are capped per minute, so
 * crawlers walking run ids cannot push the server past Raider.IO's rate limit.
 */
const upstream = "https://raider.io/api/v1/mythic-plus/run-details";
const revalidate = 6 * 60 * 60;
const timeoutMs = 6_000;
const perMinute = 40;
const fallbackSeason = "season-mn-2";

let windowStart = 0;
let windowCalls = 0;
let blockedUntil = 0;

// A no-log page can otherwise spend four more slots looking for a similar run.
export function spareReplayBudget() {
  return Date.now() >= blockedUntil && (Date.now() - windowStart > 60_000 || windowCalls < perMinute - 30);
}

export function takeRaiderIoSlot() {
  const now = Date.now();
  if (now < blockedUntil) return false;
  if (now - windowStart > 60_000) { windowStart = now; windowCalls = 0; }
  windowCalls += 1;
  return windowCalls <= perMinute;
}

export function pauseRaiderIo(retryAfter: string | null) {
  const wait = Number(retryAfter);
  blockedUntil = Date.now() + (Number.isFinite(wait) && wait > 0 ? Math.min(wait, 600) : 60) * 1000;
}

class Busy extends Error {}

const fetchRun = unstable_cache(async (season: string, id: number) => {
  if (!takeRaiderIoSlot()) throw new Busy("Raider.IO run budget spent");
  const response = await fetch(`${upstream}?season=${encodeURIComponent(season)}&id=${id}`, {
    cache: "no-store",
    headers: { accept: "application/json", "user-agent": "Gildra (+https://wowarcana.com)" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (response.status === 429) {
    pauseRaiderIo(response.headers.get("retry-after"));
    throw new Busy("Raider.IO rate limit");
  }
  if (response.status === 400 || response.status === 404) return null;
  if (!response.ok) throw new Error(`Raider.IO run ${id} failed (${response.status})`);
  const run = toRunDetail(await response.json());
  if (!run || run.id !== id || run.season !== season) throw new Error("Incomplete or mismatched run details");
  return { run, at: Date.now() };
}, ["mythic-plus-run", "v3"], { revalidate, tags: ["mythic-plus-run"] });

/** Slug of the season our run sample belongs to (the run endpoint needs it). */
async function currentSeason() {
  try {
    const response = await internalApiFetch("/v1/meta/wow/mythic-plus/runs", { timeoutMs: 3_000, next: { revalidate: 900, tags: ["mythic-plus-runs"] } });
    if (!response.ok) return fallbackSeason;
    const data = await response.json() as { season?: { slug?: string } };
    return /^season-[a-z0-9-]{1,40}$/.test(data.season?.slug ?? "") ? data.season!.slug! : fallbackSeason;
  } catch {
    return fallbackSeason;
  }
}

/** Exact public snapshot, without claiming to have a replay or individual player details. */
async function summary(season: string, id: number): Promise<RunLoad> {
  try {
    const response = await internalApiFetch(`/v1/meta/wow/mythic-plus/runs?id=${id}`, { timeoutMs: 3000, cache: "no-store" });
    if (response.ok) {
      const data = await response.json() as RunsResponse;
      const run = data.runs.find(entry => entry.id === id);
      const dungeon = run && data.dungeons.find(entry => entry.slug === run.dungeon);
      if (data.season?.slug === season && run && dungeon) return { state: "summary", run: { ...run, dungeon, specs: data.specs } };
    }
  } catch { /* The finder may be unavailable too. */ }
  return { state: "unavailable" };
}

const pending = new Map<number, Promise<RunLoad>>();

async function readRun(id: number): Promise<RunLoad> {
  const season = await currentSeason();
  try {
    const result = await fetchRun(season, id);
    rememberResult(season, id, result?.run ?? null, result?.at ?? Date.now());
    return result ? { state: "ready", run: result.run } : { state: "missing" };
  } catch (error) {
    if (!(error instanceof Busy)) console.error("Mythic+ run unavailable", error);
    const run = savedResult(season, id);
    return run ? { state: "summary", run } : summary(season, id);
  }
}

/** Share concurrent RU and EN reads. Never retain a rejected request or a fallback on retry. */
export const loadMythicPlusRun = cache((id: number): Promise<RunLoad> => {
  const active = pending.get(id);
  if (active) return active;
  const result = readRun(id).finally(() => pending.delete(id));
  pending.set(id, result);
  return result;
});
