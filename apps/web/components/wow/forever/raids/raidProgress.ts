import { nextReset, type Region } from "./resets";

export type Week = { reset: number; kills: string[] };
export function readWeeks(raw: string | null, roster: readonly string[]): Week[] {
  try {
    const value = JSON.parse(raw ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.flatMap(row => {
      if (!Number.isSafeInteger(row?.reset) || row.reset < 1 || row.reset > 8640000000000000 || !Array.isArray(row.kills)) return [];
      const kills = roster.filter(name => row.kills.includes(name));
      return kills.length ? [{reset: Number(row.reset), kills}] : [];
    }).slice(0, 52);
  } catch { return []; }
}

export function changeWeek(weeks: Week[], region: Region, now: number, boss: string) {
  const reset = nextReset(now, region);
  const kills = new Set(weeks.find(week => week.reset === reset)?.kills);
  if (!kills.delete(boss)) kills.add(boss);
  const rest = weeks.filter(week => week.reset !== reset);
  if (!kills.size) return rest;
  return [{ reset, kills: [...kills] }, ...rest].slice(0, 52);
}
