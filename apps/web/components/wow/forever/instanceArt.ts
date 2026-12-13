import manifest from "../../../public/images/wow/forever/scenes/manifest.json";

/** Forever screenshots and illustrations.  Each focal point is shared by tall doors, cards and full-page backgrounds. */
export type InstanceArt = { src: string; width: number; height: number; position: string; brightness?: number };
const paintings = manifest as Record<string, InstanceArt>;
export const instanceArt = (slug: string): InstanceArt | undefined => paintings[slug];
export const instanceDoorPosition = (slug: string): string | undefined => instanceArt(slug)?.position;

/** Lift dark in-game interiors while keeping the painted landscapes muted. */
export const instanceFilter = (art?: InstanceArt) => art?.brightness
  ? `brightness(${art.brightness})`
  : "saturate(.72) contrast(.94) brightness(.93)";
