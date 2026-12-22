/** Locale prefixes, trailing slashes and hub aliases share one page identity. */
export function bookPageIdentity(pathname: string) {
  const path = pathname.replace(/^\/ru(?=\/|$)/, "").replace(/\/+$/, "") || "/";
  return path === "/lairs" ? "/wow/lairs" : path;
}

/** Only a new page counts as a navigation; language, filters and anchors stay still. */
export function shouldTurnBook(fromPathname: string, toPathname: string) {
  return bookPageIdentity(fromPathname) !== bookPageIdentity(toPathname);
}

/** "still": the same page (language, filters, anchors); "page": another page is on its way. */
export type RouteTransitionKind = "still" | "page";

export function routeTransitionKind(fromPathname: string, toPathname: string): RouteTransitionKind {
  return shouldTurnBook(fromPathname, toPathname) ? "page" : "still";
}

/** A protected character route can resolve through an auth redirect after its
 *  pathname briefly commits. Treat that server redirect as the same turn. */
export function isCharacterAuthRedirect(fromPathname: string, toPathname: string) {
  const source = fromPathname.replace(/^\/ru(?=\/|$)/, "");
  const destination = toPathname.replace(/^\/ru(?=\/|$)/, "");
  return /^\/wow\/characters\/[^/]+\/?$/.test(source)
    && /^\/login\/?$/.test(destination);
}

export function isBookPagePath(pathname: string) {
  return !/^\/(?:api|v1|_next|assets)(?:\/|$)/.test(pathname)
    && !/\.(?:pdf|zip|csv|json|xml|png|jpe?g|webp|svg|mp4|mp3)$/i.test(pathname);
}

export function bookLocale(pathname: string): "ru" | "en" {
  return /^\/ru(?:\/|$)/.test(pathname) ? "ru" : "en";
}
