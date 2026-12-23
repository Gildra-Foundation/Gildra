import { FOREVER_UI_TEXTURES } from "@/lib/games/wow/assets";
import { foreverIconUrl, type ForeverSummary } from "./contract";
import guideIcons from "./guideIcons.json";
import illustrations from "./illustrations.json";
import files from "./bundledIcons.json";
import localIcons from "./localIcons.json";

const bundled = new Map<number, string>();
for (const ext of ["png", "jpg", "webp"] as const) {
  for (const id of files[ext]) bundled.set(id, `/assets/wow/ui/forever/records/${id}.${ext}`);
}
for (const id of localIcons) bundled.set(id, `/images/wow/forever/icons/${id}.webp`);

export function fileIcon(id?: number) {
  if (!id || id === 134400 || files.absent.includes(id)) return undefined;
  return bundled.get(id) ?? foreverIconUrl(id);
}
const byId: Record<"item" | "spell", Record<number, string>> = guideIcons;

// Curated substitutes only. Keep these out of the original media and spell ID maps.
const artwork: Record<"item" | "spell", Record<number, number>> = illustrations;

export function guideIcon(type: "item" | "spell", id: number) {
  return byId[type][id];
}

/** FileDataID and the record ID use different namespaces. 134400 is the question mark. */
export function recordIcon({ type, id, localIcon, icon }: Pick<ForeverSummary, "type" | "id" | "localIcon" | "icon">) {
  if (localIcon) return localIcon;
  if (icon && bundled.has(icon)) return bundled.get(icon)!;
  const guide = type === "item" || type === "spell" ? guideIcon(type, id) : undefined;
  const original = guide ?? fileIcon(icon);
  if (original) return original;
  const substitute = type === "item" || type === "spell" ? bundled.get(artwork[type][id]) : undefined;
  return substitute ?? FOREVER_UI_TEXTURES.types[type];
}
