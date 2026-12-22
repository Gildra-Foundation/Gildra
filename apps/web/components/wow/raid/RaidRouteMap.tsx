"use client";

import { useState } from "react";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import { raidGuideCopy } from "./raidGuideCopy";
import { useRaidGuide } from "./RaidGuideShell";
import { RaidMap } from "./RaidMap";
import type { RaidGuideFloor } from "./raidGuideTypes";
import styles from "./raidGuide.module.css";

/** The raid's floors. It opens on the floor of the chosen boss or pull; another floor is one choice away. */
export function RaidRouteMap({ raid, floors }: { raid: string; floors: RaidGuideFloor[] }) {
  const { locale, selection } = useRaidGuide();
  const t = raidGuideCopy[locale];
  const place = selection.pull ?? selection.boss;
  const [picked, setPicked] = useState<{ floor: string; place: string }>();
  const home = floors.find((floor) => floor.markers.some((marker) => marker.pull === place)) ?? floors.find((floor) => floor.pins.some((pin) => pin.bossSlug === selection.boss)) ?? floors[0];
  // A floor picked by hand holds until another boss or pull is chosen.
  const floor = (picked?.place === place && floors.find((item) => item.id === picked.floor)) || home;
  return <div className={styles.routeMap}>
    {floors.length > 1 ? <AtlasSelect className={styles.floors} aria-label={t.floor} value={floor.id} onChange={(event) => setPicked({ floor: event.target.value, place })}>
      {floors.map((item, index) => <option key={item.id} value={item.id}>{`${index + 1}. ${item.name[locale]}`}</option>)}
    </AtlasSelect> : null}
    <RaidMap key={floor.id} image={floor} alt={t.mapAlt(floor.name[locale])} pins={floor.pins} route={floor} tools sketchKey={`gildra:raid-sketch:v1:${raid}:map:${floor.id}`} sizes="(max-width: 1099px) 100vw, 780px" />
  </div>;
}
