import type { ReactNode } from "react";
import { AtlasFrame } from "@/components/atlas";

/** The frame of one character's page: a member's own character and a public player profile. */
export function CharacterProfileFrame({ locale, children }: { arcana?: boolean; locale: "en" | "ru"; children: ReactNode }) {
  return <AtlasFrame lang={locale} dataAttributes={{ "data-character-atlas": true, "data-roster-view": "profile" }}>{children}</AtlasFrame>;
}
