"use client";
import { useSyncExternalStore } from "react";

import { foreverNavigationEvent as eventName } from "@/lib/forever/navigation";
function subscribe(listener: () => void) {
  window.addEventListener("hashchange", listener);
  window.addEventListener("popstate", listener);
  window.addEventListener(eventName, listener);
  return () => {
    window.removeEventListener("hashchange", listener);
    window.removeEventListener("popstate", listener);
    window.removeEventListener(eventName, listener);
  };
}
export function useDungeonLocation() {
  return useSyncExternalStore(subscribe, () => window.location.search + window.location.hash, () => "");
}
export function readDungeonLocation(location: string) {
  const [search, hash = ""] = location.split("#");
  const floor = new URLSearchParams(search).get("mapFloor");
  return {
    floor: floor && /^[1-9]\d*$/.test(floor) ? Number(floor) : undefined,
    encounter: /^encounter-[1-9]\d*$/.test(hash) ? Number(hash.slice(10)) : undefined,
    mapFloor: /^map-floor-[1-9]\d*$/.test(hash) ? Number(hash.slice(10)) : undefined,
    route: /^route-[1-9]\d*$/.test(hash) ? Number(hash.slice(6)) : undefined,
  };
}
export { navigateDungeon } from "../../shared/dungeons/navigateDungeon";
