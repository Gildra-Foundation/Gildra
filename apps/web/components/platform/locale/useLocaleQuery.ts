"use client";
import { useEffect, useSyncExternalStore } from "react";

/** Only carry the choices supported by the same tool in the other language. */
export function localeQuery(path: string | null, search: string) {
  if (path && /^\/(?:ru\/)?wow\/auction\/?$/.test(path)) {
    const source = new URLSearchParams(search), market = new URLSearchParams();
    for (const key of ["region", "realm", "cat", "q", "from", "all", "sort", "dir", "items", "view", "qty", "csort", "item", "market"]) {
      const value = source.get(key);
      if (value) market.set(key, value);
    }
    return market.size ? `?${market}` : "";
  }
  if (path && /^\/(?:ru\/)?wow\/professions\/[^/]+\/?$/.test(path)) {
    return new URLSearchParams(search).get("region") === "us" ? "?region=us" : "";
  }
  if (!path || !/^\/(?:ru\/)?wow\/mists\/talents\/[^/]+\/?$/.test(path)) return "";
  const params = new URLSearchParams(search);
  const build = new URLSearchParams();
  for (const key of ["spec", "talents"]) {
    const value = params.get(key);
    if (value) build.set(key, value);
  }
  return build.size ? `?${build}` : "";
}

// Native replaceState in the calculator does not fire popstate.
export function notifyLocaleQuery() {
  window.dispatchEvent(new Event("wow-locale-query"));
}

function subscribe(update: () => void) {
  window.addEventListener("popstate", update);
  window.addEventListener("wow-locale-query", update);
  return () => {
    window.removeEventListener("popstate", update);
    window.removeEventListener("wow-locale-query", update);
  };
}

export function useLocaleQuery(path: string | null) {
  return useSyncExternalStore(subscribe, () => localeQuery(path, window.location.search), () => "");
}

// A rewritten region can change without changing the visible pathname.
export function LocaleQuerySignal() {
  useEffect(notifyLocaleQuery, []);
  return null;
}
