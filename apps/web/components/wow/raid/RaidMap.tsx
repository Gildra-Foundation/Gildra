"use client";

import Image from "next/image";
import { useId, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { Check, Grid2X2, Pencil, Trash2, Undo2, ZoomIn, ZoomOut } from "lucide-react";
import { RouteIcon } from "@gildra/atlas-ui/icons/game";
import { useStored } from "@/lib/client/stored";
import { plainGuideClick } from "./raidGuideState";
import { raidGuideCopy } from "./raidGuideCopy";
import { useRaidGuide } from "./RaidGuideShell";
import type { RaidGuideFloor } from "./raidGuideTypes";
import type { RaidMapImage, RaidMapPin } from "./raidPullTypes";
import { sketchPoints } from "./sketchPoints";
import plate from "@gildra/atlas-ui/AtlasPlate.module.css";
import styles from "./raidMap.module.css";

type Point = { x: number; y: number };
const bounded = (value: number) => Math.max(0, Math.min(100, value));
const arrows: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export type RaidMapView = {
  kind: "map" | "arena";
  image: RaidMapImage;
  alt: string;
  /** Where the reader's own path is kept in the browser. */
  sketchKey: string;
  pins?: RaidMapPin[];
  route?: Pick<RaidGuideFloor, "path" | "markers" | "links">;
};
type Props = RaidMapView & {
  /** Zoom, grid, route and drawing under the map; without them it is a picture with pins. */
  tools?: boolean;
  onNavigate?: () => void;
  sizes: string;
};

/** A map or an arena seen from above: boss pins, pull numbers, the way between them and the reader's own path. */
export function RaidMap({ kind, image, alt, sketchKey, tools = false, pins = [], route, sizes, onNavigate }: Props) {
  const { locale, bosses, selection } = useRaidGuide();
  const t = raidGuideCopy[locale].map;
  const [zoom, setZoom] = useState(1);
  const [grid, setGrid] = useState(false);
  const [way, setWay] = useState(true);
  const [drawing, setDrawing] = useState(false);
  const [points, store] = useStored(sketchKey, sketchPoints);
  const save = (next: Point[]) => store(JSON.stringify(next));
  const followPin = (event: MouseEvent<HTMLAnchorElement>) => {
    // Let the same event bubble to RaidGuideShell to select and reveal the encounter.
    if (plainGuideClick(event)) onNavigate?.();
  };
  const hasWay = Boolean(route && (route.path || route.links.length));

  return <div data-raid-map={image.id}>
    {/* Floor artwork includes its own border. Only standalone arena diagrams need a rim. */}
    <div className={tools && kind === "arena" ? plate.rim : undefined}>
      <div className={styles.viewport} tabIndex={zoom > 1 ? 0 : undefined} role={zoom > 1 ? "group" : undefined} aria-label={zoom > 1 ? t.pan : undefined}>
        <div className={styles.canvas} style={{ "--map-zoom": zoom, aspectRatio: `${image.width} / ${image.height}` } as CSSProperties} data-grid={grid || undefined}>
          <Image src={image.src} alt={alt} width={image.width} height={image.height} sizes={sizes} unoptimized={zoom > 1} draggable={false} />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {way && route?.path ? <path className={styles.way} d={route.path} /> : null}
            {way ? route?.links.map(({ id, from, to }) => <path key={id} className={styles.way} d={`M ${from.x} ${from.y} L ${to.x} ${to.y}`} />) : null}
            {points.length > 1 ? <polyline className={styles.own} points={points.map((point) => `${point.x},${point.y}`).join(" ")} /> : null}
          </svg>
          {route?.markers.map((marker) => <a key={marker.pull} onClick={followPin} className={styles.pull} style={{ left: `${marker.x}%`, top: `${marker.y}%` }} href={`#raid-pull=${marker.pull}`}
            aria-label={`${raidGuideCopy[locale].pulls}: ${marker.index + 1}`} aria-current={selection.pull === marker.pull ? "true" : undefined}>{marker.index + 1}</a>)}
          {pins.map((pin) => {
            const index = bosses.findIndex((boss) => boss.id === pin.bossSlug);
            const boss = bosses[index];
            return boss ? <a key={boss.id} onClick={followPin} className={styles.boss} style={{ left: `${pin.x}%`, top: `${pin.y}%` }} href={`#boss=${boss.id}`} title={boss.name}
              aria-label={`${raidGuideCopy[locale].bossNumber} ${index + 1}: ${boss.name}`} aria-current={selection.boss === boss.id ? "true" : undefined} data-raid-boss-pin={boss.id}>
              {boss.image ? <Image src={boss.image} alt="" width={36} height={36} /> : null}<b>{index + 1}</b>
            </a> : null;
          })}
          {points.map((point, index) => <span key={index} className={styles.point} style={{ left: `${point.x}%`, top: `${point.y}%` }} aria-hidden="true" data-raid-sketch-point>{index + 1}</span>)}
          {drawing ? <DrawLayer label={t.drawing} help={t.help} onPoint={(point) => { if (points.length < 40) save([...points, point]); }} onFinish={() => setDrawing(false)} /> : null}
        </div>
      </div>
    </div>
    {tools ? <div className={styles.tools} data-raid-map-tools>
      <button type="button" aria-label={t.zoomOut} disabled={zoom <= 1} onClick={() => setZoom(zoom - .5)}><ZoomOut aria-hidden="true" /></button>
      <button type="button" aria-label={t.fit} onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button>
      <button type="button" aria-label={t.zoomIn} disabled={zoom >= 3} onClick={() => setZoom(zoom + .5)}><ZoomIn aria-hidden="true" /></button>
      <button type="button" aria-pressed={grid} onClick={() => setGrid(!grid)}><Grid2X2 aria-hidden="true" /><span>{t.grid}</span></button>
      {hasWay ? <button type="button" aria-pressed={way} onClick={() => setWay(!way)}><RouteIcon size={18} /><span>{t.route}</span></button> : null}
      <button type="button" aria-pressed={drawing} onClick={() => setDrawing(!drawing)} data-raid-tool="sketch">{drawing ? <Check aria-hidden="true" /> : <Pencil aria-hidden="true" />}<span>{drawing ? t.finish : t.draw}</span></button>
      {points.length ? <>
        <button type="button" aria-label={t.undo} onClick={() => save(points.slice(0, -1))}><Undo2 aria-hidden="true" /></button>
        <button type="button" aria-label={t.clear} onClick={() => save([])}><Trash2 aria-hidden="true" /></button>
      </> : null}
      <span className={styles.status} role="status">{drawing ? `${t.point}: ${points.length}` : ""}</span>
    </div> : null}
  </div>;
}

/** Takes clicks and keys while the reader draws. */
function DrawLayer({ label, help, onPoint, onFinish }: { label: string; help: string; onPoint: (point: Point) => void; onFinish: () => void }) {
  const helpId = useId();
  const [cursor, setCursor] = useState<Point>({ x: 50, y: 50 });
  function click(event: MouseEvent<HTMLButtonElement>) {
    // A click without a pointer (Enter on a focused button) uses the keyboard cursor.
    if (event.detail === 0) { onPoint(cursor); return; }
    const box = event.currentTarget.getBoundingClientRect();
    const share = (value: number) => Math.round(bounded(value * 100) * 100) / 100;
    onPoint({ x: share((event.clientX - box.left) / box.width), y: share((event.clientY - box.top) / box.height) });
  }
  function key(event: KeyboardEvent<HTMLButtonElement>) {
    const arrow = arrows[event.key];
    if (arrow) {
      event.preventDefault();
      const step = event.shiftKey ? 1 : 5;
      setCursor(({ x, y }) => ({ x: bounded(x + arrow[0] * step), y: bounded(y + arrow[1] * step) }));
    } else if (event.key === "Escape") { event.stopPropagation(); onFinish(); }
  }
  return <>
    <button type="button" className={styles.draw} aria-label={label} aria-describedby={helpId} onClick={click} onKeyDown={key} data-raid-sketch-editor />
    <span className={styles.cursor} style={{ left: `${cursor.x}%`, top: `${cursor.y}%` }} aria-hidden="true" />
    <span id={helpId} className={styles.help}>{help}</span>
  </>;
}
