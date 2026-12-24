"use client";

import { useEffect, useState } from "react";

/** 3D starts by itself unless the visitor saves data or is on a 2G/3G link. */
function startsByItself() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !connection?.saveData && !/(^|-)(2g|3g)$/.test(connection?.effectiveType ?? "");
}

/** Run once the page has loaded and the main thread is idle (at most 2 s after load). */
function afterLoadIdle(run: () => void) {
  let idle = 0, timer = 0, done = false;
  const go = () => { if (!done) { done = true; run(); } };
  const schedule = () => {
    const requestIdle = window.requestIdleCallback as typeof window.requestIdleCallback | undefined; // Safari < 18
    if (requestIdle) idle = requestIdle.call(window, go, { timeout: 2000 });
    else timer = window.setTimeout(go, 300);
  };
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
  return () => {
    done = true;
    window.removeEventListener("load", schedule);
    if (idle) window.cancelIdleCallback(idle);
    if (timer) window.clearTimeout(timer);
  };
}

/**
 * When the 3D model may load. The model (a 0.8 MB third-party viewer and its WebGL start) waits until the page has
 * loaded and the main thread is idle: hydration, the poster and the first taps go first.
 */
export function useStageStart() {
  const [start, setStart] = useState<"waiting" | "manual" | "requested">("waiting");
  useEffect(() => {
    if (startsByItself()) return afterLoadIdle(() => setStart("requested"));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- known only in the browser, after hydration
    setStart("manual");
  }, []);
  return { requested: start === "requested", manual: start === "manual", request: () => setStart("requested") };
}
