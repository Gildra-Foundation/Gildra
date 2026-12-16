"use client";
import { dungeonText } from "./dungeonCopy";
import { useEffect, useRef, useState } from "react";
import { Box, Maximize2, Minimize2, X } from "lucide-react";
import dynamic from "next/dynamic";
import type { Lang } from "@/lib/i18n-paths";

import { DungeonPortrait } from "./DungeonPortrait";
import styles from "./dungeonModel.module.css";

const Stage = dynamic(() => import("./DungeonModelStage"), { ssr: false });
type Appearance = { variants: { id: number; live: boolean; portrait?: string }[]; reference?: boolean };
type Props = { retailDisplay?: number; appearance?: Appearance; name: string; label: string; portrait: string; lang: Lang };

export function DungeonModel(props: Props) {
  const [open, setOpen] = useState(false);
  const row: Appearance | undefined = props.retailDisplay ? { variants: [{ id: props.retailDisplay, live: true }] } : props.appearance;
  if (!row?.variants.length) return null;
  const similar = row.reference;
  const title = props.lang === "ru" ? (similar ? "Похожий облик в 3D" : "Посмотреть в 3D")
    : (similar ? "Similar appearance in 3D" : "View in 3D");
  return <>
    <button className={styles.launch} type="button" aria-label={`${title} · ${props.label}`} title={title}
      aria-haspopup="dialog" data-model-unit={props.name} onClick={() => setOpen(true)}>
      <Box size={15} aria-hidden />3D
    </button>
    {open && <ModelDialog {...props} model={row} close={() => setOpen(false)} />}
  </>;
}

function ModelDialog({ model, label, portrait: primary, lang, close }: Props & { model: Appearance; close: () => void }) {
  const ru = lang === "ru";
  const dialog = useRef<HTMLDialogElement>(null);
  const [expanded, expand] = useState(false);
  const [variant, choose] = useState(0);
  const actor = model.variants[variant];
  const portrait = actor.portrait ?? primary;
  const [ready, loaded] = useState(false);
  const size = expanded ? (dungeonText(ru).restore) : (dungeonText(ru).fullScreen);
  useEffect(() => {
    const node = dialog.current!;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    node.showModal();
    return () => { node.close(); document.body.style.overflow = previous; };
  }, []);
  return <dialog ref={dialog} className={styles.dialog} data-full={expanded} aria-label={label}
    onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className={styles.shell}>
      <header className={styles.heading}>
        <DungeonPortrait src={portrait} size={44} shape="circle" />
        <div><h3>{label}</h3>
          <small>{model.reference
            ? (actor.live ? dungeonText(ru).similarAppearanceRetail : dungeonText(ru).similarAppearanceClassic)
            : (actor.live ? "WoW Retail" : "WoW Classic")}</small>
        </div>
        <button type="button" title={size} aria-label={size} onClick={() => expand(!expanded)}>
          {expanded ? <Minimize2 /> : <Maximize2 />}
        </button>
        <button type="button" aria-label={dungeonText(ru).backToPortrait} onClick={close}>2D <X /></button>
      </header>
      {model.variants.length > 1 && <div className={styles.variants}>
        {model.variants.map(({ id }, i) => <button key={id} type="button" aria-pressed={i === variant}
          onClick={() => { if (i !== variant) { loaded(false); choose(i); } }}>{dungeonText(ru).model} {i + 1}</button>)}
      </div>}
      <div className={styles.stage}>
        {!ready && <div className={styles.loading} role="status">
          <DungeonPortrait src={portrait} size={112} shape="circle" />
          <span>{dungeonText(ru).loadingModel}</span>
        </div>}
        <Stage retail={actor.live} key={variant} display={actor.id} lang={lang} label={label} loaded={loaded} portrait={portrait} />
      </div>
    </div>
  </dialog>;
}
