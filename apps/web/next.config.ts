import path from "node:path";
import { withSentryConfig } from "@sentry/nextjs";
import type { NextConfig } from "next";
import { CRAWLERS } from "./lib/routes/crawlers";
import { OPTIMIZED_IMAGE_PATH } from "./lib/routes/optimizedImage";

const monorepoRoot = path.join(process.cwd(), "../..");

const additionalDevOrigins = (process.env.NEXT_ALLOWED_DEV_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const misplacedWowBossRedirects = [
  ["ravi", "dungeons/altar-of-fangs"],
  ["the-writhing-coil", "dungeons/altar-of-fangs"],
  ["zuljan", "dungeons/altar-of-fangs"],
  // Delve bosses: the delves page was removed (owner, 5 Nov 2026); the Mythic+ hub is the closest page.
  ["drakta", "mythic-plus"],
  ["gnok", "mythic-plus"],
  ["gralka-snake-eater", "mythic-plus"],
  ["osseous-amalgamation", "mythic-plus"],
  ["aztarec", "mythic-plus"],
] as const;

const legacyWowSpecRedirects = [
  ["frost-death-knight", "death-knight/frost-death-knight"],
  ["arcane-mage", "mage/arcane-mage"],
  ["augmentation-evoker", "evoker/augmentation-evoker"],
  ["retribution-paladin", "paladin/retribution-paladin"],
  ["outlaw-rogue", "rogue/outlaw-rogue"],
  ["balance-druid", "druid/balance-druid"],
  ["shadow-priest", "priest/shadow-priest"],
  ["marksmanship-hunter", "hunter/marksmanship-hunter"],
  ["elemental-shaman", "shaman/elemental-shaman"],
  ["affliction-warlock", "warlock/affliction-warlock"],
] as const;

const nextConfig: NextConfig = {
  // App Router Strict Mode replays client renders in development. Keep it opt-in
  // for local browsing; production stays strict, and NEXT_REACT_STRICT_MODE=1
  // restores the development audit when needed.
  reactStrictMode: process.env.NODE_ENV !== "development" || process.env.NEXT_REACT_STRICT_MODE === "1",
  // Keep the public character-page preview free of Next's floating dev badge.
  devIndicators: false,
  // The repository has its own agent notes: next dev must not write AGENTS.md and CLAUDE.md here.
  agentRules: false,
  // Keep recent routes warm while browsing the large app. With a five-page
  // buffer and a one-minute expiry, returning to a page after several route
  // changes forces a full dev recompilation and makes navigation feel stuck.
  onDemandEntries: {
    maxInactiveAge: 5 * 60 * 1000,
    pagesBufferLength: 12,
  },
  output: "standalone",
  // Local profiling only (GILDRA_SOURCEMAPS=1): ship browser source maps to map CPU profiles to source.
  productionBrowserSourceMaps: process.env.GILDRA_SOURCEMAPS === "1",
  // Workspace packages ship TypeScript source (roadmap item 81).
  transpilePackages: ["@gildra/game-data", "@gildra/atlas-ui", "@gildra/farsight"],
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  outputFileTracingIncludes: {
    "/api/wow/characters/*": ["./data/wow/equipment-model/retail.bin.gz"],
    "/api/wow/forever/equipped": ["./data/wow/equipment-model/forever.bin.gz"],
    "/sitemaps/forever/**/*": ["./data/wow/forever/database/*/*.json.gz"],
    "/wow/forever/library": ["./data/wow/forever/database/**/*"],
    "/wow/forever/library/**/*": ["./data/wow/forever/database/**/*"],
    "/ru/wow/forever/library": ["./data/wow/forever/database/**/*"],
    "/ru/wow/forever/library/**/*": ["./data/wow/forever/database/**/*"],
  },
  // The link-preview routes read fonts and art from public/ (lib/og/atlasOg.tsx), so
  // tracing would copy public/ into .next/standalone and the image would hold it
  // twice (the Dockerfile copies public/ to /app/public anyway).
  outputFileTracingExcludes: { "*": ["public/**", "./public/**", "**/public/maps/**"] },
  // Fetch and ISR entries stay in memory (see the handler); only optimized
  // images use the disk cache, which lives in the container's bounded tmpfs.
  cacheHandler: path.join(process.cwd(), "lib/next/memoryCacheHandler.cjs"),
  images: {
    path: OPTIMIZED_IMAGE_PATH,
    qualities: [50, 75, 90],
    // Serve small equipment icons from our origin even when the player's network blocks Blizzard.
    remotePatterns: ["eu", "us", "kr", "tw"].map(region =>
      new URL(`https://render.worldofwarcraft.com/${region}/icons/56/*.jpg`)),
    maximumRedirects: 0,
    // Optimized variants of the public art stay fresh for a day (default 4 h), like
    // the files themselves (headers below): fewer re-encodes on the server and
    // fewer revalidations from returning readers.
    minimumCacheTTL: 86400,
    // Least-recently-used variants are evicted past this size, so the image
    // cache can never fill /app/.next/cache (a 128 MB tmpfs in production).
    maximumDiskCacheSize: 96 * 1024 * 1024,
  },
  experimental: {
    // Group CSS by what each route imports instead of merging every page's
    // styles into shared chunks. A request is priced at 6 KB of CSS (default
    // 20 KB): small route modules (characters, login, book) no longer ride
    // along in the layout chunk of every inner page; −30…100 KB CSS per route
    // for the same 5–9 requests (measured 2026-10-11).
    // Bound image prerendering so builds do not exhaust memory on the shared host.
    // A prerender worker peaks around 0.4 GB; the Docker build raises this to 4
    // (GILDRA_BUILD_CPUS in the Dockerfile).
    cpus: Number(process.env.GILDRA_BUILD_CPUS) || 2,
    staticGenerationMaxConcurrency: 2,
    // An image the optimizer cannot finish in time is answered with its original file,
    // and that answer is cached for minimumCacheTTL. With the default 7 s, a busy host
    // (the checks right after a release) left the 25-megapixel raid scene unresized for
    // a day: 1.36 MB instead of ~0.3 MB as the page's largest picture (2026-11-12).
    imgOptTimeoutInSeconds: 30,
    cssChunking: { type: "graph", requestCost: 6000 },
    // Two root layouts (app/(site), app/ru) for a server-side <html lang>: the
    // 404 of unmatched URLs is app/global-not-found.tsx.
    globalNotFound: true,
  },
  allowedDevOrigins: ["127.0.0.1", "localhost", "51.68.180.93", ...additionalDevOrigins],
  // The app lives in apps/web of the monorepo (roadmap item 81): bundling and
  // standalone tracing start at the repository root so packages/* and the
  // hoisted node_modules are inside it. The Dockerfile flattens the standalone
  // output back to /app/server.js.
  outputFileTracingRoot: monorepoRoot,
  turbopack: {
    root: monorepoRoot,
  },
  poweredByHeader: false,
  // Crawlers get a page's metadata in <head>, not in a stream behind the body.
  htmlLimitedBots: CRAWLERS,
  // The Docker image checks types in a parallel stage (Dockerfile, typecheck),
  // which gates the image; next build then skips its own, serial pass.
  typescript: { ignoreBuildErrors: process.env.GILDRA_TYPECHECK_STAGE === "1" },
  async headers() {
    const security = [
      { key: "Strict-Transport-Security", value: "max-age=31536000" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ];
    const sameOriginFrames = [
      { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
    ];
    // Art, fonts and brand files from public/: Next serves them with `max-age=0`, so
    // every view revalidated each file (and the CDN went back to the origin for it).
    // A day fresh, then served from cache while it revalidates; files that change
    // get a new name (-v2, dated), so a stale copy can live at most a day.
    const publicArt = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=2592000" }];
    // The home page's heading font starts with the document. As a response header it reaches
    // only the visitor who opens the home page: a <link rel="preload"> in the page travelled with
    // its prefetch too, so every page with a link to the home page downloaded the font unused.
    const homeFont = {
      missing: [{ type: "header" as const, key: "rsc" }],
      headers: [{ key: "Link", value: '</assets/wow/fonts/azeroth/azeroth-cyrillic.woff2>; rel=preload; as=font; type="font/woff2"; crossorigin' }],
    };
    return [
      { source: "/", ...homeFont },
      { source: "/ru", ...homeFont },
      { source: "/:path*", headers: [...security, ...sameOriginFrames] },
      { source: "/assets/:path*", headers: publicArt },
      { source: "/brand/:path*", headers: publicArt },
      { source: "/maps/:path*", headers: publicArt },
      { source: "/platform/:path*", headers: publicArt },
      { source: "/images/:path*", headers: publicArt },
      // Served from app/ without a version in the address: with `max-age=0` the CDN asked the origin every time.
      { source: "/favicon.ico", headers: publicArt },
    ];
  },
  async redirects() {
    return [
      // The World of Warcraft hub is the home page.
      { source: "/wow", destination: "/", permanent: true },
      { source: "/ru/wow", destination: "/ru", permanent: true },
      { source: "/lairs", destination: "/wow/raids", permanent: true },
      { source: "/ru/lairs", destination: "/ru/wow/raids", permanent: true },
      // A rotation belongs to a specialization: the list of classes leads to each.
      { source: "/wow/rotation", destination: "/wow/classes", permanent: false },
      { source: "/ru/wow/rotation", destination: "/ru/wow/classes", permanent: false },
      { source: "/wow/mythic", destination: "/wow/mythic-plus", permanent: true },
      { source: "/ru/wow/mythic", destination: "/ru/wow/mythic-plus", permanent: true },
      { source: "/wow/mythic/:dungeon", destination: "/wow/mythic-plus/midnight-season-2/:dungeon", permanent: true },
      { source: "/ru/wow/mythic/:dungeon", destination: "/ru/wow/mythic-plus/midnight-season-2/:dungeon", permanent: true },
      // Delves page removed by the owner (5 Nov 2026): the Mythic+ hub is the closest page.
      { source: "/wow/delves", destination: "/wow/mythic-plus", permanent: true },
      { source: "/ru/wow/delves", destination: "/ru/wow/mythic-plus", permanent: true },
      { source: "/wow/delves/:delve", destination: "/wow/mythic-plus", permanent: true },
      { source: "/ru/wow/delves/:delve", destination: "/ru/wow/mythic-plus", permanent: true },
      // The story library is Russian-only (lib/routes/registry.ts `only`).
      { source: "/wow/stories", destination: "/ru/wow/stories", permanent: true },
      ...misplacedWowBossRedirects.flatMap(([slug, destination]) => [
        { source: `/wow/lairs/${slug}`, destination: `/wow/${destination}`, permanent: true },
        { source: `/ru/wow/lairs/${slug}`, destination: `/ru/wow/${destination}`, permanent: true },
      ]),
      // The season guide, the lairs, the Prey stub and the site news were removed by the owner (22 Dec 2026).
      ...["", "/ru"].flatMap((lang) => [
        { source: `${lang}/wow/midnight/season-2`, destination: `${lang}/wow/mythic-plus`, permanent: true },
        { source: `${lang}/wow/prey`, destination: `${lang}/wow/mythic-plus`, permanent: true },
        { source: `${lang}/wow/lairs`, destination: `${lang}/wow/raids`, permanent: true },
        { source: `${lang}/wow/lairs/:boss`, destination: `${lang}/wow/raids`, permanent: true },
        { source: `${lang}/wow/whats-new`, destination: lang || "/", permanent: true },
        // The calculator's list of classes repeated the Mists hub.
        { source: `${lang}/wow/mists/talents`, destination: `${lang}/wow/mists`, permanent: true },
      ]),
      ...legacyWowSpecRedirects.flatMap(([slug, destination]) => [
        // Straight to the talent tree: /wow/classes/<class>/<spec> itself redirects there (area B).
        { source: `/specs/${slug}`, destination: `/talents/${destination.split("/")[1]}`, permanent: true },
        { source: `/ru/specs/${slug}`, destination: `/ru/talents/${destination.split("/")[1]}`, permanent: true },
      ]),
    ];
  },
  async rewrites() {
    const api = process.env.API_INTERNAL_URL ?? "http://api:8080";
    return [
      { source: OPTIMIZED_IMAGE_PATH, destination: "/_next/image" },
      // IndexNow key file (/<INDEXNOW_KEY>.txt); static files and app routes such as /robots.txt win first.
      { source: "/:file([A-Za-z0-9-]{8,128}\\.txt)", destination: "/indexnow/:file" },
      { source: "/v1/media/:path*", destination: `${api}/v1/media/:path*` },
      { source: "/genshin-impact/media/:path*", destination: `${api}/genshin-impact/media/:path*` },
      { source: "/league-of-legends/v1/:path*", destination: `${api}/league-of-legends/v1/:path*` },
      { source: "/league-of-legends/media/:path*", destination: `${api}/league-of-legends/media/:path*` },
      { source: "/v1/:path*", destination: `${api}/v1/:path*` },
      { source: "/livez", destination: `${api}/livez` },
      { source: "/readyz", destination: `${api}/readyz` },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  // Browser tracing is off (tracesSampleRate 0, instrumentation-client.ts), so the
  // route table that names its transactions would only weigh on every page (1.5 KB gz).
  routeManifestInjection: false,
  // No `tunnelRoute`: it only tunnels sentry.io DSNs. Browser reports go to
  // GlitchTip through app/monitoring/route.ts (instrumentation-client.ts).
});
