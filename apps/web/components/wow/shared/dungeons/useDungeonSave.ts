"use client";
import { useCallback, useMemo, useSyncExternalStore } from "react";
import { readStored, subscribeStored, useStored, writeStoredJson } from "@/lib/client/stored";
import type { Run } from "./dungeonHistory";
import { parseRole, parseRun, parseStars, partyRoleKey, roleText, runKey, starsKey } from "./dungeonSaves";

export function useRun(slug: string) {
  const [run] = useStored(runKey(slug), parseRun);
  const save = useCallback((next: Run) => { writeStoredJson(runKey(slug), next); }, [slug]);
  return [run, save] as const;
}

export function usePartyRole() {
  const [role, save] = useStored(partyRoleKey, parseRole);
  return [role, (value: string) => { save(roleText(value)); }] as const;
}

/** The runs of a whole list of dungeons, by slug. */
export function useRunBook(dungeons: readonly { slug: string }[]) {
  const subscribe = useCallback((notify: () => void) => {
    const stops = dungeons.map(({ slug }) => subscribeStored(runKey(slug), notify));
    // A list restored by the Back button did not hear what changed on the dungeon's page.
    window.addEventListener("pageshow", notify);
    return () => {
      stops.forEach(stop => stop());
      window.removeEventListener("pageshow", notify);
    };
  }, [dungeons]);
  const saved = useSyncExternalStore(subscribe, () => JSON.stringify(dungeons.map(({ slug }) => readStored(runKey(slug)))), () => "[]");
  return useMemo((): Record<string, Run> => {
    const runs: (string | null)[] = JSON.parse(saved);
    return Object.fromEntries(dungeons.map(({ slug }, i) => [slug, parseRun(runs[i] ?? null)]));
  }, [dungeons, saved]);
}

export function useDungeonStars(scope = "forever") {
  const [stars, save] = useStored(starsKey(scope), parseStars);
  const toggle = useCallback((slug: string) => {
    save(JSON.stringify(stars.includes(slug) ? stars.filter(s => s !== slug) : [...stars, slug]));
  }, [save, stars]);
  return [stars, toggle] as const;
}
