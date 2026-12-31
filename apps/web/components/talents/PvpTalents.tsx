"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Check, Plus, Search } from "lucide-react";
import type { PvPTalent } from "@/lib/talentCalculatorTypes";
import { UNVERIFIED_ICON } from "@/lib/talentIcons";
import type { PvpSlots } from "@/lib/talentLoadoutState";
import type { TalentCalculatorCopy, TalentCopyLang } from "./talentCalculatorCopy";
import { TalentDescription } from "./TalentDescription";
import { TalentDialog } from "./TalentDialog";
import type { TalentTipHandle } from "./TalentTip";
import panels from "./talentPanels.module.css";
import treeStyles from "./talentTree.module.css";
import bench from "./talentWorkbench.module.css";

const SLOTS = [0, 1, 2];
/** How long the tooltip stays away after a pick: the focus returns to the slot under the pointer. */
const QUIET_MS = 650;

type Talents = ReadonlyMap<number, PvPTalent>;
const talentIn = (talents: Talents, pvp: PvpSlots, slot: number) => talents.get(pvp[slot] ?? -1);

function PvpIcon({ talent, lazy }: { talent: PvPTalent; lazy?: boolean }) {
  return <img src={talent.iconUrl || UNVERIFIED_ICON} alt="" loading={lazy ? "lazy" : undefined} decoding={lazy ? "async" : undefined} data-icon-source={talent.iconSource}
    onError={({ currentTarget: image }) => { image.src = UNVERIFIED_ICON; image.dataset.iconSource = "fallback"; }} />;
}

type SlotsProps = {
  talents: Talents;
  pvp: PvpSlots;
  /** The slot whose picker is open; the focus returns to it when the picker closes. */
  openSlot: number | null;
  tip: RefObject<TalentTipHandle | null>;
  copy: TalentCalculatorCopy;
  onOpen: (slot: number) => void;
  onClear: (slot: number) => void;
};

export function PvpSlotRow({ talents, pvp, openSlot, tip, copy, onOpen, onClear }: SlotsProps) {
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const opened = useRef<{ slot: number; talent: number | null } | null>(null);
  const quiet = useRef(false);

  useEffect(() => {
    if (openSlot !== null) { opened.current ??= { slot: openSlot, talent: pvp[openSlot] }; return; }
    const from = opened.current;
    if (!from) return;
    opened.current = null;
    if (pvp[from.slot] !== from.talent) {
      quiet.current = true;
      window.setTimeout(() => { quiet.current = false; }, QUIET_MS);
    }
    const frame = window.requestAnimationFrame(() => buttons.current[from.slot]?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [openSlot, pvp]);

  return <div className={bench.pvpSlots}>
    {SLOTS.map((slot) => {
      const talent = talentIn(talents, pvp, slot);
      const show = (anchor: HTMLElement) => { if (talent && !quiet.current) tip.current?.show(`pvp:${talent.externalId}`, anchor); };
      const hide = () => tip.current?.hide();
      return <button
        className={panels.slot}
        key={slot}
        ref={(element) => { buttons.current[slot] = element; }}
        type="button"
        disabled={!talents.size}
        data-pvp-slot={slot}
        data-pvp-id={talent?.externalId}
        aria-label={copy.pvpSlotAria(slot + 1, talent?.name)}
        aria-haspopup="dialog"
        aria-controls={openSlot === null ? undefined : "tc-pvp-picker"}
        aria-expanded={openSlot === slot}
        onPointerEnter={(event) => { if (event.pointerType !== "touch") show(event.currentTarget); }}
        onPointerLeave={hide}
        onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) show(event.currentTarget); }}
        onBlur={hide}
        onClick={() => { hide(); onOpen(slot); }}
        onContextMenu={(event) => { if (!talent) return; event.preventDefault(); hide(); onClear(slot); }}
      >
        {talent?.iconUrl ? <PvpIcon talent={talent} lazy /> : <Plus aria-hidden="true" />}
      </button>;
    })}
  </div>;
}

/** Arrows, Home and End walk the options; the arrow down leaves the search field for the first one. */
function walkOptions(key: string, dialog: HTMLElement) {
  const options = [...dialog.querySelectorAll<HTMLButtonElement>("[data-pvp-option]:not([disabled])")];
  const index = options.indexOf(document.activeElement as HTMLButtonElement);
  const go = (next: number) => { options[(next + options.length) % options.length]?.focus(); return true; };
  if (index < 0) return key === "ArrowDown" && Boolean(document.activeElement?.matches("[data-pvp-search]")) && go(0);
  switch (key) {
    case "ArrowDown": case "ArrowRight": return go(index + 1);
    case "ArrowUp": case "ArrowLeft": return go(index - 1);
    case "Home": return go(0);
    case "End": return go(-1);
    default: return false;
  }
}

type PickerProps = {
  talents: Talents;
  pvp: PvpSlots;
  slot: number;
  specName: string;
  copy: TalentCalculatorCopy;
  onChoose: (externalId: number) => void;
  onClear: () => void;
  onClose: () => void;
};

export function PvpPicker({ talents, pvp, slot, specName, copy, onChoose, onClear, onClose }: PickerProps) {
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const wanted = query.trim().toLowerCase();
    return [...talents.values()].filter((talent) => !wanted || `${talent.name} ${talent.description}`.toLowerCase().includes(wanted));
  }, [query, talents]);
  const taken = (talent: PvPTalent) => { const at = pvp.indexOf(talent.externalId); return at >= 0 && at !== slot; };
  const current = talentIn(talents, pvp, slot);
  const firstFree = shown.find((talent) => !taken(talent));
  return <TalentDialog id="tc-pvp-picker" className={panels.picker} titleId="tc-pvp-picker-title" heading={current ? copy.pvpReplaceTitle : copy.pvpChooseTitle} closeLabel={copy.closePvpPicker} onClose={onClose} focus="[data-pvp-search]" onKey={walkOptions}>
    <div className={panels.pickerSlots} role="list" aria-label={copy.currentPvpSlots}>
      {SLOTS.map((index) => {
        const talent = talentIn(talents, pvp, index);
        return <span role="listitem" data-active={index === slot || undefined} key={index}>{talent?.iconUrl ? <img src={talent.iconUrl} alt="" /> : <b>{index + 1}</b>}<small>{talent?.name ?? copy.freeSlot}</small></span>;
      })}
    </div>
    <label className={bench.search}><Search aria-hidden="true" /><span className="sr-only">{copy.searchPvp}</span><input data-pvp-search type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={copy.searchPvpPlaceholder} /></label>
    <div className={panels.options} role="listbox" aria-label={copy.pvpOptionsLabel(specName)}>
      {shown.map((talent) => {
        const disabled = taken(talent);
        const selected = pvp[slot] === talent.externalId;
        const takenSlot = pvp.indexOf(talent.externalId) + 1;
        return <button
          className={panels.option}
          key={talent.externalId}
          type="button"
          data-pvp-option="true"
          data-pvp-picker-id={talent.externalId}
          role="option"
          tabIndex={talent === firstFree ? 0 : -1}
          aria-selected={selected}
          disabled={disabled}
          aria-describedby={`pvp-effect-${talent.externalId}`}
          aria-label={disabled ? copy.pvpTakenAria(talent.name, takenSlot) : talent.name}
          onClick={() => onChoose(talent.externalId)}
        >
          <PvpIcon talent={talent} />
          <span className={panels.optionCopy}><strong>{talent.name}</strong><small id={`pvp-effect-${talent.externalId}`}>{talent.description}</small></span>
          <span className={panels.optionState}>{selected ? <><Check aria-hidden="true" />{copy.pvpPicked}</> : disabled ? copy.pvpSlotN(takenSlot) : copy.pvpPick}</span>
        </button>;
      })}
      {!shown.length ? <div className={panels.empty} role="status"><strong>{copy.nothingFound}</strong><button type="button" className={panels.button} onClick={() => setQuery("")}>{copy.resetSearch}</button></div> : null}
    </div>
    <footer><button type="button" className={panels.button} data-pvp-remove="true" onClick={() => { onClear(); onClose(); }} disabled={!current}>{copy.removeFromSlot(slot + 1)}</button></footer>
  </TalentDialog>;
}

export function PvpCard({ talent, copy, lang }: { talent: PvPTalent; copy: TalentCalculatorCopy; lang: TalentCopyLang }) {
  return <div className={treeStyles.card}>
    <div className={treeStyles.cardHead}><img src={talent.iconUrl || UNVERIFIED_ICON} alt="" width={40} height={40} /><div><b>{talent.name}</b><span>{copy.pvpTalent}</span></div></div>
    <TalentDescription talent={talent} locale={lang} />
  </div>;
}
