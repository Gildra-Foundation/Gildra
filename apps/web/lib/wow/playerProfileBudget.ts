/** Limit background work on uncached profiles. Cache hits and joins cost nothing. */
export function backgroundProfileRequest(headers: Pick<Headers, "get">) {
  return headers.get("next-router-prefetch") === "1"
    || /prefetch/i.test(headers.get("sec-purpose") ?? headers.get("purpose") ?? "")
    || /(?<!cu)bot|crawler|spider|scrapy|meta-externalagent|oai-search|claude-/i.test(headers.get("user-agent") ?? "");
}

/** One shared ceiling. Up to two of the twelve new profiles per minute may be automated. */
export function profileBudget() {
  let start = 0, used = 0, automated = 0;
  return (background: boolean, now = Date.now()) => {
    if (now - start >= 60_000) {
      start = now;
      used = 0;
      automated = 0;
    }
    if (used >= 12 || (background && automated >= 2)) return false;
    used++;
    if (background) automated++;
    return true;
  };
}
