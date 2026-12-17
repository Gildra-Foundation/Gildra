import "server-only";
import { internalApiFetch, readApiJson } from "@/lib/api/internal";
import { runtimeFlags } from "@/lib/flags";

import type { LeaderboardRegion } from "./mplusLeaderboardView";
type Resource = "meta" | `leaderboard?spec=${number}&region=${LeaderboardRegion}&limit=${number}`;

/** The staging catalog gateway lacks these public read routes. Its plain
 * 404 is different from the API's JSON response for an empty dataset. */
export async function publicMythicSnapshot<T>(resource: Resource, label: string, tag: string) {
  const path = `/v1/meta/wow/mythic-plus/${resource}`;
  const next = { revalidate: 900, tags: [tag] };
  const timeoutMs = 4_000;
  let response = await internalApiFetch(path, { timeoutMs, next });
  if (runtimeFlags().staging && response.status === 404 && response.headers.get("content-type")?.startsWith("text/plain")) {
    response = await fetch(`https://wowarcana.com/api${path}`, {
      next, signal: AbortSignal.timeout(timeoutMs), credentials: "omit", redirect: "error",
    });
  }
  return readApiJson<T>(response, label);
}
