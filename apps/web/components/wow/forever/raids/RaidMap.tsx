"use client";
import { useRef } from "react";
import { Expand, X, MapPin, Bird } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import type { Lang } from "@/lib/i18n-paths";
import { instanceName } from "../instanceLocalization";
import { approach, type RaidId } from "./raidInfo";
import s from "./raid.module.css";

export function RaidMap({ slug, lang }: { slug: RaidId; lang: Lang }) {
  const ref = useRef<HTMLDialogElement>(null);
  const ru = lang === "ru";
  const { zone, map, gate, flight } = approach[slug];
  const zoneName = instanceName(zone, lang);
  const points = [
    { at: gate, label: slug === "onyxias-lair" ? (ru ? "Вход" : "Entrance") : (ru ? "Примерное место входа" : "Approximate entrance"), Icon: MapPin },
    { at: flight, label: slug === "onyxias-lair" ? (ru ? "Терамор" : "Theramore") : (ru ? "Точка перелёта" : "Flight point"), Icon: Bird },
  ];
  const image = <span className={s.map}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={"/images/wow/forever/raids/map-" + map + ".webp"} alt={zoneName} width={1002} height={668} />
    {points.map(({at, Icon, label}) => <span className={s.pin} key={label} title={label} style={{ left: at[0]+"%", top: at[1]+"%" }}><Icon /></span>)}
  </span>;
  return <div>
    <button className={s.expand} type="button" aria-label={ru ? "Увеличить карту" : "Enlarge map"} aria-haspopup="dialog" onClick={() => ref.current?.showModal()}>
      {image}<Expand />
    </button>
    <dialog className={s.dialog} ref={ref} aria-label={zoneName}>
      <div><strong>{zoneName}</strong><AtlasButton size="sm" aria-label={ru ? "Закрыть" : "Close"} onClick={() => ref.current?.close()}><X /></AtlasButton></div>
      <div className={s.viewport}>{image}</div>
    </dialog>
    <div className={s.legend}>{points.map(({at, Icon, label}) => <span key={label}><Icon />{label} · {at.join(", ")}</span>)}</div>
  </div>;
}
