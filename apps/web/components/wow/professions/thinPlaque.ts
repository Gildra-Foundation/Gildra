import type { CSSProperties } from "react";
import { materialPlaqueStyle } from "@/components/classic/material/sectionKits";
import { PROFESSION_KIT } from "./hub/professionKit";

const slices = String((materialPlaqueStyle(PROFESSION_KIT) as Record<string, string>)["--mythic-panel-slice"]).split(" ").map(Number);
const rails = (scale: number) => slices.map((slice) => `${(slice * scale).toFixed(2)}px`).join(" ");

/** The library plaque with thin rails: the border widths are the kit's slices at a smaller scale. One plaque per page. */
export const THIN_PLAQUE = { "--mythic-panel-width": rails(.12), "--mythic-panel-width-mobile": rails(.1) } as CSSProperties;
