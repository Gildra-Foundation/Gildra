"use client";

import { useLayoutEffect, useRef, type ComponentPropsWithoutRef, type RefObject } from "react";
import { glide } from "./motion";

/** A row that scrolls sideways on a phone opens with its chosen option in sight. */
function reveal(row: HTMLElement | null, now: Element | null) {
  if (!row || !now || row.scrollWidth <= row.clientWidth) return;
  const box = row.getBoundingClientRect(), option = now.getBoundingClientRect();
  if (option.left < box.left || option.right > box.right) row.scrollLeft += option.left + option.width / 2 - (box.left + box.width / 2);
}

/**
 * Lets the mark of a switch slide to the new choice. `list` holds the options, `mark` is the selector of the
 * chosen one, whose `::before` draws the mark. The first render stays still; a list that is not shown, too.
 */
export function useGlide(list: RefObject<HTMLElement | null>, mark: string) {
  const last = useRef<Element | null>(null);
  // Every render: the choice may come from the address, a prop or a refreshed server page.
  useLayoutEffect(() => {
    const now = list.current?.querySelector(mark) ?? null;
    const from = last.current;
    last.current = now;
    if (now !== from) reveal(list.current, now);
    if (now && from && now !== from && from.isConnected) glide(now, from);
  });
}

/** A switch of your own whose mark slides to the new choice. Draw the mark as the `::before` of the chosen option; `AtlasTabs` and `AtlasSegmented` have theirs already. */
export function AtlasGlide({ as: Element = "nav", mark = "[aria-current]", ...props }: ComponentPropsWithoutRef<"nav"> & {
  /** `nav` for links, `div` for buttons. */
  as?: "nav" | "div" | "ul";
  /** Selector of the chosen option. */
  mark?: string;
}) {
  const list = useRef<HTMLElement>(null);
  useGlide(list, mark);
  return <Element {...props} ref={list as RefObject<HTMLDivElement & HTMLUListElement>} />;
}
