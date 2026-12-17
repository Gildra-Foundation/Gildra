"use client";
import { EntranceLink } from "../EntranceLink";
import { useRef } from "react";
import { Expand, X, MapPin, Bird } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import type { Lang } from "@/lib/i18n-paths";
import { instanceName } from "../instanceLocalization";
import { approach, type RaidId } from "./raidInfo";
import { loreCopy } from "./loreCopy";
import { raidCopy } from "./raidCopy";
import s from "./raid.module.css";

export function RaidMap({ slug, lang }: { slug: RaidId; lang: Lang }) {
  const ref = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const c = raidCopy[lang];
  const { zone, map, gate, flight } = approach[slug];
  const lore = loreCopy[lang][slug];
  const zoneName = instanceName(zone, lang);
  const points = [
    { at: gate, label: slug === "onyxias-lair" ? c.gate : c.approximate, Icon: MapPin },
    { at: flight, label: slug === "onyxias-lair" ? c.theramore : c.flight, Icon: Bird },
  ];
  const image = <span className={s.map}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={"/images/wow/forever/raids/map-" + map + ".webp"} alt={zoneName} width={1002} height={668} />
    {points.map(({at, Icon, label}) => <span className={s.pin} key={label} title={label} style={{ left: at[0]+"%", top: at[1]+"%" }}><Icon /></span>)}
  </span>;
  return <div>
    <button className={s.expand} type="button" aria-label={c.zoom} aria-haspopup="dialog" onClick={() => {
      ref.current?.showModal();
      const node = viewport.current;
      if (node) node.scrollTo(node.scrollWidth * gate[0] / 100 - node.clientWidth / 2, node.scrollHeight * gate[1] / 100 - node.clientHeight / 2);
    }}>
      {image}<Expand />
    </button>
    <dialog className={s.dialog} ref={ref} aria-label={zoneName}>
      <div><strong>{zoneName}</strong><AtlasButton size="sm" aria-label={c.close} onClick={() => ref.current?.close()}><X /></AtlasButton></div>
      <div ref={viewport} className={s.viewport}>{image}</div>
    </dialog>
    <div className={s.legend}>{points.map(({at, Icon, label}) => <span key={label}><Icon />{label} · {at.join(", ")}</span>)}</div>
    <EntranceLink slug={slug} lang={lang} />
    <div className={s.history}>
      <h3>{lore.title}</h3>
      <p>{lore.story}</p>
    </div>
  </div>;
}
