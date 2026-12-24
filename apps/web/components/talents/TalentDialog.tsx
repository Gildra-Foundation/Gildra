"use client";

import { useEffect, useEffectEvent, useRef, type ComponentProps, type ReactNode } from "react";
import { X } from "lucide-react";
import panels from "./talentPanels.module.css";

type Props = ComponentProps<"div"> & {
  titleId: string;
  heading: string;
  closeLabel: string;
  onClose: () => void;
  /** Selector of the field that takes the focus. */
  focus: string;
  /** Keys of the dialog's own list; true when the key is dealt with. */
  onKey?: (key: string, dialog: HTMLElement) => boolean;
  children: ReactNode;
};

/** A dialog of the calculator, mounted while open: the page behind is inert, Tab stays inside, Escape closes. */
export function TalentDialog({ titleId, heading, closeLabel, onClose, focus, onKey, children, className, ...rest }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const dialog = box.current;
    if (!dialog) return;
    if (event.key === "Escape") { event.preventDefault(); onClose(); return; }
    if (onKey?.(event.key, dialog)) { event.preventDefault(); return; }
    if (event.key !== "Tab") return;
    const items = [...dialog.querySelectorAll<HTMLElement>("textarea,input,a[href],button:not([disabled])")];
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (event.shiftKey ? index > 0 : index !== items.length - 1) return;
    event.preventDefault();
    items.at(event.shiftKey ? -1 : 0)?.focus();
  });

  useEffect(() => {
    const dialog = box.current;
    const behind = [...dialog?.parentElement?.children ?? []].filter((element) => !element.hasAttribute("data-talent-layer"));
    behind.forEach((element) => element.setAttribute("inert", ""));
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const first = window.requestAnimationFrame(() => dialog?.querySelector<HTMLElement>(focus)?.focus());
    window.addEventListener("keydown", onKeyDown);
    return () => {
      behind.forEach((element) => element.removeAttribute("inert"));
      document.body.style.overflow = overflow;
      window.cancelAnimationFrame(first);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [focus]);

  return <>
    <div className={panels.backdrop} data-talent-layer="" aria-hidden="true" onClick={onClose} />
    <div {...rest} className={className ? `${panels.dialog} ${className}` : panels.dialog} data-talent-layer="" ref={box} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <header><h2 id={titleId}>{heading}</h2><button type="button" aria-label={closeLabel} onClick={onClose}><X aria-hidden="true" /></button></header>
      {children}
    </div>
  </>;
}
