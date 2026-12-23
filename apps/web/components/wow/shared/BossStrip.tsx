"use client";

import type { MouseEvent } from "react";
import { Map as MapIcon } from "lucide-react";
import { AtlasStepStrip, type AtlasStep } from "@gildra/atlas-ui/AtlasStepStrip";

export type BossStripItem = AtlasStep;

/** The bosses of a raid, always one press away. `map` is the way back to the map over the strip. */
export function BossStrip({ map, ...props }: {
  label: string;
  items: BossStripItem[];
  current?: string;
  map?: { href: string; label: string };
  accent?: string;
  onSelect?: (id: string, event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return <AtlasStepStrip {...props} end={map && { ...map, icon: <MapIcon size={20} aria-hidden="true" /> }} data-raid-boss-nav />;
}
