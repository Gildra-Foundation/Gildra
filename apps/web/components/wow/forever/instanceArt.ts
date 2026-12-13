import manifest from "../../../public/images/wow/forever/scenes/manifest.json";

/** Original Forever illustrations. Each focal point is shared by tall doors, cards and full-page backgrounds. */
export type InstanceArt = { src: string; width: number; height: number; position: string };
const paintings = manifest as Record<string, InstanceArt>;
export const instanceArt = (slug: string): InstanceArt | undefined => paintings[slug];
export const instanceDoorPosition = (slug: string): string | undefined => instanceArt(slug)?.position;
