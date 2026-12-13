"use client";
import { useEffect, useState } from "react";

type Run = { done: number[]; started?: number; finished?: number };
const fresh: Run = { done: [] };
const memory = new Map<string, string>();
const change = "forever-dungeon-save";

function read<T>(key: string, initial: T): T {
  try {
    const raw = memory.get(key) ?? localStorage.getItem(key);
    if (!raw) return initial;
    const value = JSON.parse(raw);
    const numbers = Array.isArray(initial) ? value : value?.done;
    return Array.isArray(numbers) && numbers.every(Number.isSafeInteger) ? value : initial;
  } catch { return initial; }
}

function useSaved<T>(key: string, initial: T) {
  const [values, set] = useState(initial);
  useEffect(() => {
    const refresh = () => set(read(key, initial));
    const sync = (event: StorageEvent) => {
      if (event.key === key || !event.key) { memory.delete(key); refresh(); }
    };
    refresh();
    window.addEventListener(change, refresh);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(change, refresh); window.removeEventListener("storage", sync); };
  }, [key, initial]);
  function save(value: T) {
    const raw = JSON.stringify(value);
    memory.set(key, raw);
    try { localStorage.setItem(key, raw); } catch { /* Keep this tab usable in private browsing. */ }
    window.dispatchEvent(new Event(change));
  }
  return [values, save] as const;
}

export const useRun = (slug: string) => useSaved<Run>(`forever:run:v1:${slug}`, fresh);
const empty: number[] = [];
export const useFavorites = () => useSaved("forever:loot:v1", empty);

export type PartyRole = "all" | "tank" | "healer" | "dps";
const roles: PartyRole[] = ["all", "tank", "healer", "dps"];
export function usePartyRole() {
  const [values, save] = useSaved("forever:party-role:v1", empty);
  const role = roles[values[0]] ?? "all";
  return [role, (value: string) => {
    const index = roles.indexOf(value as PartyRole);
    if (index >= 0) save([index]);
  }] as const;
}
export const useCollected = (slug: string) => useSaved(`forever:collected:v1:${slug}`, empty);
