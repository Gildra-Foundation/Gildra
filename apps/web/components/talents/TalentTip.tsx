"use client";

import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";
import tooltipStyles from "@/components/wow/audit/warcraftTooltip.module.css";
import { placeTooltip } from "@/lib/talentTooltipPlacement";

export type TalentTipHandle = { show: (nodeId: string, anchor: HTMLElement) => void; hide: () => void };

type Props = Omit<ComponentProps<"div">, "ref"> & {
  ref: Ref<TalentTipHandle>;
  render: (nodeId: string) => ReactNode;
  /** Where the tooltip stands by its node. */
  place?: typeof placeTooltip;
};

/** The one tooltip of all trees (portal on <body>, the site tooltip surface). Hover/focus only move it. */
export function TalentTip({ ref, render, place: placeBy = placeTooltip, className, ...rest }: Props) {
  const [tip, setTip] = useState<{ id: string; anchor: HTMLElement } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => ({
    show: (id, anchor) => setTip((current) => current?.id === id && current.anchor === anchor ? current : { id, anchor }),
    hide: () => setTip(null),
  }), []);
  useLayoutEffect(() => {
    const element = box.current;
    if (!tip || !element) return;
    const place = () => {
      if (!tip.anchor.isConnected) { element.style.visibility = "hidden"; return; }
      const spot = placeBy(tip.anchor.getBoundingClientRect(), element.offsetWidth, element.offsetHeight, { width: document.documentElement.clientWidth, height: window.innerHeight });
      element.style.translate = `${Math.round(spot.x)}px ${Math.round(spot.y)}px`;
      element.style.visibility = "visible";
    };
    place();
    // A description that arrives later changes the height: place it again.
    const observer = new ResizeObserver(place);
    observer.observe(element);
    return () => observer.disconnect();
  });
  const open = Boolean(tip);
  useEffect(() => {
    if (!open) return;
    let frame = 0;
    // The tooltip follows its node while the page scrolls (also the scroll a keyboard focus causes).
    const follow = () => { if (!frame) frame = window.requestAnimationFrame(() => { frame = 0; setTip((current) => current ? { ...current } : current); }); };
    const close = () => setTip(null);
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    window.addEventListener("scroll", follow, { capture: true, passive: true });
    window.addEventListener("resize", close);
    window.addEventListener("keydown", onKey);
    return () => { window.cancelAnimationFrame(frame); window.removeEventListener("scroll", follow, true); window.removeEventListener("resize", close); window.removeEventListener("keydown", onKey); };
  }, [open]);
  if (!tip || typeof document === "undefined") return null;
  const content = render(tip.id);
  return content ? createPortal(<div ref={box} {...rest} role="tooltip" className={`${tooltipStyles.tooltip} ${className}`} style={{ visibility: "hidden" }}>{content}</div>, document.body) : null;
}
