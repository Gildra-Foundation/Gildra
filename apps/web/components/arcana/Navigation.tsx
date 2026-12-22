"use client";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import s from "./navigation.module.css";

// Only a committed section change should move the selection. Hover and focus
// have separate styles, so a touch or keyboard preview cannot steal the marker.
function placeMarker(nav: HTMLElement, animate: boolean) {
  const link = nav.querySelector<HTMLElement>("a[aria-current]");
  const marker = nav.querySelector<HTMLElement>("[data-marker]");
  if (!link || !marker) return;

  const box = link.getBoundingClientRect();
  const origin = nav.getBoundingClientRect();
  const x = box.left - origin.left - nav.clientLeft;
  const y = box.top - origin.top - nav.clientTop;
  marker.dataset.marker = animate && marker.style.transform ? "moving" : "rest";
  marker.style.transform = `translate3d(${x}px,${y}px,0)`;
  marker.style.width = box.width + "px";
  marker.style.height = box.height + "px";
}

export function Navigation({children,active,label,versions=false}:{children:ReactNode;active:string;label:string;versions?:boolean}) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    // ResizeObserver places the initial marker before paint, after layout.
    // Only an existing marker needs a synchronous animated move.
    if (ref.current?.querySelector<HTMLElement>("[data-marker]")?.style.transform) {
      placeMarker(ref.current, true);
    }
  }, [active]);

  useLayoutEffect(() => {
    const nav = ref.current;
    if (!nav) return;
    // Snap on font changes, rotation and breakpoints, never animate from the old layout.
    const observer = new ResizeObserver(() => placeMarker(nav, false));
    observer.observe(nav);
    nav.querySelectorAll("a").forEach(link => observer.observe(link));
    return () => observer.disconnect();
  }, []);

  return <nav ref={ref} aria-label={label} className={versions?s.versions:s.nav} data-account-sections={versions?undefined:""}>
    <span aria-hidden data-marker="rest" className={s.marker}/>
    {children}
  </nav>;
}
