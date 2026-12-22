"use client";
import { useEffect } from "react";
import { updateGuide } from "../guideQuery";

/**
 * Old and shared links into a raid: `?boss=3#bosses`, `?boss=3#ability-2`, `#boss-3`, `#npc-10184-spell-18435`.
 * Opens the boss, the tab or the folded list the row is in and brings it into view.
 */
export function RaidAnchor() {
  useEffect(() => {
    let frame = 0;
    const reveal = () => {
      const hash = window.location.hash.slice(1);
      const chosen = /^boss-(\d+)/.exec(hash)?.[1];
      if (chosen) updateGuide({ boss: chosen });
      const boss = Number(new URLSearchParams(window.location.search).get("boss"));
      if (!hash || hash === "bosses") return;
      const target = (boss ? document.getElementById(`boss-${boss}-${hash}`) : null) ?? document.getElementById(hash);
      if (!target || target.tagName === "SECTION") return;
      const panel = target.closest<HTMLElement>("[role=tabpanel][hidden]");
      if (panel) document.getElementById(panel.getAttribute("aria-labelledby")!)?.click();
      for (let node = target.closest("details"); node; node = node.parentElement?.closest("details") ?? null) node.open = true;
      // The boss and its tab are drawn first, then the page can go to them.
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => target.scrollIntoView({ block: "start" })); });
    };
    const changed = (event: Event) => { if (event.isTrusted) reveal(); };
    reveal();
    window.addEventListener("hashchange", changed);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", changed);
    };
  }, []);
  return null;
}
