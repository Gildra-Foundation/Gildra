"use client";

import { useLayoutEffect } from "react";

/** The finder is server paged. Keep the specific run, not the top of #runs,
 * as the fragment of the existing history entry when opening the detail. */
export function RunPosition() {
  useLayoutEffect(() => {
    const results = document.getElementById("runs");
    if (!results) return;
    function remember(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a[id^=run-]");
      if (link) history.replaceState(history.state, "", "#" + link.id);
    }
    function restore() {
      const id = location.hash.slice(1);
      if (!/^run-\d+$/.test(id)) return;
      const link = document.getElementById(id);
      // A new ranking can drop a run, in which case return to the current results.
      (link ?? results)?.scrollIntoView({ block: link ? "center" : "start", behavior: "instant" });
    }
    results.addEventListener("click", remember);
    const frame = requestAnimationFrame(restore);
    window.addEventListener("pageshow", restore);
    return () => {
      cancelAnimationFrame(frame);
      results.removeEventListener("click", remember);
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  return null;
}
