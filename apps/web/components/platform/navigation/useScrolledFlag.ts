import { useEffect, type RefObject } from "react";
import { WIDE } from "./barMode";

/**
 * The bar casts a shadow once the page scrolls under it; on wide screens the
 * brand row scrolls away (the bar is sticky above its own top) and the tab row,
 * now the whole bar, takes the crest and a search button (data-compact). The
 * flags are written on the element: a React state re-rendered the whole bar on
 * the frame they changed.
 */
export function useScrolledFlag(bar: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const desktop = window.matchMedia(WIDE);
    let frame = 0;
    const read = () => {
      frame = 0;
      const header = bar.current;
      if (!header) return;
      // Only the two-row bar can collapse. Finish geometry reads before
      // toggling the shadow, which invalidates styles at the threshold.
      const scrolled = window.scrollY > 8;
      const compact = desktop.matches && header.getBoundingClientRect().top < -54;
      header.toggleAttribute("data-scrolled", scrolled);
      header.toggleAttribute("data-compact", compact);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(read); };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(frame); };
  }, [bar]);
}
