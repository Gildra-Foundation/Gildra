"use client";

import { readBrowserConsent } from "./browserConsent";
import { requestJson } from "./client/request";
import { readStored, writeStored } from "./client/stored";

type CatalogEventName =
  | "catalog_search_submitted"
  | "catalog_type_selected"
  | "catalog_category_selected"
  | "catalog_tooltip_opened"
  | "catalog_detail_opened"
  | "catalog_zero_results";

function sessionID() {
  const key = "gildra-catalog-session";
  const existing = readStored(key, "session");
  if (existing) return existing;
  const value = crypto.randomUUID();
  writeStored(key, value, "session");
  return value;
}

export function trackCatalogEvent(
  eventName: CatalogEventName,
  locale: "en" | "ru",
  properties: Record<string, string | number | boolean | undefined> = {},
) {
  if (readBrowserConsent() !== "accepted") return;
  try {
    const body = {
      events: [{
        eventName,
        path: `${location.pathname}${location.search}`,
        locale,
        sessionId: sessionID(),
        properties,
      }],
    };
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/analytics/events", new Blob([JSON.stringify(body)], { type: "application/json" }));
      return;
    }
    requestJson("/api/analytics/events", { body, keepalive: true }).catch(() => undefined);
  } catch {
    // Analytics must never block catalog navigation.
  }
}
