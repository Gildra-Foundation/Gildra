import { FOREVER_UI_TEXTURES } from "@/lib/games/wow/assets";
import { foreverIconUrl, type ForeverSummary } from "./contract";
import guideIcons from "./guideIcons.json";
import localIcons from "./localIcons.json";

const bundled = new Set<number>(localIcons);
const byId: Record<"item" | "spell", Record<number, string>> = guideIcons;

export function guideIcon(type: "item" | "spell", id: number) {
  return byId[type][id];
}

/** FileDataID and the record ID use different namespaces. 134400 is the question mark. */
export function recordIcon({ type, id, localIcon, icon }: Pick<ForeverSummary, "type" | "id" | "localIcon" | "icon">) {
  if (localIcon) return localIcon;
  if (icon && bundled.has(icon)) return `/images/wow/forever/icons/${icon}.webp`;
  const guide = type === "item" || type === "spell" ? guideIcon(type, id) : undefined;
  return guide ?? (icon !== 134400 && foreverIconUrl(icon) || FOREVER_UI_TEXTURES.types[type]);
}
