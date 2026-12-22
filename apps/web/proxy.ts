import { NextResponse, type NextRequest } from "next/server";
import { isHiddenForMvpPath } from "@/lib/mvp";
import { runtimeFlags } from "@/lib/flags";
import { getTalentSpecTheme } from "@/lib/talentSpecThemes";
import { unknownForeverRoute } from "@/lib/forever/routeGuard";
import { libraryRecordAddress, unknownLibraryDataset } from "@/lib/library/routeGuard";
import { CRAWLERS } from "@/lib/routes/crawlers";
import { cachedViewRewrite } from "@/lib/routes/cachedViews";

export async function proxy(request: NextRequest) {
  // Only the profile planner APIs are included by the API matcher below.
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return runtimeFlags().characterUpgrades
      ? NextResponse.next()
      : NextResponse.json({ error: "not_found" }, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  }
  const locale = request.nextUrl.pathname === "/ru" || request.nextUrl.pathname.startsWith("/ru/")
    ? "ru"
    : "en";

  // WoW-only MVP: pages hidden by lib/mvp.ts answer a real HTTP 404. Rewriting
  // to a path no route owns makes Next render the branded not-found page with
  // status 404; `notFound()` inside the page alone would stream a 200 (the root
  // loading.tsx has already flushed the shell). The locale prefix keeps the
  // Russian chrome on /ru/** URLs.
  // Dev galleries (/dev/blocks, /dev/atlas) exist only with GILDRA_DEV_GALLERY=1 in production.
  const devGalleryOff = !runtimeFlags().devGallery && /^\/dev(\/|$)/.test(request.nextUrl.pathname);
  const cachedView = cachedViewRewrite(request.nextUrl);
  const record = runtimeFlags().catalogPublic
    ? await libraryRecordAddress(request.nextUrl.pathname, request.nextUrl.searchParams.get("product"), CRAWLERS.test(request.headers.get("user-agent") ?? ""))
    : null;
  if (record && record !== "unknown") return staging(NextResponse.redirect(new URL(record, request.nextUrl.origin), 308));
  const response = devGalleryOff || record === "unknown" || isHiddenForMvpPath(request.nextUrl.pathname) || unknownTalentSpec(request.nextUrl.pathname) || await unknownForeverRoute(request.nextUrl.pathname)
    || (runtimeFlags().catalogPublic && await unknownLibraryDataset(request.nextUrl.pathname, request.nextUrl.searchParams.get("product"))) || cachedView === "direct"
    ? NextResponse.rewrite(Object.assign(request.nextUrl.clone(), { pathname: `${locale === "ru" ? "/ru" : ""}/_hidden-for-mvp/404` }))
    : cachedView
      ? NextResponse.rewrite(Object.assign(request.nextUrl.clone(), { pathname: cachedView }))
      : NextResponse.next();
  return staging(response);
}

/** Talent calculators exist only for the known specs; the talents loading.tsx would stream a 200 before notFound(). */
function unknownTalentSpec(pathname: string) {
  const match = /^(?:\/ru)?\/talents\/([^/]+)\/?$/.exec(pathname);
  return Boolean(match && !getTalentSpecTheme(match[1]));
}

/** Staging copy (GILDRA_STAGING=1): never indexed, and the page shows a badge (StagingBadge reads the cookie). */
function staging(response: NextResponse) {
  if (!runtimeFlags().staging) return response;
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.cookies.set("gildra-env", "staging", { path: "/", sameSite: "lax" });
  return response;
}

export const config = {
  matcher: [
    "/api/wow/:tool(auction-gear-plans|auction-shopping-list|gear-farm-plans|gear-candidates|gear-simulation)",
    "/((?!api|_next|monitoring|.*\\..*).*)",
  ],
};
