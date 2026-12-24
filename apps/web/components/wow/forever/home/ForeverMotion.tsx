"use client";

import { useEffect } from "react";
import { arrivalMotion, canArrive, glideToChapters } from "@/components/motion/arrivalMotion";

/**
 * The section's motion over readable server content: a group marked `data-forever-cascade`
 * (art cards, rows, crests) rises child by child as its children are scrolled to, and a link inside
 * `data-forever-glide` glides to its chapter. What the page lands on stays put (its first-screen cascade is CSS, forever.module.css); nothing is hidden while it waits.
 */
export function ForeverMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-forever]");
    if (!root || !canArrive()) return;
    const motion = arrivalMotion(root);
    const { reduced, duration, reveal, stagger, shift } = motion;

    // Children of a group rise one by one as each comes into view, so a long grid cascades row by row
    // down the page instead of rising once by its top edge.
    const seen = new WeakSet<Element>();
    const observer = new IntersectionObserver(entries => {
      // What comes into view together rises left to right, top to bottom.
      const arriving = entries.filter(entry => entry.isIntersecting && !seen.has(entry.target))
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
      const step = stagger / 2;
      arriving.forEach((entry, index) => {
        seen.add(entry.target);
        observer.unobserve(entry.target);
        if (reduced() || document.hidden || entry.target.contains(document.activeElement)) return;
        // What a jump (Back, a restored scroll position, an anchor) has already put on screen stays as it is.
        if (entry.boundingClientRect.top < window.innerHeight || !root.hasAttribute("data-forever-landed")) return;
        motion.play(entry.target, [{ opacity: 0.6, translate: `0 ${shift / 2}px` }, { opacity: 1, translate: "0 0px" }], { duration: reveal, delay: Math.min(index * step, 90) });
      });
      // The margin starts an arrival just under the fold, before its first line is in view.
    }, { rootMargin: "0px 0px 120px 0px" });
    // IntersectionObserver supplies the initial geometry without a layout read per card.
    for (const child of root.querySelectorAll("[data-forever-cascade] > *")) observer.observe(child);
    // The first-screen cascade is CSS and runs once: what a filter puts into a grid later appears at once.
    const landed = window.setTimeout(() => { root.dataset.foreverLanded = ""; }, duration + stagger * 12);

    // A link inside `data-forever-glide` (the hub banners) glides to its chapter and the chapter's sign answers.
    const stopGliding = glideToChapters(root, { selector: '[data-forever-glide] a[href^="#"]', mark: "data-forever-arrived", reduced, duration });

    return () => {
      window.clearTimeout(landed);
      delete root.dataset.foreverLanded;
      observer.disconnect();
      stopGliding();
      motion.stop();
    };
  }, []);

  return null;
}
