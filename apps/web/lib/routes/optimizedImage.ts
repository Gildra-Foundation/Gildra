/**
 * Address of the image optimizer. The CDN keeps a file by its extension, so `/_next/image?…` went to the
 * server for every visitor; under this name (rewritten in next.config.ts) a resized picture is kept at the
 * edge for as long as the optimizer says (images.minimumCacheTTL). Every variant is WebP for every client
 * (scripts/patch-next.mjs): the CDN keeps one copy per address and does not look at `Accept`.
 */
export const OPTIMIZED_IMAGE_PATH = "/img/o.webp";
