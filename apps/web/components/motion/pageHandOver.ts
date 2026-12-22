import { motionAllowed, settle } from "@gildra/atlas-ui/motion";
import { ATLAS_DURATION_SLOW, ATLAS_EASE } from "@gildra/atlas-ui/motionTokens";

/**
 * The hand-over between two pages. The new page is in place at once; two things soften the change:
 * the old page's painting stays over the new one and fades out, and the new content settles.
 * No picture of the page is taken and nothing waits: only opacity and transform of two boxes move.
 */

/** How long the old painting may wait for the new one to be decoded. */
const DECODE_MS = 500;
const SCENE = "[data-atlas-scene]";

/** The painting of the page being left, measured while that page is still in the document. */
export type HeldPainting = { node: Element; source: string; position: string; height: number };

let turned = false;
/** Whether this visit has already moved between pages: a page's own first-load arrival then stays out. */
export const pageTurned = () => turned;

const painting = (root: ParentNode) => {
  const scene = root.querySelector<HTMLElement>(SCENE);
  const image = scene?.querySelector("img");
  return scene && image ? { scene, image } : null;
};
const sourceOf = (image: HTMLImageElement) => image.currentSrc || image.src;

export function holdPainting(frame: ParentNode): HeldPainting | null {
  turned = true;
  const shown = painting(frame);
  // Nothing to keep of a painting that has not arrived or is scrolled away.
  if (!shown || !shown.image.complete || shown.scene.getBoundingClientRect().bottom <= 0) return null;
  return {
    node: shown.image.closest("picture") ?? shown.image,
    source: sourceOf(shown.image),
    position: getComputedStyle(shown.image).objectPosition,
    height: shown.scene.offsetHeight,
  };
}

/** Lays the old painting over the new one and fades it out. True when the new page has a painting of its own. */
export function crossFadePainting(frame: ParentNode, held: HeldPainting | null) {
  const shown = painting(frame);
  if (!shown) return false;
  if (!held || held.node.isConnected || !motionAllowed(shown.scene) || held.source === sourceOf(shown.image)) return true;
  const ghost = document.createElement("div");
  ghost.setAttribute("data-atlas-scene-ghost", "");
  ghost.style.cssText = `position:absolute;inset:0 0 auto;height:${held.height}px`;
  // A shorter band over a taller one ends softly, not with an edge.
  if (held.height < shown.scene.offsetHeight) ghost.style.maskImage = "linear-gradient(#000 45%, transparent)";
  const image = held.node instanceof HTMLImageElement ? held.node : held.node.querySelector("img");
  if (image) image.style.objectPosition = held.position;
  // The very node of the old page: its picture is already decoded, so it never blinks.
  ghost.append(held.node);
  shown.scene.append(ghost);
  const fade = () => {
    if (!ghost.isConnected) return;
    const animation = ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ATLAS_DURATION_SLOW, easing: ATLAS_EASE, fill: "forwards" });
    const done = () => ghost.remove();
    animation.finished.then(done, done);
  };
  const timeout = new Promise((resolve) => setTimeout(resolve, DECODE_MS));
  Promise.race([shown.image.decode().catch(() => undefined), timeout]).then(fade);
  return true;
}

/** The new page's content settles; a page returned to stays where the reader left it. */
export function settlePage(frame: ParentNode) {
  const main = frame.querySelector("main");
  if (main) settle(main);
}
