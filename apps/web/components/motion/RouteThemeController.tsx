"use client";

import { useLayoutEffect } from "react";
import { usePathname } from "next/navigation";

function layoutForPath(pathname: string) {
  const path = pathname.replace(/^\/ru(?=\/|$)/, "") || "/";
  return path.startsWith("/wow/mythic") || path.startsWith("/wow/rotation") || path.startsWith("/talents") ? "immersive" : "standard";
}

/** Sets an attribute only when it changes: a write on <html> invalidates the page's style. */
function setRootData(name: string, value: string) {
  const root = document.documentElement;
  if (root.getAttribute(name) !== value) root.setAttribute(name, value);
}

/** Keeps the language, theme and layout attributes of <html> in step with the route. */
export function RouteThemeController() {
  const pathname = usePathname();

  useLayoutEffect(() => {
    setRootData("lang", /^\/ru(?:\/|$)/.test(pathname) ? "ru" : "en");
    setRootData("data-route-theme", "wow");
    setRootData("data-route-layout", layoutForPath(pathname));
  }, [pathname]);

  return null;
}
