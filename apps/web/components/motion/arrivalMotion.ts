import { lessMotion, subscribeSiteMotion } from "@gildra/atlas-ui/motionPreference";

function milliseconds(value: string, fallback: number) {
  const match = /^(\d*\.?\d+)\s*(ms|s)$/.exec(value.trim());
  return match ? Number(match[1]) * (match[2] === "s" ? 1000 : 1) : fallback;
}

export const canArrive = () => typeof IntersectionObserver !== "undefined" && typeof HTMLElement.prototype.animate === "function";

/**
 * What every scroll arrival shares (the atlas pages, the home page, the Forever section): the tempo of
 * the theme's tokens, the reader's wish for less motion, and animations that stop with the page.
 * Nothing here hides content: a failed animation leaves it as the server sent it.
 */
export function arrivalMotion(root: HTMLElement) {
  const preferences = ["(prefers-reduced-motion: reduce)", "(prefers-reduced-transparency: reduce)", "(forced-colors: active)"].map((query) => window.matchMedia(query));
  const reduced = () => lessMotion() || preferences.some((query) => query.matches) || !!root.closest('[data-ui-motion="reduce"], [data-transparency="reduced"]');
  const style = getComputedStyle(root);
  const token = (name: string) => style.getPropertyValue(name).trim();
  const running = new Set<Animation>();
  const cancel = () => { for (const animation of [...running]) animation.cancel(); };
  const stopIfReduced = () => { if (reduced()) cancel(); };
  const unsubscribe = subscribeSiteMotion(stopIfReduced);
  preferences.forEach((query) => query.addEventListener("change", stopIfReduced));

  const easing = token("--atlas-ease") || "ease-out";
  return {
    reduced,
    easing,
    spring: token("--ui-spring-smooth"),
    duration: milliseconds(token("--atlas-duration-enter"), 450),
    reveal: milliseconds(token("--atlas-duration-slow"), 350),
    stagger: milliseconds(token("--atlas-stagger"), 60),
    shift: Number.parseFloat(token("--atlas-reveal-shift")) || 14,
    play(element: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
      try {
        const animation = element.animate(frames, { easing, fill: "backwards", ...options });
        running.add(animation);
        const done = () => running.delete(animation);
        animation.onfinish = done;
        animation.oncancel = done;
      } catch {
        // Unsupported animation details leave the content as the server sent it.
      }
    },
    stop() {
      unsubscribe();
      preferences.forEach((query) => query.removeEventListener("change", stopIfReduced));
      cancel();
    },
  };
}

/** A link to a chapter of the same page (`selector`) glides to it; `data-<mark>` lets the chapter's sign answer. */
export function glideToChapters(root: HTMLElement, { selector, mark, reduced, duration }: { selector: string; mark: string; reduced: () => boolean; duration: number }) {
  let disposed = false;
  const glide = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>(selector) : null;
    const target = link && root.contains(link) ? document.getElementById(decodeURIComponent(link.hash.slice(1))) : null;
    if (!link || !target) return;
    event.preventDefault();
    const still = reduced();
    target.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
    history.pushState(null, "", link.hash);
    if (still) return;
    target.removeAttribute(mark);
    const settle = () => { if (!disposed) target.setAttribute(mark, ""); };
    if ("onscrollend" in window) window.addEventListener("scrollend", settle, { once: true });
    else setTimeout(settle, duration);
  };
  root.addEventListener("click", glide);
  return () => {
    disposed = true;
    root.removeEventListener("click", glide);
    root.querySelectorAll(`[${mark}]`).forEach((element) => element.removeAttribute(mark));
  };
}
