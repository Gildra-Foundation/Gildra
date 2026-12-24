"use client";

import { useEffect, useLayoutEffect } from "react";
import { pageTurned } from "@/components/motion/pageHandOver";
import { arrivalMotion, canArrive, glideToChapters } from "@/components/motion/arrivalMotion";

/** The first screen arrives once per visit (CSS, from the first paint); a return to the page lands as it is. */
let arrived = false;

/** Motion over readable server content: chapters rise as they are scrolled to, the banners
 * glide to their chapter, late images fade in. Nothing is hidden while it waits. */
export function HomeMotion() {
  useLayoutEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-wow-atlas]");
    if (!root) return;
    if (arrived || pageTurned()) root.dataset.homeArrival = "skip";
    arrived = true;
    return () => { delete root.dataset.homeArrival; };
  }, []);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-wow-atlas]");
    if (!root || !canArrive()) return;
    const motion = arrivalMotion(root);
    const { reduced, duration, stagger, shift } = motion;
    const easing = motion.spring && CSS.supports("animation-timing-function", motion.spring) ? motion.spring : motion.easing;
    const cleanups: (() => void)[] = [glideToChapters(root, { selector: 'a[href^="#"]', mark: "data-home-arrived", reduced, duration })];
    let disposed = false;

    const rise = (element: HTMLElement, delay: number) => {
      if (reduced() || document.hidden || element.contains(document.activeElement)) return;
      // What a jump (Back, a restored scroll position) has already put on screen stays as it is.
      if (element.getBoundingClientRect().top < window.innerHeight - 48) return;
      motion.play(element, [{ opacity: 0, translate: `0 ${shift + 6}px` }, { opacity: 1, translate: "0 0px" }], { duration, delay, easing });
    };

    // A chapter's heading, then its rows and plaques as a cascade.
    const units: HTMLElement[][] = [];
    for (const section of root.querySelectorAll<HTMLElement>("section[aria-labelledby]")) {
      if (section.firstElementChild instanceof HTMLElement) units.push([section.firstElementChild]);
    }
    for (const group of root.querySelectorAll<HTMLElement>("[data-home-cascade]")) {
      units.push(Array.from(group.children).filter((child): child is HTMLElement => child instanceof HTMLElement));
    }
    for (const element of root.querySelectorAll<HTMLElement>("[data-home-reveal]")) units.push([element]);

    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting || !(entry.target instanceof HTMLElement)) continue;
        observer.unobserve(entry.target);
        const unit = units.find(unit => unit[0] === entry.target);
        const step = unit && unit.length > 6 ? stagger / 2 : stagger;
        unit?.forEach((element, index) => rise(element, Math.min(index * step, 360)));
      }
      // The margin starts an arrival just under the fold, before its first line is in view.
    }, { rootMargin: "0px 0px 24px 0px" });
    for (const unit of units) {
      // In view when the page lands: it is part of the first screen and stays put.
      if (unit[0] && unit[0].getBoundingClientRect().top >= window.innerHeight) observer.observe(unit[0]);
    }

    // Pictures that load after the page fade in instead of popping.
    for (const image of root.querySelectorAll<HTMLImageElement>('img[loading="lazy"]')) {
      if (image.complete) continue;
      const loaded = () => { if (!disposed && !reduced()) motion.play(image, [{ opacity: 0 }, { opacity: 1 }], { duration: duration / 2, easing: "ease-out" }); };
      image.addEventListener("load", loaded, { once: true });
      cleanups.push(() => image.removeEventListener("load", loaded));
    }

    return () => {
      disposed = true;
      observer.disconnect();
      cleanups.forEach(cleanup => cleanup());
      motion.stop();
    };
  }, []);

  return null;
}
