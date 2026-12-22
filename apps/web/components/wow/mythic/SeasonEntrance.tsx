"use client";
import { useCallback, useState, type CSSProperties, type ReactNode } from "react";
import { MapPin, Star, X } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasDialog } from "@gildra/atlas-ui/AtlasDialog";
import gates from "@/lib/data/wow/mythicEntrances";
import { ZoneTiles } from "../shared/dungeons/ZoneTiles";
import { useDungeonStars } from "../shared/dungeons/useDungeonSave";
import type { Language } from "./guideCopy";
import { mythicAtlasCopy } from "./mythicAtlasCopy";
import s from "./dungeonCardGrid.module.css";

type Props = { slug: keyof typeof gates; locale: Language; name: string };

/** Twelve 256 px tiles of a game map, whatever its pixel size. */
export const mapGrid = (map: { width: number; height: number }): CSSProperties => ({
  gridTemplateColumns: `repeat(4, ${25600 / map.width}%)`,
  gridTemplateRows: `repeat(3, ${25600 / map.height}%)`,
});

export function SeasonStar({ slug, name, locale }: Props) {
  const [stars, toggle] = useDungeonStars("midnight-season-2");
  return (
    <button type="button" className={s.star} aria-pressed={stars.includes(slug)} aria-label={`${mythicAtlasCopy[locale].favorite}: ${name}`} title={mythicAtlasCopy[locale].favorite} onClick={() => toggle(slug)}>
      <Star size={18} aria-hidden="true" />
    </button>
  );
}

/** A map dialog of the season: heading, close button, whatever map it shows. */
export function EntranceDialog({ title, locale, open, onClose, children }: { title: string; locale: Language; open: boolean; onClose: () => void; children: ReactNode }) {
  return (
    <AtlasDialog open={open} onClose={onClose} label={title} variant="sheet">
      <div className={s.dialog}>
        <div className={s.dialogHead}>
          <h2>{title}</h2>
          <AtlasButton size="sm" aria-label={mythicAtlasCopy[locale].close} onClick={onClose}><X size={16} aria-hidden="true" /></AtlasButton>
        </div>
        {children}
      </div>
    </AtlasDialog>
  );
}

/** Where the dungeon's portal is: opens the zone map with a pin. `place` turns the control into the place name itself. */
export function SeasonEntrance({ slug, name, locale, place }: Props & { place?: string }) {
  const copy = mythicAtlasCopy[locale];
  const gate = gates[slug];
  const [open, show] = useState(false);
  const [zoom, scale] = useState(1);
  const at = `${(gate.x * 100).toFixed(1)}, ${(gate.y * 100).toFixed(1)}`;
  // The pin stays in the middle of the window, at opening and after each change of scale.
  const centre = useCallback((element: HTMLDivElement | null) => {
    element?.scrollTo(element.scrollWidth * gate.x - element.clientWidth / 2, element.scrollHeight * gate.y - element.clientHeight / 2);
  }, [gate.x, gate.y]);
  return (
    <>
      {place
        ? <button type="button" className={s.place} aria-haspopup="dialog" aria-label={`${place} — ${copy.entrance}: ${name}`} title={`${copy.entrance}: ${at}`} onClick={() => show(true)}><MapPin aria-hidden="true" />{place}</button>
        : <AtlasButton size="sm" icon={<MapPin size={16} aria-hidden="true" />} aria-haspopup="dialog" onClick={() => show(true)}>{copy.entrance} · {at}</AtlasButton>}
      <EntranceDialog title={name} locale={locale} open={open} onClose={() => show(false)}>
        <div key={zoom} ref={centre} className={s.viewport}>
          <div className={s.zone} style={{ width: `${zoom * 100}%`, ...mapGrid(gate) }}>
            <ZoneTiles base={`/maps/tiles/${locale === "ru" ? "ru/" : ""}${gate.map}/2`} ru={locale === "ru"} />
            <span className={s.pin} style={{ left: `${gate.x * 100}%`, top: `${gate.y * 100}%` }}><MapPin size={28} aria-hidden="true" /></span>
          </div>
        </div>
        <div className={s.dialogFoot}>
          <span>{gate.zone[locale]}</span>
          <code>/way #{gate.map} {at.replace(",", "")}</code>
          <a href={`${locale === "ru" ? "/ru" : ""}/wow/map/${gate.map}-${gate.slug}`}>{copy.worldMap}</a>
          <AtlasButton size="sm" onClick={() => scale(zoom === 1 ? 2 : 1)}>{zoom === 1 ? "200%" : "100%"}</AtlasButton>
        </div>
      </EntranceDialog>
    </>
  );
}
