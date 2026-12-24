import type { Metadata } from "next";
import { SITE_ORIGIN } from "@/lib/seo/site";
import type { ReactNode } from "react";
import { Alegreya, Cinzel, Inter } from "next/font/google";
import { CookieNoticeGate } from "@/components/CookieNoticeGate";
import { PlausibleTracker } from "@/components/analytics/PlausibleTracker";
import { LazyWebVitals } from "@/components/analytics/LazyAnalytics";
import { StagingBadge } from "@/components/StagingBadge";
import { plausibleTracker } from "@/lib/analytics/plausible";
import { RouteTransitionGate } from "@/components/motion/RouteTransitionGate";
import { WorkspaceNavigator } from "@/components/platform/navigation/WorkspaceNavigator";
import { navigationPicks } from "@/components/platform/navigation/navigationPicks";
import { motionPreferenceScript } from "@/lib/client/motionPreference";
import { localeArrivalScript } from "@/components/platform/locale/localeArrivalScript";
import { AtlasValyroScope } from "@gildra/atlas-ui/AtlasValyroScope";
import { atlasRootAttributes, atlasBridgeClassName } from "@gildra/atlas-ui/atlasRoot";
import "./globals.css";

// The site has two root layouts — English (app/(site)/layout.tsx) and Russian
// (app/ru/layout.tsx) — so the server sends the right <html lang>. Both, and the
// 404 of unmatched URLs (app/global-not-found.tsx), render this one document.

// Variable Inter: one file per script covers every weight the UI uses.
const ui = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-ui",
  // Body text has a system fallback, so let critical CSS and the LCP image
  // use the initial connection before the shared UI font downloads.
  preload: false,
});

// Display serif of the inner atlas pages (--atlas-font-display). Alegreya has a
// full Cyrillic set, so Russian and English headings share one design instead
// of falling back to whatever Georgia substitute the device has.
const atlasDisplay = Alegreya({
  subsets: ["latin", "cyrillic"],
  variable: "--font-atlas-display",
  // Headings render immediately in the metric-matched fallback; the landing
  // scene does not use this family, so it is not preloaded there.
  preload: false,
});

// Roman capitals of the WOWARCANA wordmark in the top bar (--atlas-font-brand).
const atlasBrand = Cinzel({
  subsets: ["latin"],
  weight: "700",
  variable: "--font-atlas-brand",
  // The wordmark draws at once in the display face and swaps in place.
  preload: false,
});

// BCP 47 tags of the Valyro kit's dates and numbers.
const valyroLocale = { en: "en-GB", ru: "ru-RU" } as const;

const rootWords = {
  en: { title: "WowArcana — World of Warcraft guides and tools", description: "World of Warcraft tier lists, Mythic+ and raid statistics, builds and guides." },
  ru: { title: "WowArcana — гайды и инструменты World of Warcraft", description: "Тир-листы World of Warcraft, статистика Mythic+ и рейдов, билды и гайды." },
} as const;

/**
 * Defaults of every page in one language tree. No og:title/description and no
 * hreflang here: a page without its own would inherit the home page's (link
 * previews fall back to the page <title>, alternates belong to each page).
 */
export function rootMetadataFor(lang: "en" | "ru"): Metadata {
  return {
    metadataBase: new URL(SITE_ORIGIN),
    title: rootWords[lang].title,
    description: rootWords[lang].description,
    openGraph: { siteName: "WowArcana", type: "website", locale: lang === "ru" ? "ru_RU" : "en_US" },
    twitter: { card: "summary_large_image" },
  };
}

export const rootMetadata = rootMetadataFor("en");

export function RootDocument({ lang, children }: { lang: "en" | "ru"; children: ReactNode }) {
  return (
    // suppressHydrationWarning: the head script may set data-motion before React hydrates.
    <html lang={lang} className={`${ui.variable} ${atlasDisplay.variable} ${atlasBrand.variable} ${atlasBridgeClassName}`} {...atlasRootAttributes} data-scroll-behavior="smooth" data-route-theme="wow" suppressHydrationWarning>
      <head>
        {/* The reader's "less motion" choice, applied before the first paint (lib/client/motionPreference.ts). */}
        <script dangerouslySetInnerHTML={{ __html: motionPreferenceScript + ";" + localeArrivalScript }} />
      </head>
      <body className="atlas-shell" data-atlas-shell="dark">
        <AtlasValyroScope root locale={valyroLocale[lang]}>
          <WorkspaceNavigator picks={navigationPicks(lang)} />
          <RouteTransitionGate>{children}</RouteTransitionGate>
        </AtlasValyroScope>
        <CookieNoticeGate />
        <PlausibleTracker />
        {plausibleTracker() ? <LazyWebVitals /> : null}
        <StagingBadge />
      </body>
    </html>
  );
}
