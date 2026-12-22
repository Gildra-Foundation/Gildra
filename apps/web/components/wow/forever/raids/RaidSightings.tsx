"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import type { Lang } from "@/lib/i18n-paths";
import { MapViewport } from "../../shared/dungeons/foreverMap/MapViewport";
import { enemyCopy } from "./enemyCopy";
import s from "./raid.module.css";

/** Where an enemy was met: dots on the plan of the raid. */
export function RaidSightings({ plan, lang, name, positions, label, icon }: {
  plan: { art: string } & Record<Lang, string>; lang: Lang; name: string; positions: number[][]; label: string; icon: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, set] = useState(false);
  useEffect(() => { if (open) dialog.current?.showModal(); }, [open]);
  return <>
    <button type="button" className={s.places} aria-haspopup="dialog" aria-label={`${label} · ${name}`} title={label} onClick={() => set(true)}>{icon}</button>
    {open && <dialog ref={dialog} onClose={() => set(false)} className={s.modal} aria-label={name}>
      <header><strong>{name}</strong><button type="button" className={s.places} aria-label={enemyCopy[lang].close} onClick={() => dialog.current?.close()}><X aria-hidden="true" size={18} /></button></header>
      <MapViewport src={"/images/wow/forever/raids/interior/" + plan.art} lang={lang} width={1024} height={683} label={`${plan[lang]} · ${name}`} showOriginal={false}>
        {positions.map(([left, top], i) => <i key={i} aria-hidden="true" className={s.dot} style={{ left: `${left}%`, top: `${top}%` }} />)}
      </MapViewport>
    </dialog>}
  </>;
}
