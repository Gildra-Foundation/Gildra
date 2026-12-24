"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { pageTurned } from "@/components/motion/pageHandOver";
import { arrivalMotion, canArrive } from "@/components/motion/arrivalMotion";

/** Frames whose page brings an arrival of its own: the home page, the Mythic+ and raid hubs. */
const OWN_ARRIVAL = "[data-wow-atlas], [data-mythic-hub], [data-raid-hub]";

/** The frame the visit opened with: its hero arrives by CSS from the first paint (AtlasHero.module.css). */
let landing: HTMLElement | null = null;

/**
 * The arrival every atlas page shares. The hero settles as a cascade on the first load only: a page
 * reached through the site is brought in by the route hand-over, so its frame is marked to skip.
 * Below the fold a section rises once as it is scrolled to; nothing is hidden while it waits.
 */
export function AtlasArrival() {
  const anchor = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const frame = anchor.current?.closest<HTMLElement>("[data-atlas-frame]");
    if (!frame) return;
    if (!landing && !pageTurned()) landing = frame;
    if (frame !== landing) frame.dataset.atlasArrival = "skip";
    return () => { delete frame.dataset.atlasArrival; };
  }, []);

  useEffect(() => {
    const frame = anchor.current?.closest<HTMLElement>("[data-atlas-frame]");
    if (!frame || frame.matches(OWN_ARRIVAL) || !canArrive()) return;
    const motion = arrivalMotion(frame);
    const { duration, stagger, shift } = motion;

    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (motion.reduced() || document.hidden || entry.target.contains(document.activeElement)) continue;
        // What a jump (Back, a restored scroll position, an anchor) has already put on screen stays as it is.
        if (entry.boundingClientRect.top < window.innerHeight - 48) continue;
        // The heading first, then the section's content as one step.
        Array.from(entry.target.children).forEach((child, index) =>
          motion.play(child, [{ opacity: 0, translate: `0 ${shift}px` }, { opacity: 1, translate: "0 0px" }], { duration, delay: index === 0 ? 0 : stagger }));
      }
      // The margin starts an arrival just under the fold, before its first line is in view.
    }, { rootMargin: "0px 0px 24px 0px" });
    for (const section of frame.querySelectorAll<HTMLElement>("[data-atlas-section]")) {
      // In view when the page lands: it is part of the first screen and stays put.
      if (section.getBoundingClientRect().top >= window.innerHeight) observer.observe(section);
    }

    return () => {
      observer.disconnect();
      motion.stop();
    };
  }, []);

  return <i ref={anchor} hidden />;
}
