"use client";

import { memo, startTransition, useCallback, useEffect, useId, useMemo, useRef, useState, type DragEvent } from "react";
import dynamic from "next/dynamic";
import { Keyboard, ListOrdered, Pause, Play, Plus, RotateCcw, X } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import type { RotationAbility, RotationCast, RotationCooldownWindow, RotationSimulationResult } from "@/lib/platform/rotation/types";
import { AbilityIcon } from "./AbilityIcon";
import { ACTION_BAR_COLUMNS, ACTION_BAR_ROWS, actionBarKeyLabel } from "./actionBarLayout";
import { useActionBarLayout } from "./useActionBarLayout";
import { RotationCursorValueContext, useRotationCursorRef } from "./rotationCursorContext";
import lab from "./rotationLab.module.css";
import styles from "./rotationBar.module.css";
import { combatActionBarCopy } from "./combatActionBarCopy";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";

const ActionBarBindingEditor = dynamic(
  () => import("./ActionBarBindingEditor").then((module) => module.ActionBarBindingEditor),
);
const AbilityCatalog = dynamic(
  () => import("./AbilityCatalog").then((module) => module.AbilityCatalog),
);

const stamp = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

function resourceAt(result: RotationSimulationResult, cursor: number) {
  const track = result.resources?.[0];
  if (!track?.points.length) return null;
  const point = track.points[Math.max(0, upperBoundByTime(track.points, cursor + .01) - 1)];
  return {
    label: track.label,
    maximum: track.maximum,
    current: Math.round((point.value / 100) * track.maximum),
    percent: Math.max(0, Math.min(100, point.value)),
  };
}

function upperBoundByTime<T extends { time: number }>(items: readonly T[], time: number) {
  let low = 0;
  let high = items.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (items[middle].time <= time) low = middle + 1;
    else high = middle;
  }
  return low;
}

function lowerBoundByTime<T extends { time: number }>(items: readonly T[], time: number) {
  let low = 0;
  let high = items.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (items[middle].time < time) low = middle + 1;
    else high = middle;
  }
  return low;
}

function upperBoundByNumber(items: readonly number[], value: number) {
  let low = 0;
  let high = items.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (items[middle] <= value) low = middle + 1;
    else high = middle;
  }
  return low;
}

function castsAt(casts: readonly RotationCast[], cursor: number) {
  const nextIndex = lowerBoundByTime(casts, cursor - .03);
  const lastIndex = upperBoundByTime(casts, cursor + .03) - 1;
  return {
    next: nextIndex >= casts.length ? null : casts[nextIndex],
    last: lastIndex < 0 ? null : casts[lastIndex],
  };
}

function cooldownAt(cooldown: RotationCooldownWindow | undefined, cursor: number) {
  if (!cooldown?.duration) return null;
  const useIndex = upperBoundByNumber(cooldown.uses, cursor + .01) - 1;
  if (useIndex < 0) return null;
  const lastUse = cooldown.uses[useIndex];
  const remaining = Math.max(0, cooldown.duration - (cursor - lastUse));
  return remaining > .05 ? { remaining } : null;
}

type ActionBarSlotProps = {
  position: number;
  ability?: RotationAbility;
  cooldownRemaining: string | null;
  cooldownExact: string | null;
  binding: string;
  recommended: boolean;
  justCast: boolean;
  keyLabel: string;
  bindingLabel: string;
  bindingMode: boolean;
  bindingSelected: boolean;
  catalogOpen: boolean;
  actionBarReady: boolean;
  copy: (typeof combatActionBarCopy)["en"];
  slotRef: (node: HTMLButtonElement | null) => void;
  onDragStart: (event: DragEvent<HTMLButtonElement>, abilityId: string) => void;
  onDrop: (event: DragEvent<HTMLDivElement>, position: number) => void;
  onSelect: (position: number, abilityId?: string) => void;
  onRemove: (position: number) => void;
};

const ActionBarSlot = memo(function ActionBarSlot({
  position, ability, cooldownRemaining, cooldownExact, binding, recommended, justCast, keyLabel, bindingLabel,
  bindingMode, bindingSelected, catalogOpen, actionBarReady, copy, slotRef, onDragStart, onDrop, onSelect, onRemove,
}: ActionBarSlotProps) {
  return (
    <div className={styles.cell} data-binding-selected={bindingSelected || undefined} onDragOver={(event) => { if (!bindingMode) { event.preventDefault(); event.dataTransfer.dropEffect = "move"; } }} onDrop={(event) => { if (!bindingMode) onDrop(event, position); }}>
      {ability ? <>
        <button ref={slotRef} type="button" className={styles.slot} draggable={!bindingMode && actionBarReady} data-recommended={recommended || undefined} data-cast={justCast || undefined} data-cooldown={cooldownRemaining !== null || undefined}
          onDragStart={(event) => onDragStart(event, ability.id)} onClick={() => onSelect(position, ability.id)}
          title={`${ability.name} · ${binding || copy.unbound}${ability.hint ? ` — ${ability.hint}` : ""}`}
          aria-label={bindingMode ? bindingLabel : `${ability.name}, ${keyLabel}${cooldownExact ? `, ${cooldownExact} ${copy.unitS}` : ""}`}>
          <AbilityIcon ability={ability} size="lg" />
          {cooldownRemaining !== null ? <strong>{cooldownRemaining}</strong> : null}
          <kbd>{keyLabel}</kbd>
        </button>
        {catalogOpen ? <button type="button" className={styles.remove} onClick={() => onRemove(position)} aria-label={`${copy.removeFromBar}: ${ability.name}`}><X /></button> : null}
      </> : <button ref={slotRef} type="button" className={styles.slot} data-empty="" disabled={!actionBarReady} onClick={() => onSelect(position)} title={binding || copy.unbound} aria-label={bindingMode ? bindingLabel : `${copy.addAbilityToSlot} ${position + 1}`}><Plus aria-hidden="true" /><kbd>{keyLabel}</kbd></button>}
    </div>
  );
});

export function CombatActionBar({
  abilities, rules, result, fightLength, lang, stale, slug, storageScope, characterSlug, dataMode,
  onCursor,
}: {
  abilities: RotationAbility[];
  rules: string[];
  result: RotationSimulationResult | null;
  fightLength: number;
  lang: Lang;
  stale: boolean;
  slug: string;
  storageScope: string;
  characterSlug?: string;
  dataMode: "fixture" | "battle-net";
  onCursor: (value: number) => void;
}) {
  const ru = lang === "ru";
  const copy = combatActionBarCopy[lang];
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(2);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [preferredSlot, setPreferredSlot] = useState<number | undefined>();
  const [bindingMode, setBindingMode] = useState(false);
  const [bindingPosition, setBindingPosition] = useState<number | null>(null);
  const [bindingNotice, setBindingNotice] = useState("");
  const bindingToggleRef = useRef<HTMLButtonElement>(null);
  const slotRefs = useRef(new Map<number, HTMLButtonElement>());
  const slotRefCallbacks = useRef(new Map<number, (node: HTMLButtonElement | null) => void>());
  const catalogId = useId();
  const catalogToggleRef = useRef<HTMLButtonElement>(null);
  const closeCatalog = useCallback(() => { setCatalogOpen(false); setPreferredSlot(undefined); catalogToggleRef.current?.focus({ preventScroll: true }); }, []);
  const actionBar = useActionBarLayout({ abilities, rules, slug, storageScope, characterSlug, dataMode });
  const actionBarRef = useRef(actionBar);
  actionBarRef.current = actionBar;
  const cursorRef = useRotationCursorRef();
  const slotRefForPosition = useCallback((position: number) => {
    let callback = slotRefCallbacks.current.get(position);
    if (!callback) {
      callback = (node) => {
        if (node) slotRefs.current.set(position, node);
        else slotRefs.current.delete(position);
      };
      slotRefCallbacks.current.set(position, callback);
    }
    return callback;
  }, []);
  const duration = result?.fightLengthSeconds ?? fightLength;

  useEffect(() => {
    if (!playing || !result) return;
    let previous = performance.now();
    const timer = window.setInterval(() => {
      const current = performance.now();
      const next = Math.min(result.fightLengthSeconds, cursorRef.current + (current - previous) / 1000 * speed);
      previous = current;
      cursorRef.current = next;
      startTransition(() => onCursor(next));
      if (next >= result.fightLengthSeconds) setPlaying(false);
    }, 80);
    return () => window.clearInterval(timer);
  }, [onCursor, playing, result, speed]);
  useEffect(() => { if (!result || stale) setPlaying(false); }, [result, stale]);

  const byId = useMemo(() => new Map(abilities.map((ability) => [ability.id, ability])), [abilities]);
  const slotsByPosition = useMemo(() => new Map(actionBar.slots.map((slot) => [slot.position, slot])), [actionBar.slots]);
  // Rows without abilities are only drop targets: they appear while the ability list
  // or key binding is open, never as empty strips.
  const visibleRows = useMemo(() => Array.from({ length: ACTION_BAR_ROWS }, (_, rowIndex) => rowIndex).filter((rowIndex) => (
    rowIndex === 0 || catalogOpen || bindingMode
    || Array.from({ length: ACTION_BAR_COLUMNS }, (_, columnIndex) => slotsByPosition.get(rowIndex * ACTION_BAR_COLUMNS + columnIndex)).some((slot) => slot && byId.has(slot.abilityId))
  )), [bindingMode, byId, slotsByPosition, catalogOpen]);
  const casts = useMemo(() => [...(result?.casts ?? [])].filter((cast) => cast.lane !== "proc").sort((left, right) => left.time - right.time), [result?.casts]);
  const cooldownsByAbility = useMemo(() => new Map((result?.cooldowns ?? []).map((cooldown) => [cooldown.abilityId, cooldown])), [result?.cooldowns]);
  const labelAt = (position: number) => byId.get(slotsByPosition.get(position)?.abilityId ?? "")?.name ?? combatActionBarCopy[lang].emptySlot;
  const jumpToAbility = useCallback((abilityId: string) => {
    if (!result) return;
    const cursor = cursorRef.current;
    const next = casts.find((cast) => cast.abilityId === abilityId && cast.time > cursor + .05)
      ?? casts.find((cast) => cast.abilityId === abilityId);
    if (next) onCursor(next.time);
  }, [casts, cursorRef, onCursor, result]);
  const openCatalog = useCallback((position?: number) => {
    setPreferredSlot(position);
    setCatalogOpen(true);
  }, []);
  const selectActionBarSlot = useCallback((position: number, abilityId?: string) => {
    if (bindingMode) setBindingPosition(position);
    else if (abilityId) jumpToAbility(abilityId);
    else openCatalog(position);
  }, [bindingMode, jumpToAbility, openCatalog]);
  const dragAbility = useCallback((event: DragEvent<HTMLButtonElement>, abilityId: string) => {
    event.dataTransfer.effectAllowed = "copyMove";
    event.dataTransfer.setData("application/x-gildra-ability", abilityId);
    event.dataTransfer.setData("text/plain", abilityId);
  }, []);
  const dropAbility = useCallback((event: DragEvent<HTMLDivElement>, position: number) => {
    event.preventDefault();
    const abilityId = event.dataTransfer.getData("application/x-gildra-ability") || event.dataTransfer.getData("text/plain");
    if (byId.has(abilityId)) actionBarRef.current.placeAbility(abilityId, position);
  }, [byId]);
  const removeFromActionBar = useCallback((position: number) => actionBarRef.current.removeAt(position), []);
  const closeBinding = () => {
    setBindingPosition(null);
    if (bindingPosition !== null) slotRefs.current.get(bindingPosition)?.focus({ preventScroll: true });
  };
  const saveBinding = (key: string) => {
    if (bindingPosition === null) return;
    actionBar.bindAt(bindingPosition, key);
    setBindingNotice(ru ? `Ячейка ${bindingPosition + 1}: ${key || "бинд снят"}.` : `Slot ${bindingPosition + 1}: ${key || "binding cleared"}.`);
    closeBinding();
  };

  const addFromCatalog = (abilityId: string) => { actionBar.placeAbility(abilityId, preferredSlot); setPreferredSlot(undefined); };

  const saveState = !actionBar.ready ? copy.loadingLayout : actionBar.syncState === "saving" ? copy.saving : actionBar.syncState === "offline" ? copy.savedLocally : null;

  return (
    <section className={`${lab.panel} ${styles.deck}`} aria-labelledby="action-bar-title" onKeyDown={(event) => {
      if (bindingMode && bindingPosition === null && event.key === "Escape") { event.preventDefault(); setBindingMode(false); bindingToggleRef.current?.focus(); }
    }}>
      <header className={lab.panelHeader}>
        <h2 id="action-bar-title">{copy.characterActionBar}</h2>
        {saveState ? <span className={lab.muted} role="status">{saveState}</span> : null}
        <div className={lab.buttonRow}>
          <button ref={bindingToggleRef} type="button" aria-pressed={bindingMode} disabled={!actionBar.ready} onClick={() => { setBindingMode(!bindingMode); setBindingPosition(null); setBindingNotice(""); setCatalogOpen(false); setPlaying(false); }}><Keyboard aria-hidden="true" />{bindingMode ? copy.doneBinding : copy.keyBindings}</button>
          <button type="button" disabled={bindingMode || !actionBar.ready} onClick={actionBar.organize} title={copy.compactAbilitiesBindingsStay}><ListOrdered aria-hidden="true" />{copy.arrange}</button>
          <button type="button" disabled={bindingMode || !actionBar.ready} onClick={actionBar.reset} title={copy.restoreDefaultAbilitiesAnd}><RotateCcw aria-hidden="true" />{copy.reset}</button>
          <button ref={catalogToggleRef} type="button" disabled={bindingMode || !actionBar.ready} aria-expanded={catalogOpen} aria-controls={catalogOpen ? catalogId : undefined} onClick={() => catalogOpen ? closeCatalog() : openCatalog()}><Plus aria-hidden="true" />{catalogOpen ? copy.hideAbilities : copy.addAbilities}</button>
        </div>
      </header>

      {bindingMode ? <p className={lab.muted} role="status">{bindingNotice} {copy.selectAnySlotBelow}</p> : null}
      {bindingMode && bindingPosition !== null ? <ActionBarBindingEditor key={bindingPosition} position={bindingPosition} label={labelAt(bindingPosition)} bindings={actionBar.bindings} labelAt={labelAt} ru={ru} onApply={saveBinding} onClose={closeBinding} /> : null}

      <RotationCursorValueContext.Consumer>{(cursor) => {
        const { next: nextCast, last: lastCast } = castsAt(casts, cursor);
        const activeProcs = (result?.procs ?? []).filter((proc) => cursor >= proc.time && cursor <= proc.time + proc.duration);
        const resource = result ? resourceAt(result, cursor) : null;
        return <>
          <div className={styles.bar} data-binding-mode={bindingMode || undefined}>
            {visibleRows.map((rowIndex) => <div className={styles.row} key={rowIndex} role="group" aria-label={copy.barRow(rowIndex + 1)}>
              {Array.from({ length: ACTION_BAR_COLUMNS }, (_, columnIndex) => {
                const position = rowIndex * ACTION_BAR_COLUMNS + columnIndex;
                const slot = slotsByPosition.get(position);
                const ability = slot ? byId.get(slot.abilityId) : undefined;
                const cooldown = ability && result ? cooldownAt(cooldownsByAbility.get(ability.id), cursor) : null;
                return <ActionBarSlot key={position} position={position} ability={ability}
                  cooldownRemaining={cooldown ? cooldown.remaining >= 10 ? String(Math.ceil(cooldown.remaining)) : cooldown.remaining.toFixed(1) : null}
                  cooldownExact={cooldown ? cooldown.remaining.toFixed(1) : null}
                  binding={actionBar.bindings[position] ?? ""} keyLabel={actionBarKeyLabel(actionBar.bindings[position] ?? "") || "—"}
                  recommended={Boolean(ability && nextCast?.abilityId === ability.id)} justCast={Boolean(ability && lastCast?.abilityId === ability.id && cursor - lastCast.time < .42)}
                  bindingLabel={`${copy.bindKey}: ${labelAt(position)} (${position + 1})`} bindingMode={bindingMode} bindingSelected={bindingPosition === position}
                  catalogOpen={catalogOpen} actionBarReady={actionBar.ready} copy={copy} slotRef={slotRefForPosition(position)}
                  onDragStart={dragAbility} onDrop={dropAbility} onSelect={selectActionBarSlot} onRemove={removeFromActionBar} />;
              })}
            </div>)}
          </div>
          {result ? <>
            <dl className={styles.readout}>
              <div><dt>{copy.nextAction}</dt><dd>{nextCast ? byId.get(nextCast.abilityId)?.name ?? nextCast.abilityId : "—"}</dd></div>
              <div><dt>{resource?.label ?? copy.resource}</dt><dd>{resource ? `${resource.current} / ${resource.maximum}` : "—"}</dd></div>
              <div><dt>{copy.activeProcsBuffs}</dt><dd>{activeProcs.length ? activeProcs.map((proc) => proc.name).join(" · ") : "—"}</dd></div>
            </dl>
            <footer className={styles.playback}>
              <button type="button" disabled={stale} onClick={() => { if (cursor >= duration) onCursor(0); setPlaying((value) => !value); }} aria-label={playing ? copy.pause : copy.play}>{playing ? <Pause /> : <Play />}</button>
              <button type="button" onClick={() => { setPlaying(false); onCursor(0); }} aria-label={copy.restart}><RotateCcw /></button>
              <AtlasSelect value={speed} onChange={(event) => setSpeed(Number(event.target.value))} aria-label={copy.playbackSpeed}><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option></AtlasSelect>
              <time>{stamp(cursor)}</time>
              <input type="range" aria-label={copy.simulationPosition} min="0" max={duration} step="0.1" value={Math.min(cursor, duration)} onChange={(event) => { setPlaying(false); onCursor(Number(event.target.value)); }} />
              <time>{stamp(duration)}</time>
            </footer>
          </> : null}
        </>;
      }}</RotationCursorValueContext.Consumer>

      {catalogOpen ? <div id={catalogId}><AbilityCatalog abilities={abilities} assignedIds={actionBar.assignedIds} lang={lang} onClose={closeCatalog} onAdd={addFromCatalog} /></div> : null}
    </section>
  );
}
