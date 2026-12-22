import type { ReactNode } from "react";
import { AtlasGlide } from "@gildra/atlas-ui/AtlasGlide";
import s from "./navigation.module.css";

/** The game version or the sections of the account: the lit plate slides to the open one. */
export function Navigation({ children, label, versions = false }: { children: ReactNode; label: string; versions?: boolean }) {
  return <AtlasGlide aria-label={label} className={versions ? s.versions : s.nav} data-account-sections={versions ? undefined : ""}>{children}</AtlasGlide>;
}
