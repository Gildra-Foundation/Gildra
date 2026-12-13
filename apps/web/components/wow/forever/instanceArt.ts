import manifest from "../../../public/images/wow/forever/scenes/manifest.json";

/** Forever screenshots. Each focal point is shared by tall doors, cards and full-page backgrounds. */
export type InstanceArt = { src: string; width: number; height: number; position: string; brightness?: number };
const paintings = manifest as Record<string, InstanceArt>;
export const instanceArt = (slug: string): InstanceArt | undefined => paintings[slug];
export const instanceDoorPosition = (slug: string): string | undefined => instanceArt(slug)?.position;

/** Only exposure varies between scenes. Keep the source colours and contrast. */
export const instanceFilter = (art?: InstanceArt) => art?.brightness
  ? `brightness(${art.brightness})`
  : "none";
