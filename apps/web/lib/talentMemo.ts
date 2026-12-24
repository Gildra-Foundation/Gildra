import { withDeadline } from "@/lib/withDeadline";

export type Remembered<T> = { value: Promise<T>; expiresAt: number };
const rememberedForMs = 300_000;
/** Names and texts change only with a new catalog release: complete reads are kept for an hour. */
export const catalogRememberedForMs = 3_600_000;

/**
 * Per-process memo with the Raidbots snapshot's five-minute expiry, so a result
 * built while the catalog was degraded is rebuilt instead of served until the
 * server restarts. Failed loads are forgotten at once.
 */
export function remember<K, T>(store: Map<K, Remembered<T>>, key: K, load: () => Promise<T>, keepMs = rememberedForMs): Promise<T> {
  const hit = store.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value;
  const value = withDeadline(load(), 45_000, `Talent data ${String(key)}`).catch((error) => {
    if (store.get(key)?.value === value) store.delete(key);
    throw error;
  });
  store.set(key, { value, expiresAt: Date.now() + keepMs });
  return value;
}
