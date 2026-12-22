import type { components } from "@/lib/api/schema";

type GameEntity = components["schemas"]["GameEntity"];

/**
 * The record the proxy read to settle a crawler's address (routeGuard.ts), handed to the page of the same
 * request, which would otherwise ask the catalog for it again a moment later. Both run in one server
 * process. An entry is taken once and lives for seconds: this is not a cache.
 */
type Handoff = Map<string, { record: GameEntity; expiresAt: number }>;
const shared = globalThis as typeof globalThis & { __gildraRecordHandoff?: Handoff };
const LIFETIME_MS = 10_000;
const MAX_ENTRIES = 100;
const keyOf = (id: string, locale: string) => `${id}|${locale}`;

export function handOverRecord(id: string, locale: string, record: unknown, now = Date.now()) {
  const handoff = shared.__gildraRecordHandoff ??= new Map();
  const key = keyOf(id, locale);
  handoff.delete(key);
  while (handoff.size >= MAX_ENTRIES) handoff.delete(handoff.keys().next().value as string);
  handoff.set(key, { record: record as GameEntity, expiresAt: now + LIFETIME_MS });
}

export function takeHandedRecord(id: string, locale: string, now = Date.now()): GameEntity | undefined {
  const handoff = shared.__gildraRecordHandoff;
  const key = keyOf(id, locale);
  const entry = handoff?.get(key);
  if (!entry) return undefined;
  handoff!.delete(key);
  return entry.expiresAt > now ? entry.record : undefined;
}
