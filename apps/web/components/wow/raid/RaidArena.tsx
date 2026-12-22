"use client";

import { useState } from "react";
import { Maximize2, X } from "lucide-react";
import { AtlasDialog } from "@gildra/atlas-ui/AtlasDialog";
import { AtlasSegmented } from "@gildra/atlas-ui/AtlasSegmented";
import { raidGuideCopy } from "./raidGuideCopy";
import { useRaidGuide } from "./RaidGuideShell";
import { RaidMap } from "./RaidMap";
import type { RaidGuideArenaView } from "./raidGuideTypes";
import styles from "./raidGuide.module.css";

/** The boss's arena from above: its views, and a large copy to draw on. */
export function RaidArena({ raid, boss, name, views }: { raid: string; boss: string; name: string; views: RaidGuideArenaView[] }) {
  const { locale } = useRaidGuide();
  const t = raidGuideCopy[locale];
  const [chosen, setChosen] = useState(0);
  const [open, setOpen] = useState(false);
  const view = views[chosen];
  const map = {
    image: view, pins: view.pins, alt: view.kind === "map" ? t.mapAlt(view.name[locale]) : t.arenaAlt(name),
    sketchKey: `gildra:raid-sketch:v1:${raid}:${view.kind}:${view.kind === "arena" ? `${boss}:` : ""}${view.id}`,
  };
  return <div className={styles.arena} data-raid-arena={boss}>
    <RaidMap {...map} sizes="(max-width: 1099px) 100vw, 480px" className={styles.arenaMap} />
    <div className={styles.arenaBar}>
      {views.length > 1 ? <AtlasSegmented size="sm" aria-label={t.arenaView} value={String(chosen)} onValueChange={(next) => setChosen(Number(next))}
        options={views.map((item, index) => ({ value: String(index), label: item.id === "alt" ? t.otherAngle : item.name[locale] }))} /> : null}
      <button type="button" className={styles.textButton} onClick={() => setOpen(true)}><Maximize2 aria-hidden="true" />{t.enlarge}</button>
    </div>
    <AtlasDialog open={open} onClose={() => setOpen(false)} label={map.alt} className={styles.arenaDialog}>
      <div className={styles.arenaLarge}>
        <button type="button" className={styles.textButton} onClick={() => setOpen(false)}><X aria-hidden="true" />{t.close}</button>
        <RaidMap {...map} tools sizes="(max-width: 1240px) 100vw, 1200px" />
      </div>
    </AtlasDialog>
  </div>;
}
