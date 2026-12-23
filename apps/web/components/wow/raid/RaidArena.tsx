"use client";

import { useState } from "react";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import { AtlasSegmented } from "@gildra/atlas-ui/AtlasSegmented";
import { raidGuideCopy } from "./raidGuideCopy";
import { useRaidGuide } from "./RaidGuideShell";
import { RaidPicture } from "./RaidPicture";
import type { RaidGuideArenaView } from "./raidGuideTypes";
import styles from "./raidGuide.module.css";

/** The boss's arena from above and its views; a raid of one boss keeps its floors here too. */
export function RaidArena({ raid, boss, name, views, className }: { raid: string; boss: string; name: string; views: RaidGuideArenaView[]; className?: string }) {
  const { locale } = useRaidGuide();
  const t = raidGuideCopy[locale];
  const [chosen, setChosen] = useState(0);
  const view = views[chosen];
  return <div className={className} data-raid-arena={boss}>
    <RaidPicture sizes="(max-width: 1099px) 100vw, 700px" view={{
      kind: view.kind, image: view, pins: view.pins, alt: view.kind === "map" ? t.mapAlt(view.name[locale]) : t.arenaAlt(name),
      sketchKey: `gildra:raid-sketch:v1:${raid}:${view.kind}:${view.kind === "arena" ? `${boss}:` : ""}${view.id}`,
    }}>
      {views.length > 4 ? <AtlasSelect className={styles.views} aria-label={t.arenaView} value={chosen} onChange={(event) => setChosen(Number(event.target.value))}>
        {views.map((item, index) => <option key={item.id} value={index}>{item.name[locale]}</option>)}
      </AtlasSelect> : views.length > 1 ? <AtlasSegmented size="sm" aria-label={t.arenaView} value={String(chosen)} onValueChange={(next) => setChosen(Number(next))}
        options={views.map((item, index) => ({ value: String(index), label: item.id === "alt" ? t.otherAngle : item.name[locale] }))} /> : null}
    </RaidPicture>
  </div>;
}
