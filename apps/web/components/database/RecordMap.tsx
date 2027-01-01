"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { Maximize2, X } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasDialog } from "@gildra/atlas-ui/AtlasDialog";
import { AtlasViewport } from "@gildra/atlas-ui/AtlasViewport";
import { levelSize, pictureTiles, wholeTile } from "@gildra/farsight/tiles";
import type { MapArt } from "@gildra/farsight/maps";
import type { Lang } from "@/lib/i18n-paths";
import { recordMapCopy } from "@/lib/library/recordMapCopy";
import { PictureTiles } from "@/components/wow/worldMap/ui/PictureTiles";
import styles from "./recordMap.module.css";

/** Keep the small server-rendered picture. Only the open plan needs its high-resolution tiles. */
export function RecordMap({ id, name, art, lang, children }: {
  id: number; name: string; art: MapArt; lang: Lang; children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const copy = recordMapCopy[lang];
  const aspectRatio = art.width / art.height;
  const close = () => setOpen(false);
  // Level zero is one padded square tile. Crop the padding to the map's
  // aspect ratio so it remains a correctly scaled preview under the detail.
  const dimensions = { "--map-ratio": aspectRatio, "--map-overview": `${100 * art.tileSize / levelSize(art, 0)[0]}%` } as CSSProperties;
  return <>
    <button type="button" className={styles.preview} data-map-preview aria-haspopup="dialog" aria-expanded={open}
      aria-label={copy.expand(name)} onClick={() => setOpen(true)}>
      <span className={styles.tiles} style={{ aspectRatio }} role="img" aria-label={name}>{children}</span>
      <span className={styles.caption}>{name}<Maximize2 size={18} aria-hidden="true" /></span>
    </button>
    <AtlasDialog open={open} label={name} onClose={close} className={styles.dialog}>
      {open && <div className={styles.plan} style={dimensions}>
        <div className={styles.heading}>
          <strong>{name}</strong>
          <AtlasButton onClick={close} aria-label={copy.close} variant="ghost"><X aria-hidden="true" size={20} /></AtlasButton>
        </div>
        <AtlasViewport className={styles.zoom} src={wholeTile(art, id)} width={art.width} height={art.height} label={name} locale={lang}>
          <span className={styles.tiles} data-map-detail><PictureTiles tiles={pictureTiles(art, id, Math.min(2048, art.width))} loading="eager" /></span>
        </AtlasViewport>
      </div>}
    </AtlasDialog>
  </>;
}
