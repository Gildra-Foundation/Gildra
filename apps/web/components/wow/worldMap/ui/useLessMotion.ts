import { useSyncExternalStore } from "react";
import { lessMotion, subscribeSiteMotion } from "@gildra/atlas-ui/motionPreference";

function subscribe(update: () => void) {
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", update);
  const off = subscribeSiteMotion(update);
  return () => { media.removeEventListener("change", update); off(); };
}

/** The reader's "less motion" (the system's or the site's switch), kept up to date. */
export const useLessMotion = () => useSyncExternalStore(subscribe, lessMotion, () => false);
