"use client";

import { useEffect, useState, type RefObject } from "react";

/** Full screen is drawn by the stage (fixed over the page); the browser's own full screen comes with it where there is one. */
export function useFullScreen(stage: RefObject<HTMLElement | null>) {
  const [full, setFull] = useState(false);
  useEffect(() => {
    const exit = () => { if (!document.fullscreenElement) setFull(false); };
    document.addEventListener("fullscreenchange", exit);
    return () => document.removeEventListener("fullscreenchange", exit);
  }, []);
  const toggle = () => {
    const el = stage.current;
    setFull(!full);
    if (full) { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
    else if (el?.requestFullscreen && !/iPhone|iPad/.test(navigator.userAgent)) el.requestFullscreen().catch(() => {});
  };
  return { full, setFull, toggle };
}
