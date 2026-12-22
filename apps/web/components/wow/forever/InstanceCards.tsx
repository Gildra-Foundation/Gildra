import { instanceArt } from "./instanceArt";
import { dungeonAccent } from "./dungeonThemes";
import { foreverFrame } from "../shared/frames/paintedFrames";

/** Picture, frame and accent of an instance for the site's shared card. */
export const instanceLook = (slug: string) => ({ image: instanceArt(slug)!.src, imagePosition: instanceArt(slug)!.position, accent: dungeonAccent(slug), frame: foreverFrame(slug) });
