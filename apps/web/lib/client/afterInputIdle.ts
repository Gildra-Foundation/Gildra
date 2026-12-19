// An idle slot during hydration can be immediately followed by a keystroke.
// Leave the first interaction free and reset the quiet period on edits.
// A deadline keeps background work from starving during long sessions.
export function afterInputIdle(start: () => void, delay: number) {
  const deadline = performance.now() + 12000;
  let timer: number | undefined;
  let idle: number | undefined;

  function clear() {
    window.clearTimeout(timer);
    if (idle !== undefined) window.cancelIdleCallback(idle);
    idle = undefined;
  }
  function cancel() {
    clear();
    document.removeEventListener("focusin", schedule, { capture: true });
    document.removeEventListener("input", schedule, { capture: true });
  }
  function run() {
    cancel();
    start();
  }
  function schedule() {
    clear();
    timer = window.setTimeout(() => {
      if (!window.requestIdleCallback || performance.now() >= deadline) run();
      else idle = window.requestIdleCallback(run, { timeout: 1000 });
    }, Math.min(delay, Math.max(0, deadline - performance.now())));
  }
  document.addEventListener("focusin", schedule, { capture: true });
  document.addEventListener("input", schedule, { capture: true });
  schedule();
  return cancel;
}
