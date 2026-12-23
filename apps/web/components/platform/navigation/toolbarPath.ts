"use client";
import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

const noSubscribe = () => () => {};
/** Prerendered 404 pages must hydrate with the path the server rendered the bar for. */
const renderedPath = (fallback: string) => typeof document === "undefined"
  ? fallback
  : document.querySelector("[data-toolbar-path]")?.getAttribute("data-toolbar-path") ?? fallback;

/** The path the bar and the version strip are drawn for: the server's on hydration, then the live one. */
export function useToolbarPath() {
  const pathname = usePathname() ?? "/";
  return useSyncExternalStore(noSubscribe, () => pathname, () => renderedPath(pathname));
}

function subscribeEntrance(update: () => void) {
  window.addEventListener("popstate", update);
  window.addEventListener("wow-map-entrance", update);
  return () => {
    window.removeEventListener("popstate", update);
    window.removeEventListener("wow-map-entrance", update);
  };
}

// The world map is shared. Only its Forever entrance links change the portal.
// Locale switches must still use the real map URL.
export function usePortalPath() {
  const path = useToolbarPath();
  const entrance = useSyncExternalStore(subscribeEntrance, () =>
    /^\/(ru\/)?wow\/map(\/|$)/.test(path) && Boolean(new URLSearchParams(window.location.search).get("entrance")), () => false);
  return entrance ? (path.startsWith("/ru/") ? "/ru" : "") + "/wow/forever" : path;
}
