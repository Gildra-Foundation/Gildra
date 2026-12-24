"use client";

import type { ReactNode } from "react";
import { Dices, Download, Eraser, Link2, Undo2 } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import { AtlasHidden } from "@gildra/atlas-ui/AtlasHidden";
import { classIds, singleBody, transmogRaces, type TransmogClass, type TransmogRace } from "@/lib/wow/transmog/model";
import { transmogCopy } from "./transmogCopy";
import type { TransmogOutfit } from "./useTransmogOutfit";
import styles from "./transmog.module.css";

/** One of the studio's glass icon tools: the label is the tooltip and the accessible name. */
function ToolButton({ label, icon, ...rest }: { label: string; icon: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement> & Record<`data-${string}`, string>) {
  return <AtlasButton variant="ghost" className={styles.tool} icon={icon} title={label} {...rest}><AtlasHidden>{label}</AtlasHidden></AtlasButton>;
}

/** Whom to dress, and what to do with the whole outfit. */
export function TransmogToolbar({ lang, outfit, onShare, download }: {
  lang: "ru" | "en"; outfit: TransmogOutfit; onShare: () => void;
  download: { ready: boolean; busy: boolean; label: string; size: string; onClick: () => void };
}) {
  const c = transmogCopy[lang], { state, patch } = outfit;
  return (
    <div className={styles.toolbar}>
      <div className={styles.identity}>
        <label className={styles.toolbarField} data-field="race">
          <AtlasHidden>{c.race}</AtlasHidden>
          <AtlasSelect value={state.race} aria-label={c.race} onChange={(event) => patch({ race: event.target.value as TransmogRace })} data-transmog-race>
            {transmogRaces.map((race) => <option key={race.id} value={race.id}>{c.races[race.id]}</option>)}
          </AtlasSelect>
        </label>
        {singleBody(state.race) ? null : (
          <div className={styles.segmented} role="group" aria-label={c.gender}>
            <button type="button" aria-pressed={state.gender === "m"} onClick={() => patch({ gender: "m" })} aria-label={c.male} title={c.male}>♂</button>
            <button type="button" aria-pressed={state.gender === "f"} onClick={() => patch({ gender: "f" })} aria-label={c.female} title={c.female}>♀</button>
          </div>
        )}
        <label className={styles.toolbarField} data-field="class">
          <AtlasHidden>{c.cls}</AtlasHidden>
          <AtlasSelect value={state.cls} aria-label={c.cls} onChange={(event) => patch({ cls: event.target.value as TransmogClass | "" })} data-transmog-class>
            <option value="">{c.anyClass}</option>
            {classIds.map((entry) => <option key={entry.slug} value={entry.slug}>{c.classes[entry.slug]}</option>)}
          </AtlasSelect>
        </label>
      </div>
      <div className={styles.actions}>
        <div className={styles.tools}>
          <ToolButton label={`${c.undo} (Z)`} icon={<Undo2 aria-hidden />} onClick={outfit.undo} disabled={!outfit.canUndo} aria-keyshortcuts="Z" />
          <ToolButton label={c.randomize} icon={<Dices aria-hidden />} onClick={() => void outfit.randomize()} disabled={outfit.rolling} aria-busy={outfit.rolling || undefined} data-transmog-random="" />
          <ToolButton label={c.reset} icon={<Eraser aria-hidden />} onClick={outfit.reset} />
          <ToolButton label={c.share} icon={<Link2 aria-hidden />} onClick={onShare} data-transmog-share="" />
        </div>
        <AtlasButton variant="primary" className={styles.download} icon={<Download aria-hidden />} onClick={download.onClick} disabled={!download.ready || download.busy}
          aria-busy={download.busy || undefined}
          title={download.ready ? `${c.download(download.label)} · ${download.size}` : c.downloadWait} data-transmog-download>
          {download.busy ? c.saving : <>{c.downloadShort}<span className={styles.actionFormat}> {download.label}</span></>}
        </AtlasButton>
      </div>
    </div>
  );
}
