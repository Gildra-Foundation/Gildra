"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

/**
 * What the site remembers in the browser. Private windows and full storage refuse it, so every read and
 * write goes through here: a refused value stays in memory and the control works until the page is closed.
 * All readers of a key hear about a change, in this tab and in the others.
 */
export type StoredArea = "local" | "session";

const memory = new Map<string, string | null>();
const listeners = new Map<string, Set<() => void>>();
const areaOf = (area: StoredArea) => area === "local" ? window.localStorage : window.sessionStorage;
const idOf = (key: string, area: StoredArea) => `${area} ${key}`;
const tell = (id: string) => listeners.get(id)?.forEach((listener) => listener());

export function readStored(key: string, area: StoredArea = "local"): string | null {
  const id = idOf(key, area);
  if (memory.has(id)) return memory.get(id) ?? null;
  try { return areaOf(area).getItem(key); } catch { return null; }
}

/** `null` removes the value. False: the browser refused, the value lives until the page is closed. */
export function writeStored(key: string, value: string | null, area: StoredArea = "local"): boolean {
  const id = idOf(key, area);
  try {
    if (value === null) areaOf(area).removeItem(key);
    else areaOf(area).setItem(key, value);
    memory.delete(id);
  } catch { memory.set(id, value); }
  tell(id);
  return !memory.has(id);
}

/** The parsed value; `null` when there is none or it is broken. Check its shape: an older version of the site wrote it. */
export function readStoredJson(key: string, area: StoredArea = "local"): unknown {
  try { return JSON.parse(readStored(key, area) ?? "null"); } catch { return null; }
}
export const writeStoredJson = (key: string, value: unknown, area: StoredArea = "local") => writeStored(key, JSON.stringify(value), area);

export function subscribeStored(key: string, listener: () => void, area: StoredArea = "local") {
  const id = idOf(key, area);
  const all = listeners.get(id) ?? new Set();
  listeners.set(id, all.add(listener));
  const elsewhere = (event: StorageEvent) => {
    if ((event.key !== key && event.key !== null) || (event.storageArea && event.storageArea !== areaOf(area))) return;
    memory.delete(id);
    listener();
  };
  window.addEventListener("storage", elsewhere);
  return () => {
    all.delete(listener);
    window.removeEventListener("storage", elsewhere);
  };
}

const nothing = () => null;

/**
 * A remembered value as state. The server and the first render see `parse(null)`, so pages hydrate cleanly.
 * `parse` turns the text into the value and must be a function of the module, not of the render.
 *
 *   const [role, setRole] = useStored("gildra:role", parseRole);
 */
export function useStored<T>(key: string, parse: (raw: string | null) => T, area: StoredArea = "local") {
  const subscribe = useCallback((listener: () => void) => subscribeStored(key, listener, area), [key, area]);
  const raw = useSyncExternalStore(subscribe, () => readStored(key, area), nothing);
  const value = useMemo(() => parse(raw), [parse, raw]);
  const save = useCallback((next: string | null) => writeStored(key, next, area), [key, area]);
  return [value, save] as const;
}
