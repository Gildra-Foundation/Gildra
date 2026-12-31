import { readStoredJson, writeStoredJson } from "@/lib/client/stored";
import type { SetStateAction } from "react";

/** Storage notifications may arrive after the next click. Read inside the lock,
 * so independent edits from two tabs apply in order, even before React renders. */
export function updateLocalStudio<T>(key: string, initial: T, validate: (raw: unknown) => T, update: SetStateAction<T>) {
  const commit = () => {
    const raw = readStoredJson(key);
    const current = raw === null ? initial : validate(raw);
    const next = typeof update === "function" ? (update as (value: T) => T)(current) : update;
    writeStoredJson(key, next);
  };
  if (!navigator.locks) return commit();
  // Sandboxed contexts can expose the API but refuse the lock.
  return navigator.locks.request(key, commit).catch((error: unknown) => {
    if (error instanceof DOMException && error.name === "SecurityError") commit();
    else throw error;
  });
}
