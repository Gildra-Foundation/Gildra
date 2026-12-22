"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { preconnect } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { isBookPagePath, isCharacterAuthRedirect, routeTransitionKind } from "./routeTransitionPolicy";
import { RouteThemeController } from "./RouteThemeController";
import { crossFadePainting, holdPainting, settlePage, type HeldPainting } from "./pageHandOver";
import styles from "./routeTransition.module.css";

/**
 * Persistent navigation shell. A click navigates at once and the next page
 * replaces the old one in one frame: no effect stands between the reader and
 * the content. The change itself is soft (pageHandOver.ts): the old painting
 * fades out over the new one and the content settles. While a page is on its way, a thin line runs over the top bar
 * after 150 ms. Link intent (hover, press, focus) prefetches the route, plain
 * anchors navigate inside the app, and back/forward land on their old place.
 */
type RouteState = "idle" | "leaving" | "loading";

/** Give up on a navigation that never commits (aborted, offline). */
const WATCHDOG_MS = 12000;
// In development, prefetching a route can make Next compile it before the
// user navigates there. Keep that CPU work out of the active page interaction.
// Literal NODE_ENV: the bundler inlines it in the browser (see routePrefetch in lib/flags.ts).
const routePrefetchEnabled = process.env.NODE_ENV !== "development";

/**
 * Back and forward land on the remembered position at once. The document scrolls smoothly
 * (app/styles/base.css), so the returning page first showed its top and rode down to the place
 * the reader had left about a second later. The reader's next action brings smooth scrolling back.
 */
const SCROLL_RELEASE = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
function holdInstantScroll() {
  const root = document.documentElement;
  root.style.scrollBehavior = "auto";
  const release = () => {
    root.style.scrollBehavior = "";
    for (const type of SCROLL_RELEASE) window.removeEventListener(type, release, true);
  };
  for (const type of SCROLL_RELEASE) window.addEventListener(type, release, { capture: true, passive: true });
}

function destinationFromTarget(target: EventTarget | null, includeOptOut = false) {
  if (!(target instanceof Element)) return null;
  const anchor = target.closest<HTMLAnchorElement>("a[href]");
  if (!anchor || (anchor.target && anchor.target !== "_self") || anchor.hasAttribute("download")
    || anchor.getAttribute("aria-disabled") === "true" || anchor.closest("[inert]")
    || (!includeOptOut && anchor.hasAttribute("data-no-book-transition")) || anchor.rel.split(/\s+/).includes("external")) return null;
  const destination = new URL(anchor.href, window.location.href);
  if (destination.origin !== window.location.origin || !/^https?:$/.test(destination.protocol)
    || !isBookPagePath(destination.pathname)) return null;
  return destination;
}

function explicitDestinationFromTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) return null;
  const control = target.closest<HTMLElement>("[data-book-navigation-target]");
  const href = control?.dataset.bookNavigationTarget;
  if (!href) return null;
  const destination = new URL(href, window.location.href);
  if (destination.origin !== window.location.origin || !isBookPagePath(destination.pathname)) return null;
  return destination;
}

function clickDestination(event: MouseEvent, includeOptOut = false) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  return destinationFromTarget(event.target, includeOptOut);
}

/** One shell survives App Router navigation. Page content never gets an artificial remount key. */
export function RouteTransitionRuntime({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const routePath = pathname.replace(/^\/ru(?=\/|$)/, "") || "/";
  if (/^\/wow\/mythic\/[^/]+\/?$/.test(routePath) || /^\/wow\/mythic-plus\/[^/]+\/[^/]+\/?$/.test(routePath)) {
    preconnect("https://render.worldofwarcraft.com");
  }
  const router = useRouter();
  const frameRef = useRef<HTMLDivElement>(null);
  const committedPath = useRef(pathname);
  const expectedPath = useRef(pathname);
  const quietPath = useRef<string | null>(null);
  const held = useRef<HeldPainting | null>(null);
  const returning = useRef(false);
  const watchdog = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [state, setState] = useState<RouteState>("idle");

  const settle = useCallback(() => {
    clearTimeout(watchdog.current);
    held.current = null;
    setState("idle");
  }, []);

  /** A loading.tsx skeleton marked data-book-route-loading commits first; the line runs on until the real page is in. */
  const enterWhenLoaded = useCallback(() => {
    const frame = frameRef.current;
    if (!frame) return;
    // A page without a painting (a bare skeleton) leaves the held one to the page that follows.
    if (crossFadePainting(frame, held.current)) held.current = null;
    if (!returning.current) settlePage(frame);
    if (frame.querySelector("[data-book-route-loading]")) setState("loading");
    else settle();
  }, [settle]);

  const begin = useCallback((destination: string, back = false) => {
    if (routeTransitionKind(committedPath.current, destination) === "still") {
      expectedPath.current = committedPath.current;
      settle();
      return;
    }
    expectedPath.current = destination;
    quietPath.current = null;
    returning.current = back;
    held.current = frameRef.current ? holdPainting(frameRef.current) : null;
    setState("leaving");
    clearTimeout(watchdog.current);
    watchdog.current = setTimeout(settle, WATCHDOG_MS);
  }, [settle]);

  useEffect(() => {
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") settle(); };
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("keydown", escape);
      clearTimeout(watchdog.current);
    };
  }, [settle]);

  // Skeleton → page: the loading marker disappears from the frame.
  useEffect(() => {
    if (state !== "loading" || !frameRef.current) return;
    const observer = new MutationObserver(() => {
      if (!frameRef.current?.querySelector("[data-book-route-loading]")) enterWhenLoaded();
    });
    observer.observe(frameRef.current, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-book-route-loading"] });
    return () => observer.disconnect();
  }, [state, enterWhenLoaded]);

  useLayoutEffect(() => {
    if (pathname === committedPath.current) return;
    const from = committedPath.current;
    committedPath.current = pathname;
    if (isCharacterAuthRedirect(from, pathname) && expectedPath.current === from) {
      // A protected character page resolved through the sign-in redirect: same turn.
      expectedPath.current = pathname;
      enterWhenLoaded();
      return;
    }
    expectedPath.current = pathname;
    if (quietPath.current === pathname) {
      quietPath.current = null;
      settle();
      return;
    }
    // Router.push/replace and history also land here; language switches stay still.
    if (routeTransitionKind(from, pathname) === "still") { settle(); return; }
    enterWhenLoaded();
  }, [pathname, enterWhenLoaded, settle]);

  useEffect(() => {
    const capture = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const destination = clickDestination(event, true) ?? explicitDestinationFromTarget(event.target);
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (destination && anchor?.hasAttribute("data-no-book-transition")) {
        // Remember the intent so the eventual App Router commit stays quiet too.
        expectedPath.current = destination.pathname;
        quietPath.current = destination.pathname;
        settle();
      } else if (destination && destination.pathname + destination.search !== window.location.pathname + window.location.search) {
        begin(destination.pathname);
      }
    };
    const navigateAnchor = (event: MouseEvent) => {
      if (event.defaultPrevented) return; // Next Link and local handlers already own navigation.
      const destination = clickDestination(event, true);
      if (!destination || (destination.pathname === window.location.pathname && destination.search === window.location.search)) return;
      event.preventDefault();
      router.push(destination.pathname + destination.search + destination.hash);
    };
    const history = () => {
      holdInstantScroll();
      begin(window.location.pathname, true);
    };
    let prefetchTimer: ReturnType<typeof setTimeout> | undefined;
    const warm = (event: PointerEvent | FocusEvent) => {
      const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (event instanceof PointerEvent && anchor && event.relatedTarget instanceof Node && anchor.contains(event.relatedTarget)) return;
      const destination = destinationFromTarget(event.target);
      if (!destination || routeTransitionKind(committedPath.current, destination.pathname) === "still") return;
      clearTimeout(prefetchTimer);
      prefetchTimer = setTimeout(() => {
        router.prefetch(destination.pathname + destination.search);
      }, event.type === "focusin" ? 0 : 100);
    };
    // A finger has no hover: the press itself is the intent. It lands 50–150 ms
    // before the click, which the route's data spends in flight instead of waiting.
    const warmOnPress = (event: PointerEvent) => {
      if (event.pointerType === "mouse" || event.button !== 0) return;
      const destination = destinationFromTarget(event.target);
      if (!destination || routeTransitionKind(committedPath.current, destination.pathname) === "still") return;
      router.prefetch(destination.pathname + destination.search);
    };
    const cancelWarm = (event: PointerEvent) => {
      const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (anchor && event.relatedTarget instanceof Node && anchor.contains(event.relatedTarget)) return;
      clearTimeout(prefetchTimer);
    };
    document.addEventListener("click", capture, true);
    window.addEventListener("popstate", history);
    // Intent prefetch still matters for menu links that opt out of Next Link's automatic prefetch.
    if (routePrefetchEnabled) {
      document.addEventListener("pointerover", warm, true);
      document.addEventListener("pointerout", cancelWarm, true);
      document.addEventListener("focusin", warm, true);
      document.addEventListener("pointerdown", warmOnPress, { capture: true, passive: true });
    }
    document.addEventListener("click", navigateAnchor);
    // Hydrated and intercepting: browser QA waits for this marker before clicking.
    const frame = frameRef.current;
    if (frame) frame.dataset.routeReady = "";
    return () => {
      if (frame) delete frame.dataset.routeReady;
      document.removeEventListener("click", capture, true);
      window.removeEventListener("popstate", history);
      if (routePrefetchEnabled) {
        document.removeEventListener("pointerover", warm, true);
        document.removeEventListener("pointerout", cancelWarm, true);
        document.removeEventListener("focusin", warm, true);
        document.removeEventListener("pointerdown", warmOnPress, true);
      }
      document.removeEventListener("click", navigateAnchor);
      clearTimeout(prefetchTimer);
    };
  }, [begin, router, settle]);

  const active = state !== "idle";
  return <div className={styles.system} data-book-navigation={active ? "turn" : "idle"} data-route-state={state} data-cookie-notice-space>
    <RouteThemeController />
    <span className={styles.progress} aria-hidden="true" />
    <div className={styles.frame} ref={frameRef} data-book-route-frame data-route-state={state} aria-busy={active || undefined} data-cookie-notice-space>
      {children}
    </div>
  </div>;
}
