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
