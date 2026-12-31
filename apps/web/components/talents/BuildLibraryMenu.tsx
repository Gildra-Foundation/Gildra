"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Plus, Save, Trash2 } from "lucide-react";
import { BUILD_NAME_LIMIT, type SavedBuild } from "./savedBuilds";
import type { TalentCalculatorCopy } from "./talentCalculatorCopy";
import panels from "./talentPanels.module.css";
import bench from "./talentWorkbench.module.css";

type Props = {
  name: string;
  builds: SavedBuild[];
  activeId: string | null;
  canSave: boolean;
  copy: TalentCalculatorCopy;
  onRename: (name: string) => void;
  onNew: () => void;
  onSave: (asCopy: boolean) => void;
  /** False: the saved build cannot be read and the menu stays open. */
  onLoad: (build: SavedBuild) => boolean;
  onDelete: (build: SavedBuild) => void;
};

export function BuildLibraryMenu({ name, builds, activeId, canSave, copy, onRename, onNew, onSave, onLoad, onDelete }: Props) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const items = () => [...box.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled), [role="menu"] input') ?? []];
    const focusItem = (index: number) => { const all = items(); all[(index + all.length) % all.length]?.focus(); };
    const close = () => { setOpen(false); trigger.current?.focus(); };
    const onKeyDown = (event: KeyboardEvent) => {
      const current = items().indexOf(document.activeElement as HTMLElement);
      const go = (index: number) => { event.preventDefault(); focusItem(index); };
      if (event.key === "Escape") { event.preventDefault(); close(); }
      else if (event.key === "Tab") go(current + (event.shiftKey ? -1 : 1));
      else if (document.activeElement instanceof HTMLInputElement) return;
      else if (event.key === "ArrowDown") go(current + 1);
      else if (event.key === "ArrowUp") go(current < 0 ? -1 : current - 1);
      else if (event.key === "Home") go(0);
      else if (event.key === "End") go(-1);
    };
    const onPointerDown = (event: PointerEvent) => { if (!box.current?.contains(event.target as Node)) close(); };
    const first = window.requestAnimationFrame(() => focusItem(0));
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => { window.cancelAnimationFrame(first); window.removeEventListener("keydown", onKeyDown); window.removeEventListener("pointerdown", onPointerDown); };
  }, [open]);

  const item = { type: "button", role: "menuitem", tabIndex: -1 } as const;
  return <div ref={box}>
    <button ref={trigger} className={bench.select} type="button" aria-label={copy.buildSelectAria(name)} aria-haspopup="menu" aria-controls="tc-loadout-menu" aria-expanded={open} onClick={() => setOpen(!open)}><span><b>{name}</b></span><ChevronDown /></button>
    {open ? <div className={panels.popover} id="tc-loadout-menu" role="menu" aria-label={copy.libraryLabel}>
      <div className={panels.popoverHead}><span><b>{copy.libraryTitle}</b></span><button {...item} onClick={() => { onNew(); setOpen(false); }}><Plus />{copy.newBuild}</button></div>
      <label className={panels.buildName}><span>{copy.buildNameLabel}</span><input value={name} maxLength={BUILD_NAME_LIMIT} onChange={(event) => onRename(event.target.value)} /></label>
      <div className={panels.buildActions}>
        <button {...item} disabled={!canSave} onClick={() => { onSave(false); setOpen(false); }}><Save />{activeId ? copy.saveChanges : copy.saveBuild}</button>
        <button {...item} disabled={!canSave} onClick={() => { onSave(true); setOpen(false); }}>{copy.saveCopy}</button>
      </div>
      <div className={panels.buildList} role="group" aria-label={copy.savedBuildsLabel}>
        {builds.map((build) => <div className={panels.buildRow} data-active={build.id === activeId || undefined} key={build.id}>
          <button {...item} onClick={() => { if (onLoad(build)) setOpen(false); }}><span>{build.name}</span><small>{new Date(build.savedAt).toLocaleDateString(copy.locale)}</small></button>
          <button {...item} aria-label={copy.deleteBuildAria(build.name)} onClick={() => onDelete(build)}><Trash2 /></button>
        </div>)}
        {!builds.length ? <p>{copy.noSavedBuilds}</p> : null}
      </div>
    </div> : null}
  </div>;
}
