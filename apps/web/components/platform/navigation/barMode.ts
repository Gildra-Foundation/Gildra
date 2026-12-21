/** Where the bar has its tab row and menus; below it, the sheet holds every section. */
export const WIDE = "(min-width: 1180px)";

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
