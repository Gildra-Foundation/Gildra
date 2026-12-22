"use client";

import Image from "next/image";
import { createContext, use, useCallback, useEffect, useMemo, useRef, useSyncExternalStore, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import { AtlasSegmented } from "@gildra/atlas-ui/AtlasSegmented";
import { raidGuideCopy } from "./raidGuideCopy";
import { guideHash, isGuideHash, readGuideSelection, type GuideSelection } from "./raidGuideState";
import type { RaidPlayers } from "./raidGuideTools.server";
import type { CounterKind, GuideRole, RaidLocale } from "./raidGuideTypes";
import { plateStyle } from "@/components/wow/shared/frames/paintedFrames";
import styles from "./raidGuide.module.css";

export type RaidGuideBossLink = { id: string; name: string; image?: string; heroicOnly?: boolean };
type Guide = { locale: RaidLocale; bosses: RaidGuideBossLink[]; players: RaidPlayers; selection: GuideSelection; select: (change: Partial<GuideSelection>) => void };

const GuideContext = createContext<Guide | null>(null);
export function useRaidGuide(): Guide {
  const guide = use(GuideContext);
  if (!guide) throw new Error("Raid guide controls belong inside RaidGuideShell");
  return guide;
}

function subscribe(callback: () => void) {
  window.addEventListener("hashchange", callback);
  window.addEventListener("popstate", callback);
  return () => { window.removeEventListener("hashchange", callback); window.removeEventListener("popstate", callback); };
}
const elementOf = (event: MouseEvent) => (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
const plainClick = (event: MouseEvent) => !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** Holds the reader's choice (boss, difficulty, role) for a guide rendered on the server. */
export function RaidGuideShell({ locale, bosses, players, accent, raid, children }: { locale: RaidLocale; bosses: RaidGuideBossLink[]; players: RaidPlayers; accent: string; raid: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const last = useRef("");
  // Anchors that are not a choice (#pulls, the skip link) keep the last one.
  const snapshot = useCallback(() => {
    if (isGuideHash(window.location.hash, { bosses })) last.current = window.location.hash;
    return last.current;
  }, [bosses]);
  const hash = useSyncExternalStore(subscribe, snapshot, () => "");
  const selection = useMemo(() => readGuideSelection(hash, { bosses, specs: players.specs }), [hash, bosses, players]);
  const select = useCallback((change: Partial<GuideSelection>) => {
    const next = { ...selection, pull: undefined, ...change };
    if (bosses.find((boss) => boss.id === next.boss)?.heroicOnly) next.difficulty = "heroic";
    window.history.pushState(window.history.state, "", guideHash(next));
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }, [bosses, selection]);
  const guide = useMemo(() => ({ locale, bosses, players, selection, select }), [locale, bosses, players, selection, select]);

  // A link to a mechanic, a pull or the map scrolls there once its boss is shown.
  useEffect(() => {
    const params = new URLSearchParams(hash.slice(1));
    const { boss, pull, route } = readGuideSelection(hash, { bosses, specs: [] });
    const mechanic = params.get("mechanic");
    const target = mechanic ? `mechanic-${boss}-${mechanic}` : pull ? `pull-${pull}` : route ? "pulls" : undefined;
    if (target) document.getElementById(target)?.scrollIntoView({ block: "start" });
  }, [hash, bosses]);

  function follow(event: MouseEvent<HTMLDivElement>) {
    const link = plainClick(event) ? elementOf(event) : null;
    const target = link?.getAttribute("href") ?? "";
    if (!link || !isGuideHash(target, { bosses })) return;
    event.preventDefault();
    const params = new URLSearchParams(target.slice(1));
    const mechanic = params.get("mechanic");
    if (mechanic) {
      const row = document.getElementById(`mechanic-${params.get("boss")}-${mechanic}`);
      row?.focus({ preventScroll: true });
      row?.scrollIntoView({ block: "start" });
      return;
    }
    const pull = params.get("raid-pull");
    if (pull) { select({ pull }); return; }
    select({ boss: params.get("boss")! });
    // Below the boss list the new boss starts at its own top; above it the page stays where it is.
    const start = root.current?.querySelector("[data-raid-encounters]");
    if (start && start.getBoundingClientRect().top < 0) start.scrollIntoView({ block: "start" });
  }

  const spec = players.specs.find((item) => item.id === selection.specId);
  return <GuideContext value={guide}>
    <div ref={root} className={styles.guide} style={{ "--raid-accent": accent, ...plateStyle(raid) } as CSSProperties} onClick={follow}
      data-raid-guide data-guide-boss={selection.boss} data-difficulty={selection.difficulty} data-role={selection.role} data-class={spec?.classId}>
      {children}
    </div>
  </GuideContext>;
}

/** Difficulty and role: the two choices that change the text of every boss. */
export function RaidGuideControls() {
  const { locale, bosses, players, selection, select } = useRaidGuide();
  const t = raidGuideCopy[locale];
  const heroicOnly = bosses.find((boss) => boss.id === selection.boss)?.heroicOnly;
  const classes = [...new Map(players.specs.map((spec) => [spec.classId, spec.className])).entries()].sort((a, b) => a[1].localeCompare(b[1], locale));
  const value = selection.specId ? String(selection.specId) : selection.role ?? "";
  const choose = (next: string) => select(Number(next) ? { specId: Number(next), role: undefined } : { specId: 0, role: (next || undefined) as GuideRole | undefined });
  return <div className={styles.controls} data-raid-controls>
    <AtlasSegmented aria-label={t.difficulty} value={selection.difficulty} onValueChange={(difficulty) => select({ difficulty: difficulty as GuideSelection["difficulty"] })}
      options={[{ value: "normal", label: t.normal, disabled: heroicOnly }, { value: "heroic", label: t.heroic }]} />
    <AtlasSelect className={styles.player} aria-label={t.player} value={value} onChange={(event) => choose(event.target.value)}>
      <option value="">{t.wholeRaid}</option>
      <optgroup label={t.anyRole}>{(["tank", "healer", "melee", "ranged"] as const).map((role) => <option key={role} value={role}>{t.roles[role]}</option>)}</optgroup>
      {classes.map(([id, name]) => <optgroup key={id} label={name}>{players.specs.filter((spec) => spec.classId === id).map((spec) => <option key={spec.id} value={spec.id}>{`${name}: ${spec.name}`}</option>)}</optgroup>)}
    </AtlasSelect>
  </div>;
}

/** The raid's bosses, always one press away: the strip stays under the site header. */
export function RaidBossNav({ map }: { map: boolean }) {
  const { locale, bosses, selection } = useRaidGuide();
  const t = raidGuideCopy[locale];
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const strip = list.current;
    const active = strip?.querySelector<HTMLElement>("[aria-current]");
    if (strip && active) strip.scrollLeft = active.offsetLeft - strip.offsetLeft - (strip.clientWidth - active.clientWidth) / 2;
  }, [selection.boss]);
  return <nav className={styles.nav} aria-label={t.bosses} data-raid-boss-nav>
    <ol ref={list}>
      {bosses.map((boss, index) => <li key={boss.id}>
        <a href={`#boss=${boss.id}`} aria-current={boss.id === selection.boss ? "true" : undefined}>
          {boss.image ? <Image src={boss.image} alt="" width={32} height={32} /> : null}
          <b>{index + 1}</b><span>{boss.name}</span>
        </a>
      </li>)}
      {map ? <li className={styles.navMap}><a href="#pulls">{t.raidMap}</a></li> : null}
    </ol>
  </nav>;
}

/** One boss of the guide. The others stay in the page's HTML, out of sight. */
export function RaidBossPanel({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
  const { selection } = useRaidGuide();
  return <section id={id} className={className} hidden={selection.boss !== id} aria-labelledby={`${id}-title`} data-raid-boss={id}>{children}</section>;
}

/** The chosen specialization's own answer to a mechanic. */
export function RaidCounterTools({ kinds, roles }: { kinds: CounterKind[]; roles: GuideRole[] }) {
  const { locale, players, selection } = useRaidGuide();
  const t = raidGuideCopy[locale];
  const spec = players.specs.find((item) => item.id === selection.specId);
  if (!spec || (roles.length && !roles.includes(spec.role))) return null;
  return <ul className={styles.tools} data-raid-counters>{kinds.map((kind) => {
    const tools = spec.tools[kind].map((index) => players.tools[index]);
    return <li key={kind} data-counter-kind={kind}><b>{t.counters[kind]}:</b>
      {tools.length ? tools.map((tool) => <a key={tool.id} href={`https://www.wowhead.com/${locale === "ru" ? "ru/" : ""}spell=${tool.id}`} target="_blank" rel="noreferrer" data-player-spell={tool.id}>
        <Image src={tool.icon} alt="" width={20} height={20} />{tool.name}{tool.talent || tool.note ? <small>{[tool.talent ? t.talent : "", tool.note].filter(Boolean).join(" · ")}</small> : null}
      </a>) : <span>{t.noTool[kind]}</span>}
    </li>;
  })}</ul>;
}

/** A trash pull: folded, opened by its number on the map or by a link. */
export function RaidPullItem({ id, open, summary, children }: { id: string; open: boolean; summary: ReactNode; children: ReactNode }) {
  const { selection } = useRaidGuide();
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => { if (selection.pull === id && details.current) details.current.open = true; }, [selection.pull, id]);
  return <details ref={details} id={`pull-${id}`} className={styles.pull} open={open} data-raid-pull={id}><summary>{summary}</summary>{children}</details>;
}
