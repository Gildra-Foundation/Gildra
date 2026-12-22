"use client";
import { useEffect } from "react";

/**
 * Old and shared links into a raid: `?boss=3#bosses`, `?boss=3#ability-2`, `#npc-10184-spell-18435`.
 * Finds the row, opens the folded lists around it and brings it into view.
 */
export function RaidAnchor() {
  useEffect(() => {
    const reveal = () => {
      const hash = window.location.hash.slice(1);
      const boss = Number(new URLSearchParams(window.location.search).get("boss"));
      if (!hash) return;
      const target = (boss ? document.getElementById(hash === "bosses" ? `boss-${boss}` : `boss-${boss}-${hash}`) : null) ?? document.getElementById(hash);
      if (!target || target.tagName === "SECTION") return;
      for (let node = target.closest("details"); node; node = node.parentElement?.closest("details") ?? null) node.open = true;
      target.scrollIntoView({ block: "start" });
    };
    const changed = (event: Event) => { if (event.isTrusted) reveal(); };
    reveal();
    window.addEventListener("hashchange", changed);
    return () => window.removeEventListener("hashchange", changed);
  }, []);
  return null;
}
