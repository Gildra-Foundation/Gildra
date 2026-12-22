import { instanceArt } from "./instanceArt";
import { dungeonAccent } from "./dungeonThemes";

/** Picture and accent of an instance for the site's shared card. */
export const instanceLook = (slug: string) => ({ image: instanceArt(slug)!.src, imagePosition: instanceArt(slug)!.position, accent: dungeonAccent(slug) });
