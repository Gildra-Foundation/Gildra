import { startTransition, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent, type RefObject } from "react";
import { lessMotion } from "@gildra/atlas-ui/motionPreference";
import { EXIT_MS, plainClick, warmWhenIdle, wide } from "./barMode";

/** The sheet starts at the bar's lower edge. */
const placeSheet = (header: HTMLElement | null) => {
  header?.style.setProperty("--sheet-top", `${Math.max(0, Math.round(header.getBoundingClientRect().bottom))}px`);
};

type CloseWatcherLike = { onclose: (() => void) | null; destroy: () => void };
type CloseWatcherWindow = Window & { CloseWatcher?: new () => CloseWatcherLike };

/** The visible focusable controls inside an element, in order. */
const focusables = (host: Element | null) => [...(host?.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input, [tabindex]:not([tabindex='-1'])") ?? [])]
  .filter(element => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden");

/**
 * The state of the menu sheet. Below 1180 px: every section in one sheet under the bar — search and the game
 * versions on top, the sections as large rows that unfold, the account and the
 * language at the foot (phones; tablets keep those in the bar). The section rows
 * are the tab row's own markup, already in the page; the sheet only shows them.
 * While it is open the page under it holds still, focus stays in the bar and the
 * sheet, and Escape (or the system back gesture, where the browser has
 * CloseWatcher) closes it.
 */
export function useMenuSheet(path: string, bar: RefObject<HTMLElement | null>) {
  const [openOn, setOpenOn] = useState<string | null>(null);
  // The sheet's own head and foot (and its rows' icons) mount when the page is idle,
  // or on the first reach for the button, so the tap only shows them.
  const [built, setBuilt] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const open = openOn === path;
  const sheet = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const exitTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const id = useId();

  const openRef = useRef(open);
  useLayoutEffect(() => { openRef.current = open; });
  const close = useCallback((focusTrigger = false) => {
    if (!openRef.current) return;
    if (!lessMotion()) {
      setLeaving(true);
      clearTimeout(exitTimer.current);
      exitTimer.current = setTimeout(() => setLeaving(false), EXIT_MS);
    }
    setOpenOn(null);
    if (focusTrigger) trigger.current?.focus();
  }, []);
  const toggle = () => {
    if (open) { close(); return; }
    setBuilt(true);
    placeSheet(bar.current);
    setLeaving(false);
    setOpenOn(path);
  };
  const prepare = () => setBuilt(true);

  useEffect(() => {
    if (built || wide()) return;
    return warmWhenIdle([() => startTransition(() => setBuilt(true))], 4000);
  }, [built]);

  useEffect(() => () => clearTimeout(exitTimer.current), []);

  // A link in the sheet closes it (a modified click opens a tab and leaves it open).
  const navigate = useCallback((event: MouseEvent<HTMLAnchorElement>) => {
    if (plainClick(event)) close();
  }, [close]);

  useEffect(() => {
    if (!open) return;
    const host = sheet.current;
    // Focus moves into the sheet: its first control that takes it (the search field on phones, the
    // first section on tablets), without measuring every control of the sheet on the tap.
    for (const target of host?.querySelectorAll<HTMLElement>("[data-sheet-first], nav li > :is(a, button)") ?? []) {
      target.focus({ preventScroll: true });
      if (document.activeElement === target) break;
    }
    const header = bar.current;
    // The page under the sheet stays put: the sheet contains its own scroll
    // (overscroll-behavior) and a drag anywhere else is held. No overflow lock
    // on <html>: that relaid the whole page out on the tap.
    const hold = (event: Event) => {
      const target = event.target instanceof Node ? event.target : null;
      const scroller = host?.querySelector<HTMLElement>("[data-sheet-scroll]");
      if (!target || !scroller?.contains(target) || scroller.scrollHeight <= scroller.clientHeight) event.preventDefault();
    };
    const outside = (event: globalThis.PointerEvent) => {
      if (event.target instanceof Node && !header?.contains(event.target)) close();
    };
    const resize = () => { if (wide()) close(); else placeSheet(header); };
    // Escape anywhere closes it; Tab and Shift+Tab stay inside the bar and the sheet.
    const keys = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); close(true); return; }
      if (event.key !== "Tab") return;
      const stops = focusables(header);
      if (!stops.length) return;
      const at = stops.indexOf(document.activeElement as HTMLElement);
      if (event.shiftKey && at <= 0) { event.preventDefault(); stops.at(-1)?.focus(); }
      else if (!event.shiftKey && (at === stops.length - 1 || at < 0)) { event.preventDefault(); stops[0]?.focus(); }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("touchmove", hold, { passive: false });
    document.addEventListener("wheel", hold, { passive: false });
    document.addEventListener("keydown", keys);
    window.addEventListener("resize", resize);
    // The system back gesture closes the sheet, not the page (Chromium's CloseWatcher; elsewhere Escape).
    const Watcher = (window as CloseWatcherWindow).CloseWatcher;
    let watcher: CloseWatcherLike | null = null;
    try { watcher = Watcher ? new Watcher() : null; } catch { watcher = null; }
    if (watcher) watcher.onclose = () => close(true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("touchmove", hold);
      document.removeEventListener("wheel", hold);
      document.removeEventListener("keydown", keys);
      window.removeEventListener("resize", resize);
      watcher?.destroy();
    };
  }, [open, close, bar]);

  const state: "open" | "closing" | "closed" = open ? "open" : leaving ? "closing" : "closed";
  useEffect(() => { bar.current?.toggleAttribute("data-sheet-open", state !== "closed"); }, [state, bar]);
  return { sheetRef: sheet, triggerRef: trigger, sheet: { id, open, state, built, toggle, prepare, close, navigate } };
}

export type Sheet = ReturnType<typeof useMenuSheet>["sheet"];
