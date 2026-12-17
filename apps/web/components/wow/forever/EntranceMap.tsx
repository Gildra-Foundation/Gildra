"use client";
import { EntranceLink } from "./EntranceLink";
import { dungeonText } from "../shared/dungeons/dungeonCopy";
import { ZoneTiles } from "../shared/dungeons/ZoneTiles";
import { useRef, useState } from "react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { MapPin, X, ZoomIn, ZoomOut } from "lucide-react";
import type { Lang } from "@/lib/i18n-paths";
import approaches from "./dungeonApproaches.json";
import entries from "./dungeonEntry.json";
import styles from "../shared/dungeons/run.module.css";

export function EntranceMap({ slug, lang }: { slug: string; lang: Lang }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(false);
  const [open, setOpen] = useState(false);
  const [trail, show] = useState(true);
  const ru = lang === "ru";
  const area = approaches[slug as keyof typeof approaches];
  const gate = entries[slug as keyof typeof entries];
  const label = dungeonText(ru).viewEntrance;
  const base = area.id === "river" ? "/images/wow/forever/riverglades" : `/maps/tiles/era/classic/${ru ? "ru/" : ""}${area.id}/2`;
  return <>
    <AtlasButton icon={<MapPin />} aria-haspopup="dialog" onClick={() => {
      setOpen(true); setZoom(false); dialog.current?.showModal();
    }}>{label} · {gate.x}, {gate.y}</AtlasButton>
    <EntranceLink slug={slug} lang={lang} />
    <dialog ref={dialog} className={styles.modal} aria-label={label} onClose={() => setOpen(false)}>
      <div className={styles.bar}>
        <strong className={styles.zoneTitle}>{area.zone[lang]}</strong>
        <AtlasButton size="sm" aria-pressed={trail} onClick={() => show(!trail)}>{dungeonText(ru).bearing}</AtlasButton>
        <AtlasButton size="sm" aria-label={dungeonText(ru).zoom} aria-pressed={zoom} onClick={() => {
          setZoom(!zoom);
          requestAnimationFrame(() => {
            const node = viewport.current;
            if (node) node.scrollTo(node.scrollWidth * Number(gate.x) / 100 - node.clientWidth / 2, node.scrollHeight * Number(gate.y) / 100 - node.clientHeight / 2);
          });
        }}>{zoom ? <ZoomOut /> : <ZoomIn />}</AtlasButton>
        <AtlasButton size="sm" aria-label={dungeonText(ru).close} onClick={() => dialog.current?.close()}><X /></AtlasButton>
      </div>
      <div ref={viewport} className={styles.viewport}>
        <div className={styles.zone} style={{ width: zoom ? "max(180%, 820px)" : "100%" }}>
          {open && <ZoneTiles key={base} base={base} ru={ru} />}
          <svg viewBox="0 0 1002 668" aria-hidden>
            {trail && <>
              <line x1={area.x + "%"} y1={area.y + "%"} x2={gate.x + "%"} y2={gate.y + "%"} stroke="#201005" strokeWidth="7" strokeDasharray="12 6" />
              <circle cx={area.x + "%"} cy={area.y + "%"} r="11" fill="#6efaff" stroke="#131923" strokeWidth="5" />
            </>}
            <circle cx={gate.x + "%"} cy={gate.y + "%"} r="15" fill="#b91814" stroke="#fff1ae" strokeWidth="6" />
          </svg>
        </div>
      </div>
      <p>{trail && <><span style={{color:"#6efaff"}}>●</span> {area.start[lang]} → </>}<a href={gate.url} target="_blank" rel="noreferrer">{dungeonText(ru).entrance} · {gate.x}, {gate.y} ↗</a></p>
      {trail && <small>{dungeonText(ru).bearingNote}</small>}
    </dialog>
  </>;
}
