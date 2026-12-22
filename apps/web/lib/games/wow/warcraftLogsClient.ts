import "server-only";

/**
 * Warcraft Logs with the app's client credentials (WARCRAFT_LOGS_CLIENT_ID/SECRET, server only): one token and one
 * hourly points budget for every page that reads logs. Past WARCRAFT_LOGS_HOURLY_POINTS no new question is asked
 * until the hour resets.
 */
const tokenUrl = "https://www.warcraftlogs.com/oauth/token";
const apiUrl = "https://www.warcraftlogs.com/api/v2/client";
const timeoutMs = 8_000;

let token: { value: string; expires: number } | null = null;
let budget = { spent: 0, limit: 3600, resetAt: 0 };
/** Points per hour the site may spend: WARCRAFT_LOGS_HOURLY_POINTS (default 1000), never more than the client's hourly limit. */
const hourlyPointsCap = () => Math.min(budget.limit, Number(process.env.WARCRAFT_LOGS_HOURLY_POINTS) || 1000);
/** Not a failure: the budget is spent, ask again later. */
export class Skip extends Error {}

export const warcraftLogsConfigured = () => Boolean(process.env.WARCRAFT_LOGS_CLIENT_ID && process.env.WARCRAFT_LOGS_CLIENT_SECRET);

async function accessToken() {
  if (token && token.expires > Date.now() + 60_000) return token.value;
  const basic = Buffer.from(`${process.env.WARCRAFT_LOGS_CLIENT_ID}:${process.env.WARCRAFT_LOGS_CLIENT_SECRET}`).toString("base64");
  const response = await fetch(tokenUrl, {
    method: "POST",
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`Warcraft Logs token failed (${response.status})`);
  const data = await response.json() as { access_token?: string; expires_in?: number };
  if (!data.access_token) throw new Error("Warcraft Logs token missing");
  token = { value: data.access_token, expires: Date.now() + Math.min(data.expires_in ?? 3600, 30 * 86400) * 1000 };
  return token.value;
}

/** Asked for in every query: the answer carries the hour's points. */
export const rateLimit = "rateLimitData{limitPerHour pointsSpentThisHour pointsResetIn}";

/** Whether less than this part of the hour's points is spent: background work leaves the rest to the visitors. */
export const warcraftLogsRoom = (share = 1) => Date.now() >= budget.resetAt || budget.spent <= hourlyPointsCap() * share;
/** For the server log. */
export const warcraftLogsSpent = () => `${Math.round(budget.spent)} of ${hourlyPointsCap()} points this hour, reset in ${Math.max(0, Math.round((budget.resetAt - Date.now()) / 60_000))} min`;

export async function graphql<T>(query: string, variables: Record<string, unknown> = {}, timeout = timeoutMs): Promise<T> {
  if (!warcraftLogsRoom()) throw new Skip("Warcraft Logs points budget spent");
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
    signal: AbortSignal.timeout(timeout),
  });
  if (response.status === 401) token = null;
  if (response.status === 429) { budget = { ...budget, spent: budget.limit, resetAt: Date.now() + 10 * 60_000 }; throw new Skip("Warcraft Logs rate limit"); }
  if (!response.ok) throw new Error(`Warcraft Logs answered ${response.status}`);
  const payload = await response.json() as { data?: T & { rateLimitData?: { limitPerHour: number; pointsSpentThisHour: number; pointsResetIn: number } }; errors?: Array<{ message?: string }> };
  const limits = payload.data?.rateLimitData;
  if (limits) budget = { spent: limits.pointsSpentThisHour, limit: limits.limitPerHour, resetAt: Date.now() + limits.pointsResetIn * 1000 };
  if (!payload.data || payload.errors?.length) throw new Error(`Warcraft Logs query failed: ${payload.errors?.[0]?.message ?? "no data"}`);
  return payload.data;
}
