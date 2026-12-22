"use client";

import { lessMotion } from "./motionPreference";
import { ATLAS_DURATION, ATLAS_EASE } from "./motionTokens";

/**
 * The two movements of the atlas, one tempo for the whole site:
 *
 * - `settle`: content that has just been put in place brightens and rises a few
 *   pixels (a new page, the panel of a tab, a filtered list);
 * - `glide`: the mark of a switch slides from the old choice to the new one
 *   (game versions, sections, tabs, segments).
 *
 * Both run on elements already in their final place and touch only opacity and
 * transform, so the compositor plays them while the page is still busy, and
 * nothing is left behind if they never run. Neither runs with less motion.
 */
const SETTLE = "atlas-settle";
const GLIDE = "atlas-glide";
/** The most content is moved by, px. */
const RISE = 8;
/** Where content starts from: readable in its very first frame, however long a busy page holds it. */
const DIM = 0.4;

export function motionAllowed(element: Element) {
  return typeof (element as HTMLElement).animate === "function" && !lessMotion() && !element.closest('[data-ui-motion="reduce"]');
}

const stop = (element: Element, id: string) => {
  for (const animation of element.getAnimations({ subtree: false })) if (animation.id === id) animation.cancel();
};

/**
 * Plays the arrival of `element`, whose new content is already in the document (call from a layout effect).
 * `direction`: −1 / 1, the content comes from the left / right (an option further along); 0, it rises; null, it only brightens.
 */
export function settle(element: Element, { direction = 0, duration = ATLAS_DURATION }: { direction?: number | null; duration?: number } = {}) {
  if (!motionAllowed(element)) return;
  stop(element, SETTLE);
  const still = direction === null;
  const from = direction ? `${Math.sign(direction) * RISE}px 0` : `0 ${RISE}px`;
  const animation = element.animate(
    still ? [{ opacity: DIM }, { opacity: 1 }] : [{ opacity: DIM, translate: from }, { opacity: 1, translate: "0 0" }],
    { duration, easing: ATLAS_EASE },
  );
  animation.id = SETTLE;
}

/** Step from one option to another in a list (for `direction`): −1, 0 or 1. */
export function stepBetween<T>(options: readonly T[], from: T, to: T) {
  const a = options.indexOf(from);
  const b = options.indexOf(to);
  return a < 0 || b < 0 ? 0 : Math.sign(b - a);
}

/**
 * Slides the mark of a switch from `from` to `to`. The mark is the `::before` of the chosen
 * option, already drawn in its new place: it starts over the old option and runs home.
 */
export function glide(to: Element, from: Element) {
  if (!motionAllowed(to)) return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  if (!a.width || !b.width || !a.height || !b.height) return;
  const animation = to.animate([
    { transformOrigin: "0 0", transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})` },
    { transformOrigin: "0 0", transform: "none" },
  ], { duration: ATLAS_DURATION, easing: ATLAS_EASE, pseudoElement: "::before" });
  animation.id = GLIDE;
}
