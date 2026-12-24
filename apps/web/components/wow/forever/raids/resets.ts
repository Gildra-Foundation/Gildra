// Blizzard 24320506. Keep the published wall hour in each region across clock changes.
export const regions = {
  EU: { weekday: 3, hour: 5, zone: "Europe/Paris" },
  US: { weekday: 2, hour: 7, zone: "America/Los_Angeles" },
  KR: { weekday: 4, hour: 8, zone: "Asia/Seoul" },
  TW: { weekday: 4, hour: 7, zone: "Asia/Taipei" },
};
export type Region = keyof typeof regions;
export const regionNames = Object.keys(regions) as Region[];
/** The region a guest chose, kept in the browser. */
export const regionKey = "forever.raid.region";
export const parseRegion = (raw: string | null): Region => regionNames.find(id => id === raw) ?? "EU";

export function nextReset(now: number, region: Region) {
  const { weekday, hour, zone } = regions[region];
  const clock = new Intl.DateTimeFormat("en-US", {
    timeZone: zone, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", hourCycle: "h23",
  });
  // Express the region's calendar date and hour on a UTC grid for arithmetic.
  function wallHour(time: number) {
    const fields = Object.fromEntries(clock.formatToParts(time).map(p => [p.type, Number(p.value)]));
    return Date.UTC(fields.year, fields.month - 1, fields.day, fields.hour);
  }
  const local = new Date(wallHour(now));
  let days = (weekday - local.getUTCDay() + 7) % 7;
  if (!days && local.getUTCHours() >= hour) days = 7;
  local.setUTCDate(local.getUTCDate() + days);
  const target = local.setUTCHours(hour);
  // Evaluate the offset at the reset, not today's offset.
  return target + (target - wallHour(target));
}
