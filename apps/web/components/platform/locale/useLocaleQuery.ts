"use client";
import { useEffect, useSyncExternalStore } from "react";
import { libraryProduct } from "@/lib/library/product";

/** Only carry the choices supported by the same tool in the other language. */
export function localeQuery(path: string | null, search: string) {
  if (path && /^\/(?:ru\/)?search\/?$/.test(path)) {
    // Results and pagination change with language. Keep the criteria and start at page one.
    const criteria = new URLSearchParams();
    for (const [key, value] of new URLSearchParams(search)) {
      if (value && ["q", "type", "product", "game"].includes(key)) criteria.append(key, value);
    }
    return criteria.size ? `?${criteria}` : "";
  }
  if (path && /^\/(?:ru\/)?wow\/auction\/?$/.test(path)) {
    const source = new URLSearchParams(search), market = new URLSearchParams();
    for (const key of ["region", "realm", "cat", "q", "from", "all", "sort", "dir", "items", "view", "qty", "csort", "item", "market"]) {
      const value = source.get(key);
      if (value) market.set(key, value);
    }
    return market.size ? `?${market}` : "";
  }
  const route = path?.replace(/^\/ru\//, "/") ?? "";
  if (/^\/tier-lists(?:\/|$)/.test(route)) {
    return toolQuery(search, ["source", "role", "class", "difficulty", "context", "keyType", "region", "view", "targets", "gear"]);
  }
  if (/^\/talents\/[^/]+\/?$/.test(route)) {
    return toolQuery(search, ["hero", "build", "pvp", "import", "loadout", "empty"]);
  }
  if (/^\/library(?:\/|$)/.test(route)) {
    const params = new URLSearchParams(search);
    const product = libraryProduct(params.get("product") ?? undefined);
    if (!product || product === "wow") params.delete("product");
    else params.set("product", product);
    return toolQuery(params, ["product", "q", "facet", "minLevel", "maxLevel", "minRequiredLevel", "maxRequiredLevel"]);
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

function toolQuery(search: string | URLSearchParams, allowed: string[]) {
  const criteria = new URLSearchParams();
  for (const [key, value] of new URLSearchParams(search)) {
    if (value && allowed.includes(key)) criteria.append(key, value);
  }
  return criteria.size ? `?${criteria}` : "";
}

// Native replaceState in the calculator does not fire popstate.
export function notifyLocaleQuery() {
  window.dispatchEvent(new Event("wow-locale-query"));
}

// Both the footer and header must name the selected encounter, even when
// the link opens in another tab where the reading-position handoff is absent.
export function localeGuideHash(path: string | null, hash: string) {
  return path && /^\/(?:ru\/)?wow\/(?:raids|mythic-plus|professions)(?:\/|$)/.test(path) ? hash : "";
}

function subscribe(update: () => void) {
  window.addEventListener("hashchange", update);
  window.addEventListener("popstate", update);
  window.addEventListener("wow-locale-query", update);
  return () => {
    window.removeEventListener("hashchange", update);
    window.removeEventListener("popstate", update);
    window.removeEventListener("wow-locale-query", update);
  };
}

export function useLocaleQuery(path: string | null) {
  return useSyncExternalStore(subscribe, () => localeQuery(path, window.location.search) + localeGuideHash(path, window.location.hash), () => "");
}

// A rewritten region can change without changing the visible pathname.
export function LocaleQuerySignal() {
  useEffect(notifyLocaleQuery, []);
  return null;
}
