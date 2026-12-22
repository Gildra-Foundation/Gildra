import type { ComponentProps } from "react";
import { MaterialPlaque } from "@/components/classic/material/MaterialPlaque";
import type { SectionKit } from "@/components/classic/material/sectionKits";

type Kit = Extract<SectionKit, "arcana">;

/** Arcana native art with measured nine-slice geometry. */
export function HomePlaque({ kit, style, ...props }: Omit<ComponentProps<typeof MaterialPlaque>, "kit"> & { kit: Kit }) {
  return <MaterialPlaque {...props} kit={kit} style={style} />;
}
