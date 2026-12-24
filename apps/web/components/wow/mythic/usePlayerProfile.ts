"use client";

import { useCallback, useSyncExternalStore } from "react";
import { useArcana } from "@/lib/arcana/store";
import { useStored } from "@/lib/client/stored";
import { parsePlayerProfile, playerProfileKey, type PlayerProfile } from "./playerTools";

// Manual guide choices stay with that hero and never overwrite a guest's profile.
const overrides = new WeakMap<object, PlayerProfile>();
const listeners = new Set<() => void>();
function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => { listeners.delete(notify); };
}

export function usePlayerProfile() {
  const { account: { retail } } = useArcana();
  const hero = retail?.classId ? retail : undefined;
  const override = useSyncExternalStore(subscribe, () => hero && overrides.get(hero), () => undefined);
  const [guest, save] = useStored(playerProfileKey, parsePlayerProfile);
  const setProfile = useCallback((next: PlayerProfile) => {
    const profile = parsePlayerProfile(next);
    if (!hero) { save(JSON.stringify(profile)); return; }
    overrides.set(hero, profile);
    listeners.forEach(notify => notify());
  }, [hero, save]);
  return [hero ? override ?? parsePlayerProfile({ classId: hero.classId }) : guest, setProfile] as const;
}
