import type { MouseEvent } from "react";

/** Where the bar has its tab row and menus; below it, the sheet holds every section. */
export const WIDE = "(min-width: 1180px)";
export const wide = () => window.matchMedia(WIDE).matches;

/** How long a closed menu or sheet stays for its exit animation (130 ms; a frame or two to spare). */
export const EXIT_MS = 170;

/** A click that opens the page here, not in another tab. */
export const plainClick = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** Where an arrow, Home or End moves the focus from item `at` of `count`; the ends meet. */
export function nextStop(key: string, at: number, count: number) {
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return (at + (key === "ArrowDown" || key === "ArrowRight" ? 1 : -1) + count) % count;
}

/** Runs the tasks one per idle slice; while the reader is typing they wait. */
export function warmWhenIdle(queue: (() => void)[], timeout = 6000) {
  let handle: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const schedule = () => {
    if (!queue.length) return;
    if (window.requestIdleCallback) handle = window.requestIdleCallback(run, { timeout });
    else timer = setTimeout(run, 2000);
  };
  const run = () => {
    if (document.activeElement?.matches("input, textarea, [contenteditable=true]")) {
      document.addEventListener("focusout", schedule, { once: true });
      return;
    }
    queue.shift()?.();
    schedule();
  };
  schedule();
  return () => {
    document.removeEventListener("focusout", schedule);
    if (handle !== undefined) window.cancelIdleCallback(handle);
    clearTimeout(timer);
  };
}
