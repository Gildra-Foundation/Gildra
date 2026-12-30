"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import clsx from "clsx";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Maximize, Minus, Plus } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasCheckbox, AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import { AtlasSegmented } from "@gildra/atlas-ui/AtlasSegmented";
import { BloodlustIcon, BossIcon } from "@gildra/atlas-ui/icons/game";
import { lessMotion } from "@gildra/atlas-ui/motionPreference";
import { notifyLocaleQuery } from "@/components/platform/locale/useLocaleQuery";
import { readStoredJson } from "@/lib/client/stored";
import type { Lang } from "@/lib/i18n-paths";
import { formatPercent } from "@/lib/format";
import { RunControls, StartRun } from "../shared/dungeons/RunControls";
import { useRun } from "../shared/dungeons/useDungeonSave";
import { roleIcons } from "./CastIcons";
import type { DungeonPageModel } from "./dungeonPage.types";
import { dungeonPageCopy } from "./dungeonPageCopy";
import { bookKey } from "./guideCopy";
import type { PlayerAdvice } from "./playerAdvice";
import { pullLabels } from "./pullMapModel";
import { PullPanel } from "./PullPanel";
import { playerProfileKey } from "./playerProfileKey";
import type { PullRoleSelection } from "./pullRoleStorage";
import { usePullRole } from "./usePullRole";
import { plateStyle } from "../shared/frames/paintedFrames";
import plate from "@gildra/atlas-ui/AtlasPlate.module.css";
import page from "./dungeonPage.module.css";
import styles from "./pullWorkbench.module.css";

const PlayerSpecTools = dynamic(() => import("./PlayerSpecTools"), { ssr: false });
const roles = ["all", "tank", "healer", "dps"] as const;
/** A spec picked earlier in this visit is applied on the next dungeon too (an account's choice is not stored). */
let specInUse = false;
const savedSpec = () => specInUse || Boolean((readStoredJson(playerProfileKey) as { specId?: number } | null)?.specId);

const pullFromHash = (total: number) => {
  const index = Number(location.hash.match(/^#pull-(\d+)$/)?.[1] ?? 0) - 1;
  return index >= 0 && index < total ? index : null;
};

type Props = Pick<DungeonPageModel, "mapImage" | "ordered" | "pulls" | "units" | "bloodlust"> & {
  locale: Lang; slug: string; name: string; bosses: number;
  /** Server-rendered table of every pull. */
  children: ReactNode;
};

/** The route of a dungeon: numbered pulls on the map beside what the reader's role does in the selected one. */
export function PullWorkbench({ locale, slug, name, bosses, mapImage, ordered, pulls, units, bloodlust, children }: Props) {
  const copy = dungeonPageCopy[locale], label = ordered ? copy.pull : copy.group;
  const id = bookKey(slug);
  const root = useRef<HTMLElement>(null), viewport = useRef<HTMLDivElement>(null), strip = useRef<HTMLOListElement>(null);
  const mapPlane = useRef<HTMLDivElement>(null);
  const [mapWidth, setMapWidth] = useState(640);
  const labels = useMemo(() => pullLabels(pulls, mapWidth), [pulls, mapWidth]);
  const [run] = useRun(id);
  const [storedRole, setRole] = usePullRole();
  const [active, setActive] = useState(0);
  const [filter, setFilter] = useState(0), [path, setPath] = useState(false);
  const [zoom, setZoom] = useState(100), [broken, setBroken] = useState(false), [expanded, setExpanded] = useState(false);
  const [spec, setSpec] = useState<"idle" | "loaded" | "open">("idle");
  const [advice, setAdvice] = useState<PlayerAdvice | null>(null);
  const role: PullRoleSelection = advice?.role ?? storedRole;

  const matches = [
    () => true,
    (index: number) => pulls[index].boss,
    (index: number) => pulls[index].enemies.some(({ unit }) => units[unit].casts.some((cast) => ["interrupt", "stop", "dispel", "purge"].includes(cast.action))),
    (index: number) => pulls[index].patrol,
    (index: number) => !run.done.includes(index),
  ];
  const visible = pulls.flatMap((_, index) => (matches[filter](index) ? [index] : []));

  const reveal = useCallback((index: number, smooth = true) => {
    const behavior = smooth && !lessMotion() ? "smooth" : "instant";
    const pin = viewport.current?.querySelector<HTMLElement>(`[data-pull-index="${index}"]`), map = viewport.current;
    if (pin && map) map.scrollTo({ left: pin.offsetLeft - map.clientWidth / 2, top: pin.offsetTop - map.clientHeight / 2, behavior });
    const choice = strip.current?.querySelector<HTMLElement>(`[data-pull-choice="${index}"]`), list = strip.current;
    if (choice && list) list.scrollTo({ left: choice.offsetLeft - list.clientWidth / 2 + choice.clientWidth / 2, behavior });
  }, []);

  useEffect(() => {
    const plane = mapPlane.current;
    if (!plane) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setMapWidth(entry.contentRect.width);
    });
    observer.observe(plane);
    return () => observer.disconnect();
  }, [broken]);

  function select(index: number, nextFilter = filter) {
    setFilter(matches[nextFilter](index) ? nextFilter : 0);
    setActive(index);
    history.replaceState(history.state, "", `#pull-${index + 1}`);
    notifyLocaleQuery();
    requestAnimationFrame(() => reveal(index));
  }
  function scale(next: number) {
    setZoom(Math.max(100, Math.min(400, next)));
    requestAnimationFrame(() => reveal(active, false));
  }
  function mapKeys(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || !["0", "=", "+", "-"].includes(event.key)) return;
    event.preventDefault();
    scale(event.key === "0" ? 100 : zoom + (event.key === "-" ? -25 : 25));
  }

  // A link to a pull (#pull-4) selects it and brings the map into view; a shared build opens its dialog.
  useEffect(() => {
    const follow = (first: boolean) => {
      const index = pullFromHash(pulls.length);
      if (index !== null) {
        setFilter(0);
        setActive(index);
        requestAnimationFrame(() => { root.current?.scrollIntoView({ block: "start" }); reveal(index, false); });
      } else if (first) reveal(0, false);
      if (location.hash.startsWith("#mythic-build=")) setSpec("open");
      else if (first && savedSpec()) setSpec("loaded");
    };
    const frame = requestAnimationFrame(() => follow(true));
    const changed = () => follow(false);
    window.addEventListener("hashchange", changed);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("hashchange", changed); };
  }, [pulls, reveal]);

  // Full screen: the page behind stands still, Esc or a jump to another section leaves it.
  useEffect(() => {
    if (!expanded) return;
    const previous = document.activeElement, overflow = document.body.style.overflow;
    root.current?.focus({ preventScroll: true });
    document.body.style.overflow = "hidden";
    const key = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape" && !document.querySelector("dialog[open], .ui-dialog")) setExpanded(false); };
    const leave = () => { if (!location.hash.startsWith("#pull-")) setExpanded(false); };
    window.addEventListener("keydown", key);
    window.addEventListener("hashchange", leave);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", key);
      window.removeEventListener("hashchange", leave);
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, [expanded]);

  // Drag the zoomed map with the mouse; touch scrolls it natively.
  useEffect(() => {
    const map = viewport.current;
    if (!map) return;
    let from: { x: number; y: number; left: number; top: number } | null = null;
    const down = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.button !== 0 || (event.target as HTMLElement).closest("button")) return;
      event.preventDefault();
      map.setPointerCapture(event.pointerId);
      from = { x: event.clientX, y: event.clientY, left: map.scrollLeft, top: map.scrollTop };
    };
    const move = (event: PointerEvent) => { if (from) map.scrollTo(from.left + from.x - event.clientX, from.top + from.y - event.clientY); };
    const up = () => { from = null; };
    map.addEventListener("pointerdown", down);
    map.addEventListener("pointermove", move);
    map.addEventListener("lostpointercapture", up);
    return () => { map.removeEventListener("pointerdown", down); map.removeEventListener("pointermove", move); map.removeEventListener("lostpointercapture", up); };
  }, []);

  if (!pulls.length) return <p role="status">{copy.empty}</p>;
  const pull = pulls[active], place = visible.indexOf(active);
  const step = (offset: number) => {
    const target = visible[place + offset];
    return <AtlasButton variant="secondary" className={styles.step} disabled={place < 0 || target === undefined} aria-label={`${offset < 0 ? copy.previous : copy.next}: ${label}`} onClick={() => select(target)}>
      {offset < 0 ? <ChevronLeft size={20} aria-hidden="true" /> : <ChevronRight size={20} aria-hidden="true" />}
    </AtlasButton>;
  };

  return (
    <section id="map" data-answer ref={root} tabIndex={-1} className={`${styles.workbench} ${page.tokens}`} data-expanded={expanded || undefined} data-testid="mdt-map" aria-labelledby="route-heading">
      <div className={styles.bar}>
        <h2 id="route-heading">{copy.route}</h2>
        <StartRun activeIndex={place < 0 ? -1 : active} label={copy.startRun} slug={id} ru={locale === "ru"} floors={pulls.map(() => 1)} />
        <RunControls progressAfterStart groupLabel={ordered ? undefined : copy.groups} clearLabel={ordered ? undefined : copy.clearGroup} title={name} bosses={bosses} slug={id} ru={locale === "ru"}
          total={pulls.length} index={place < 0 ? -1 : active} visible={visible} next={(index) => select(index ?? 0)} expanded={expanded} expand={() => setExpanded(!expanded)} />
      </div>
      <div className={styles.view}>
          {ordered ? <AtlasCheckbox label={copy.path} checked={path} onCheckedChange={(next) => setPath(next === true)} /> : null}
          <AtlasSelect aria-label={copy.markers} value={filter} onChange={(event) => {
            const next = Number(event.target.value);
            const first = pulls.findIndex((_, index) => matches[next](index));
            if (first >= 0 && !matches[next](active)) select(first, next);
            else setFilter(next);
          }}>
            {copy.filters.map((text, index) => <option key={text} value={index}>{index === 0 && !ordered ? copy.allShown : text}</option>)}
          </AtlasSelect>
          <div className={styles.zoom} role="group" aria-label={copy.zoom}>
            <button type="button" aria-label={copy.zoomIn} disabled={zoom === 400} onClick={() => scale(zoom + 50)}><Plus size={18} aria-hidden="true" /></button>
            <button type="button" aria-label={copy.zoomOut} disabled={zoom === 100} onClick={() => scale(zoom - 50)}><Minus size={18} aria-hidden="true" /></button>
            {zoom > 100 ? <button type="button" aria-label={copy.zoomReset} onClick={() => scale(100)}><Maximize size={16} aria-hidden="true" /></button> : null}
          </div>
      </div>

      <ol ref={strip} className={styles.strip} aria-label={copy.pullList}>
        {pulls.map((entry, index) => (
          <li key={index} hidden={!visible.includes(index)}>
            <button type="button" data-pull-choice={index} data-boss={entry.boss || undefined} data-cleared={run.done.includes(index) || undefined} aria-pressed={active === index} aria-controls="pull-selected-panel"
              aria-label={`${label} ${index + 1}${entry.boss ? `, ${copy.boss}` : ""}`} onClick={() => select(index)}>
              {entry.boss ? <BossIcon size={16} /> : null}{index + 1}
            </button>
          </li>
        ))}
      </ol>
      {!visible.length ? <p role="status" className={styles.quiet}>{copy.noMarkers}</p> : null}

      <div className={styles.board}>
        <div className={clsx(styles.mapFrame, plate.rim)} style={plateStyle(slug, .16)}>
          <div ref={viewport} className={styles.viewport} role="region" aria-label={copy.map} tabIndex={0} onKeyDown={mapKeys} data-map-viewport>
            {broken ? <AtlasButton onClick={() => setBroken(false)}>{copy.retryMap}</AtlasButton> : (
              <div ref={mapPlane} className={styles.map} style={{ "--zoom": zoom / 100 } as CSSProperties}>
                {/* The pins are percentages of the same 3:2 plane; a closer look loads a sharper file. */}
                <Image src={mapImage} alt={copy.mapAlt(name)} width={1680} height={1120} sizes={`(max-width: 1099px) max(${zoom}vw, ${640 * zoom / 100}px), ${900 * zoom / 100}px`} quality={75} loading="eager" draggable={false} onError={() => setBroken(true)} />
                {ordered && path ? <svg className={styles.path} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  <polyline points={pulls.map((entry) => `${entry.x},${entry.y}`).join(" ")} vectorEffect="non-scaling-stroke" />
                </svg> : null}
                <svg className={styles.leaders} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  {visible.map((index) => (
                    <line key={index} x1={pulls[index].x} y1={pulls[index].y} x2={labels[index].x} y2={labels[index].y} vectorEffect="non-scaling-stroke" />
                  ))}
                </svg>
                {visible.map((index) => (
                  <button key={index} type="button" className={styles.pin} data-testid="mdt-pull-marker" data-pull-index={index} data-boss={pulls[index].boss || undefined} data-cleared={run.done.includes(index) || undefined}
                    aria-pressed={active === index} aria-controls="pull-selected-panel" style={{ left: `${labels[index].x}%`, top: `${labels[index].y}%` }}
                    aria-label={`${label} ${index + 1}${pulls[index].boss ? `, ${copy.boss}` : ""}`} onClick={() => select(index)}><span>{index + 1}</span></button>
                ))}
              </div>
            )}
          </div>
        </div>

        <aside id="pull-selected-panel" className={styles.panel} data-testid="pull-selected-panel" aria-labelledby="pull-heading">
          <header className={styles.panelHead}>
            {step(-1)}
            <div>
              <h3 id="pull-heading" aria-live="polite" aria-atomic="true">{label} {active + 1} / {pulls.length}</h3>
              <p>{copy.enemyCount(pull.enemies.reduce((sum, enemy) => sum + enemy.count, 0))} · {copy.ofForces(formatPercent(pull.forces, locale, 1, true))}{ordered ? ` · ${copy.afterPull(formatPercent(pull.total, locale, 1, true))}` : ""}</p>
            </div>
            {step(1)}
          </header>
          <div className={styles.role} data-testid="pull-role-picker">
            <AtlasSegmented aria-label={copy.role} size="sm" fullWidth value={role} onValueChange={(value) => { advice?.clear(); setRole(value); }}
              options={roles.map((value) => {
                const Icon = value === "all" ? null : roleIcons[value];
                return { value, ariaLabel: copy.roles[value], label: <span className={styles.roleLabel}>{Icon ? <Icon size={16} /> : null}{value === "all" ? copy.everyone : copy.roles[value]}</span> };
              })} />
            <button type="button" className={styles.spec} aria-haspopup="dialog" onClick={() => { specInUse = true; setSpec("open"); }}>{advice?.spec ?? copy.spec}</button>
          </div>
          <div className={styles.panelBody} key={active} tabIndex={0} role="group" aria-labelledby="pull-heading">
            <PullPanel pull={pull} units={units} role={role} advice={advice} locale={locale} />
          </div>
        </aside>
      </div>

      {!ordered ? <p className={styles.quiet} data-testid="mdt-route-status">{copy.unordered}</p> : null}
      {bloodlust ? <p className={styles.bloodlust}><BloodlustIcon size={18} /><span><b>{copy.bloodlust}:</b> {bloodlust}</span></p> : null}
      {children}
      {spec !== "idle" ? <PlayerSpecTools locale={locale} open={spec === "open"} onClose={() => setSpec("loaded")} onAdvice={setAdvice} /> : null}
    </section>
  );
}
