"use client";

import { usePathname } from "next/navigation";
import type { Lang } from "@/lib/i18n-paths";
import { tierModeHeading, tierModeOfPath } from "./tierModes";
import type { PvpBracket, TierMode } from "./tierSourceKeys";

/** The page heading names the list on screen; it follows the address when the reader changes the mode. */
export function TierTitle({ lang, mode, bracket }: { lang: Lang; mode: TierMode; bracket: PvpBracket }) {
  const shown = tierModeOfPath(usePathname()) ?? { mode, bracket };
  return <>{tierModeHeading(lang, shown.mode, shown.bracket)}</>;
}
