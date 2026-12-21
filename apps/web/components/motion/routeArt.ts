import { ART_PORTRAIT_MEDIA, ART_PORTRAIT_SIZES } from "@gildra/atlas-ui/placeholders";
import { getImageProps } from "next/image";

/**
 * Warm the destination painting on link intent (hover, focus, tap) alongside
 * route data, including the final image behind an AtlasFrame placeholder.
 *
 * Each entry mirrors the hub's own <picture>/<Image>: the preload picks the
 * same file the page will (media + srcset), so nothing is downloaded twice.
 */
type Preload = { href: string; media?: string; srcSet?: string; sizes?: string };

const picture = (path: string, tablet: string, mobile = 767): Preload[] => [
  { href: `${path}-mobile.webp`, media: `(max-width: ${mobile}px)` },
  { href: `${path}-${tablet}.webp`, media: `(min-width: ${mobile + 1}px) and (max-width: 1023px)` },
  { href: `${path}.webp`, media: "(min-width: 1024px)" },
];

// Match FrameArt's two sources and quality. The characters and gear aliases
// both land on the Retail account page, which uses the Azeroth painting.
function atlasPicture(name: string): Preload[] {
  const src = "/assets/wow/loading/" + name;
  return [
    { path: src + "-portrait.webp", sizes: ART_PORTRAIT_SIZES, media: ART_PORTRAIT_MEDIA },
    { path: src + ".webp", sizes: "100vw", media: `not all and ${ART_PORTRAIT_MEDIA}` },
  ].map(({ path, sizes, media }) => {
    const { props } = getImageProps({ src: path, alt: "", fill: true, sizes, quality: 50 });
    return { href: props.src, srcSet: props.srcSet, sizes: props.sizes, media };
  });
}

const MYTHIC = () => picture("/assets/wow/mythic/hub/gateway", "768");
const routes: [RegExp, () => Preload[]][] = [
  [/^\/(?:wow\/mythic-plus|tier-lists)$/, MYTHIC],
  [/^\/wow\/raids$/, () => picture("/assets/wow/raids/hub/vault", "tablet")],
  [/^\/wow\/auction$/, () => [
    { href: "/assets/wow/auction/hall-orgrimmar-20261106-mobile.webp", media: "(max-width: 600px)" },
    { href: "/assets/wow/auction/hall-orgrimmar-20261106.webp", media: "(min-width: 601px) and (max-width: 900px)", srcSet: "/assets/wow/auction/hall-orgrimmar-20261106-768.webp 768w, /assets/wow/auction/hall-orgrimmar-20261106.webp 1672w", sizes: "100vw" },
    { href: "/assets/wow/auction/hall-orgrimmar-20261106.webp", media: "(min-width: 901px)" },
  ]],
  [/^\/talents(?:\/|$)/, () => [{ href: "/assets/wow/loading/talents-hall-20261106.webp", srcSet: "/assets/wow/loading/talents-hall-20261106-768.webp 768w, /assets/wow/loading/talents-hall-20261106.webp 1672w", sizes: "100vw" }]],
  [/^\/(?:wow\/(?:characters|gear)|account\/retail)$/, () => atlasPicture("wow-azeroth-vista-20261106")],
  [/^\/wow\/rotation\/[^/]+$/, () => atlasPicture("classes-heroes-20261106")],
];

const warmed = new Set<string>();

/** Preloads the destination hub's painting once per document (no-op for other routes). */
export function warmRouteArt(pathname: string) {
  if (typeof document === "undefined") return;
  const path = pathname.replace(/^\/ru(?=\/|$)/, "").replace(/\/+$/, "") || "/";
  const entry = routes.find(([pattern]) => pattern.test(path));
  if (!entry || warmed.has(entry[0].source)) return;
  warmed.add(entry[0].source);
  for (const art of entry[1]()) {
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "image";
    link.href = art.href;
    if (art.media) link.media = art.media;
    if (art.srcSet) link.imageSrcset = art.srcSet;
    if (art.sizes) link.imageSizes = art.sizes;
    document.head.appendChild(link);
  }
}
