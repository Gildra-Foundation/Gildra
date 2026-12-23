"use client";

import type { ComponentProps } from "react";
import { AtlasViewport } from "@gildra/atlas-ui/AtlasViewport";
import type { Lang } from "@/lib/i18n-paths";
import styles from "./map.module.css";

/** A floor plan of a dungeon or a raid in the kit's viewport; `styles.root` places it in the workspace. */
export function MapViewport({ lang, showOriginal = true, ...props }: Omit<ComponentProps<typeof AtlasViewport>, "locale" | "original" | "className"> & { lang: Lang; showOriginal?: boolean }) {
  return <AtlasViewport {...props} locale={lang} original={showOriginal} className={styles.root} />;
}
