import { useEffect } from "react";
import "./panelArt.css";

// CSS border images have no loading="lazy". Observe the card, keeping its
// dimensions and content intact. A filter may mount a new subset of cards.
export function usePanelArt(group: "season" | "raid" | "mythic", visibleKeys = "") {
  useEffect(() => {
    const panels = document.querySelectorAll<HTMLElement>(`[data-defer-panel="${group}"]:not([data-panel-ready])`);
    if (!panels.length) return;
    if (!("IntersectionObserver" in window)) {
      panels.forEach(panel => panel.setAttribute("data-panel-ready", ""));
      return;
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute("data-panel-ready", "");
        observer.unobserve(entry.target);
      }
    }, { rootMargin: "700px 0px" });
    panels.forEach(panel => observer.observe(panel));
    return () => observer.disconnect();
  }, [group, visibleKeys]);
}
