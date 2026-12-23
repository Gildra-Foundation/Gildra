"use client";

import { useState } from "react";
import { AtlasSegmented } from "@gildra/atlas-ui/AtlasSegmented";
import { raidGuideCopy } from "./raidGuideCopy";
import { useRaidGuide } from "./RaidGuideShell";
import { RaidPicture } from "./RaidPicture";
import type { RaidGuideFloor } from "./raidGuideTypes";
import styles from "./raidGuide.module.css";

/** The raid's floors. It opens on the floor of the chosen boss or pull; another floor is one press away. */
export function RaidRouteMap({ raid, floors }: { raid: string; floors: RaidGuideFloor[] }) {
  const { locale, selection } = useRaidGuide();
  const t = raidGuideCopy[locale];
  const place = selection.pull ?? selection.boss;
  const [picked, setPicked] = useState<{ floor: string; place: string }>();
  const home = floors.find((floor) => floor.markers.some((marker) => marker.pull === place)) ?? floors.find((floor) => floor.pins.some((pin) => pin.bossSlug === selection.boss)) ?? floors[0];
  // A floor picked by hand holds until another boss or pull is chosen.
  const floor = (picked?.place === place && floors.find((item) => item.id === picked.floor)) || home;
  return <div className={styles.routeMap}>
    <RaidPicture key={floor.id} sizes="(max-width: 1099px) 100vw, 780px" view={{
      kind: "map", image: floor, alt: t.mapAlt(floor.name[locale]), pins: floor.pins, route: floor, sketchKey: `gildra:raid-sketch:v1:${raid}:map:${floor.id}`,
    }}>
      {floors.length > 1 ? <div className={styles.floors}>
        <span>{t.floor}</span>
        <AtlasSegmented size="sm" aria-label={t.floor} value={floor.id} onValueChange={(next) => setPicked({ floor: next, place })}
          options={floors.map((item, index) => ({ value: item.id, label: String(index + 1), ariaLabel: `${t.floor} ${index + 1}: ${item.name[locale]}` }))} />
        <b>{floor.name[locale]}</b>
      </div> : null}
      {floor.markers.length ? <a className={styles.mapKey} href="#trash"><i>1</i>{t.pulls}</a> : null}
    </RaidPicture>
  </div>;
}
