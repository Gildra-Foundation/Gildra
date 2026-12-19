"use client";

import { useEffect, useRef, type RefObject } from "react";
import styles from "../worldMapViewer.module.css";

// Group layout reads before the transform write. A label can also change
// under a stationary pointer when the camera settles.
function position(el: HTMLElement, box: HTMLElement, clientX: number, clientY: number) {
  const rect = el.getBoundingClientRect();
  const left = clientX - rect.left, top = clientY - rect.top;
  const w = box.offsetWidth, h = box.offsetHeight;
  const x = left + 18 + w > rect.width - 8 ? left - 14 - w : left + 18;
  const y = top + 22 + h > rect.height - 8 ? top - 12 - h : top + 22;
  box.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
}

/**
 * The name of the zone under the pointer, as the game shows it: a small
 * plaque that follows the cursor while the zone glows. Mouse and pen only.
 */
export function MapHoverName({ surface, name }: { surface: RefObject<HTMLElement | null>; name: string | null }) {
  const plaque = useRef<HTMLDivElement>(null);
  const last = useRef<[number, number] | null>(null);

  useEffect(() => {
    const el = surface.current;
    if (!el) return;
    // Hidden until the pointer moves over the art.
    plaque.current?.setAttribute("data-over", "");
    let frame = 0;
    const place = () => {
      frame = 0;
      const box = plaque.current, at = last.current;
      if (box && at) position(el, box, at[0], at[1]);
    };
    const leave = () => {
      last.current = null;
      plaque.current?.toggleAttribute("data-over", true);
    };
    const move = (event: PointerEvent) => {
      // Over a label or a panel the name is already on screen.
      if (event.pointerType === "touch" || (event.target as HTMLElement | null)?.closest?.("[data-map-ui]")) {
        leave();
        return;
      }
      if (!last.current) {
        plaque.current?.removeAttribute("data-over");
        last.current = [event.clientX, event.clientY];
      } else {
        last.current[0] = event.clientX;
        last.current[1] = event.clientY;
      }
      if (!frame) frame = requestAnimationFrame(place);
    };
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", leave);
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); if (frame) cancelAnimationFrame(frame); };
  }, [surface]);

  useEffect(() => {
    if (name && surface.current && plaque.current && last.current) {
      position(surface.current, plaque.current, last.current[0], last.current[1]);
    }
  }, [name, surface]);

  return (
    <div ref={plaque} className={styles.hoverName} aria-hidden="true" data-shown={name ? "" : undefined}>
      {name}
    </div>
  );
}
