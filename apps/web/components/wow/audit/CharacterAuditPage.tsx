"use client";
import {guideSlot} from "@/lib/wow/guideSlot";

import { type CSSProperties, type ReactNode, Suspense, createElement, startTransition, useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AlertTriangle, ChartNoAxesCombined, Check, History, Network, Swords, RefreshCw, Search } from "lucide-react";
import { materialButtonStyle } from "@/components/wow/shared/material/materialKit";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasTooltip } from "@gildra/atlas-ui/AtlasTooltip";
import { CalibrationPicker, useCharacterCalibration } from "@/lib/wow/gear/useAuctionCalibration";
import { retailCalibration, retailEndpoint } from "@/lib/wow/gear/characterCalibration";
import { currentOwner, useArcana, updateAccount } from "@/lib/arcana/store";
import { useJournal, useWeekClock } from "@/lib/arcana/useJournal";
import { weekOf } from "@/lib/arcana/progress";
import { useHistory } from "@/components/arcana/History";
import arc from "@/components/arcana/dashboard.module.css";
import { AtlasStats } from "@gildra/atlas-ui/AtlasStats";
import { AtlasTabs } from "@gildra/atlas-ui/AtlasTabs";
import { MaterialButton, MaterialLinkButton } from "@/components/wow/shared/materialAtlas";
import { CHARACTERS_KIT } from "@/lib/wow/charactersKit";
import type { CharacterAuditSnapshot } from "@/lib/wow/characterAudit";
import { defaultTalentSpecTheme, getTalentSpecTheme } from "@/lib/talentSpecThemes";
import type { TalentScenarioId } from "@/lib/wow/testCharacterTalentAudit";
import type { TalentCalculatorData } from "@/lib/talentCalculatorData";
import type { RotationPreset } from "@/lib/platform/rotation/types";
import { abilityIcon, talentAbilityIcon } from "@/lib/games/wow/assets";
import type { Lang } from "@/lib/i18n";
import { CharacterEquipment, type GearSourceRequest } from "./CharacterEquipment";
import { CharacterUpgradesSkeleton } from "./CharacterUpgradesSkeleton";
import { characterPageCopy } from "./characterPageCopy";
import styles from "./characterProfile.module.css";

const loading = () => <CharacterUpgradesSkeleton />;
const CharacterTalentSimulator = dynamic(() => import("./CharacterTalentSimulator").then((module) => module.CharacterTalentSimulator), { loading });
const CharacterUpgrades = dynamic(() => import("./CharacterUpgrades").then((module) => module.CharacterUpgrades), { loading: () => <CharacterUpgradesSkeleton plaqueClassName={styles.tool} /> });
const CharacterLogAnalysis = dynamic(() => import("./CharacterLogAnalysis").then((module) => module.CharacterLogAnalysis), { loading });
const CharacterHistory = dynamic(() => import("./CharacterHistory").then((module) => module.CharacterHistory), { loading });

// A tab can be opened by a hash, keyboard, mouse or touch. Only warm the
// requested tool; the visible talent panel is already mounted by default.
function warmTool(target: EventTarget | null) {
  const id = target instanceof Element ? target.closest<HTMLElement>('[role="tab"]')?.dataset.tab : undefined;
  if (id === "upgrades") void import("./CharacterUpgrades").catch(() => undefined);
  if (id === "logs") void import("./CharacterLogAnalysis").catch(() => undefined);
  if (id === "history") void import("./CharacterHistory").catch(() => undefined);
}

const icons = { talents: Network, upgrades: Swords, logs: ChartNoAxesCombined, history: History };
const tabIds = ["talents", "upgrades", "logs", "history"] as const;
type TabId = typeof tabIds[number];
const tabsWithoutUpgrades = tabIds.filter((id) => id !== "upgrades");
/** Older links pointed at the chapters of the former single-scroll page. */
const legacyAnchors: Record<string, TabId> = { "chapter-talents": "talents", "chapter-logs": "logs", "chapter-history": "history" };
const tabFromHash = (hash: string, visibleTabs: readonly TabId[]): TabId | null => {
  const id = hash.replace(/^#/, "");
  return visibleTabs.find((tab) => tab === id) ?? (Object.hasOwn(legacyAnchors, id) ? legacyAnchors[id] : null);
};

type RefreshPayload = { error?: string; reason?: string; snapshot?: CharacterAuditSnapshot; fingerprint?: string };
type RefreshState = { status: "idle" | "success" | "error"; code?: string; message?: string };

/**
 * A connected character's page (/wow/characters/[slug]) inside the Characters frame: the hero (portrait, name,
 * class and specialization, level, race and realm, item level and Mythic+ rating, refresh), the equipment, then
 * the character's tools in tabs. Tools mount the first time their tab opens.
 */
export function CharacterAuditPage({ classId, upgradesEnabled, initialSnapshot, initialFingerprint, localePrefix, talentData = null, rotationPreset = null }: { classId?:number; upgradesEnabled: boolean; initialSnapshot: CharacterAuditSnapshot; initialFingerprint?: string; localePrefix: "" | "/ru"; dataMode: "battle-net"; talentData?: TalentCalculatorData | null; rotationPreset?: Pick<RotationPreset, "patch" | "abilities"> | null }) {
  const lang: Lang = localePrefix === "/ru" ? "ru" : "en";
  const locale = lang === "ru" ? "ru-RU" : "en-US";
  const copy = characterPageCopy(lang);
  const profileBuild = (talentData?.buildVersion || rotationPreset?.patch || "unknown").replace(/[^A-Za-z0-9._%:+-]/g, "-").slice(0, 64);
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [snapshotKey, setSnapshotKey] = useState(`${initialFingerprint ?? "initial-profile"}:${profileBuild}`);
  const [running, setRunning] = useState(false);
  const [refresh, setRefresh] = useState<RefreshState>({ status: "idle" });
  const [talentScenario, setTalentScenario] = useState<TalentScenarioId>("mythic-plus");
  const logAbilities = useMemo(() => rotationPreset?.abilities.map((ability) => ({
    ...ability,
    iconUrl: abilityIcon(ability.id) || talentAbilityIcon(ability, talentData) || ability.iconUrl,
  })) ?? [], [rotationPreset, talentData]);

  const theme = getTalentSpecTheme(snapshot.specialization.slug) ?? defaultTalentSpecTheme;
  const { character } = snapshot;
  const {account,status,error}=useArcana();
  const ready=!!classId && (status==="ready"||status==="saving");
  const calibration = useCharacterCalibration(retailEndpoint,
    upgradesEnabled && ready && !error && !running ? retailCalibration(snapshot,lang) : null,
    currentOwner()+":"+snapshot.slug+":"+snapshotKey);
  const journal=useJournal("retail",ready);
  const now=useWeekClock();
  const hero={id:snapshot.slug,name:character.name,level:character.level,classId,className:snapshot.specialization.className,
    realm:[character.realm,snapshot.slug.includes("--") && snapshot.slug.split("--")[0].toUpperCase()].filter(Boolean).join(" · ")};
  useHistory("retail",ready?hero:undefined,snapshot,journal);
  const book=journal.data[hero.id]??{};
  const week=weekOf(hero,book,now);
  const main=hero.id===account.retail?.id;
  const ru=lang==="ru";

  const [request, setRequest] = useState<(GearSourceRequest & { profile: string }) | null>(null);
  useEffect(() => {
    const slot = guideSlot(window.location.search);
    if (slot && window.location.hash === "#upgrades") setRequest({slot, source:"loot", profile:snapshotKey});
  }, [snapshotKey]);
  const showGearFinder = () => {
    const tools = document.getElementById("character-tools");
    tools?.querySelector<HTMLButtonElement>('[data-tab="upgrades"]')?.focus({ preventScroll: true });
    // A second visit from the hero must also scroll when the hash hasn't changed.
    if (window.location.hash === "#upgrades") tools?.scrollIntoView({ block: "start" });
    else window.location.hash = "upgrades";
  };

  const refreshCharacter = async () => {
    if (running) return;
    setRunning(true);
    setRefresh({ status: "idle" });
    try {
      const response = await fetch(`/api/wow/characters/${encodeURIComponent(snapshot.slug)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: lang }),
      });
      const payload = await response.json() as RefreshPayload;
      if (payload.snapshot) {
        const specializationChanged = payload.snapshot.specialization.slug !== snapshot.specialization.slug
          || payload.snapshot.activeHeroTalentTreeId !== snapshot.activeHeroTalentTreeId;
        setSnapshot(payload.snapshot);
        if (payload.fingerprint) setSnapshotKey(`${payload.fingerprint}:${profileBuild}`);
        // Talent data is loaded on the server per specialization and hero tree.
        if (specializationChanged) {
          window.location.reload();
          return;
        }
      }
      if (!response.ok) {
        const code = payload.error ?? "";
        const retryAfter = Number(response.headers.get("Retry-After") ?? 0) || 60;
        const message = code === "rate_limited" ? copy.rateLimited(retryAfter)
          : code === "incomplete_profile" && payload.reason === "active_loadout_missing" ? copy.errors.active_loadout_missing
            : copy.errors[code as keyof typeof copy.errors] ?? copy.refreshFailed;
        setRefresh({ status: "error", code, message });
        return;
      }
      setRefresh({ status: "success", message: copy.refreshed });
    } catch {
      setRefresh({ status: "error", code: "network_error", message: copy.errors.network_error });
    } finally {
      setRunning(false);
    }
  };
  const reconnect = refresh.code === "session_expired" || refresh.code === "access_forbidden";

  const tools: Record<TabId, () => ReactNode> = {
    talents: () => <div className={styles.tool}><CharacterTalentSimulator data={talentData} characterSlug={snapshot.slug} specSlug={snapshot.specialization.slug} loadout={snapshot.activeTalentLoadout} baseStats={snapshot.combatStats} scenario={talentScenario} onScenarioChange={setTalentScenario} dataMode="battle-net" localePrefix={localePrefix} snapshotKey={snapshotKey} /></div>,
    upgrades: () => <CharacterUpgrades request={request?.profile === snapshotKey ? request : undefined} key={snapshotKey} snapshot={snapshot} snapshotKey={snapshotKey} localePrefix={localePrefix} plaqueClassName={styles.tool} />,
    logs: () => <div className={styles.tool}><CharacterLogAnalysis characterSlug={snapshot.slug} specializationSlug={snapshot.specialization.slug} localePrefix={localePrefix} simulation={null} abilities={logAbilities} /></div>,
    history: () => <div className={styles.tool}><CharacterHistory characterSlug={snapshot.slug} specializationSlug={snapshot.specialization.slug} fingerprint={snapshotKey} localePrefix={localePrefix} /></div>,
  };
  const tabLabels: Record<TabId, string> = { talents: copy.talents, upgrades: copy.upgrades, logs: copy.logs, history: copy.history };

  return (
    <div
      className={styles.page}
      data-character-atlas
      data-profile-source="battle-net"
      data-character-workspace="live"
      style={{
        "--spec-accent": theme.accent,
        "--spec-hot": theme.hot,
        "--spec-deep": theme.deep,
        "--spec-rgb": theme.accentRgb,
        "--spec-hot-rgb": theme.hotRgb,
        "--spec-ambient-rgb": theme.ambientRgb,
        "--tc-accent": theme.accent,
        "--tc-hot": theme.hot,
        "--tc-deep": theme.deep,
        "--tc-accent-rgb": theme.accentRgb,
        "--tc-hot-rgb": theme.hotRgb,
        "--tc-ambient-rgb": theme.ambientRgb,
      } as CSSProperties}
    >
      <div className={arc.wrap+" "+styles.heroBlock} style={materialButtonStyle("characters")} data-character-identity>
        <header className={arc.hero}>
          <div className={arc.top}>
            <strong>My Arcana</strong>
            <a href={localePrefix+"/account/retail#characters"}>← {copy.characters}</a>
          </div>
          <div className={arc.identity}>
            <AtlasTooltip focusable content={[character.race,character.faction,hero.realm].filter(Boolean).join(" · ")}>
              <span className={arc.portrait} style={{width:96,height:96,color:theme.accent}}>
                <img src={snapshot.media?.avatar ?? snapshot.specialization.iconUrl} alt={character.name} width={96} height={96} decoding="async" />
              </span>
            </AtlasTooltip>
            <div>
              <h1>{character.name}</h1>
              <div className={arc.row}>{[snapshot.specialization.className,character.level,snapshot.specialization.specName,character.race,character.faction,hero.realm].filter(Boolean).join(" · ")}</div>
            </div>
          </div>
          <div className={arc.row}>
            {upgradesEnabled && <AtlasButton variant="primary" aria-controls="character-tools" icon={<Search size={16}/>} onClick={showGearFinder}>{copy.findGear}</AtlasButton>}
            <AtlasButton onClick={()=>void refreshCharacter()} disabled={running} aria-busy={running} icon={<RefreshCw size={16} className={running?styles.spin:undefined}/>}>{running?copy.refreshing:copy.refresh}</AtlasButton>
            {ready && <AtlasButton disabled={main || status!=="ready"} onClick={()=>void updateAccount(a=>({...a,retail:hero}))}>
              {main?(ru?"Основной персонаж":"Main character"):(ru?"Выбрать основным":"Set as main")}
            </AtlasButton>}
            {error && <span role="alert">{ru?"Не удалось сохранить выбор":"Could not save your selection"}</span>}
          </div>
        </header>
        <AtlasStats className={styles.facts} label={copy.summary} items={[
          { value: character.itemLevel.toLocaleString(locale), label: copy.itemLevel },
          ...ready && (journal.status==="ready"||journal.status==="saving") ? [
            {value:week.runs+" / "+(book.target??8),label:ru?"Походы за неделю":"Weekly runs"},
            {value:String(week.kills.length),label:ru?"Боссы за неделю":"Weekly bosses"}
          ] : [],
          ...character.mythicRating > 0 ? [{ value: character.mythicRating.toLocaleString(locale, { maximumFractionDigits: 0 }), label: copy.mythicRating }] : [],
        ]} />
        {refresh.status !== "idle" ? <div className={styles.notice} data-status={refresh.status} role={refresh.status === "error" ? "alert" : "status"}>
          {refresh.status === "success" ? <Check aria-hidden="true" /> : <AlertTriangle aria-hidden="true" />}
          <p>{refresh.message}</p>
          {refresh.status === "error"
            ? reconnect || refresh.code === "character_not_found"
              ? <MaterialLinkButton kit={CHARACTERS_KIT} href={`${localePrefix}/account/retail#characters`}>{reconnect ? copy.reconnect : copy.backToRoster}</MaterialLinkButton>
              : <MaterialButton kit={CHARACTERS_KIT} onClick={() => void refreshCharacter()} disabled={running}>{copy.retry}</MaterialButton>
            : null}
        </div> : null}
      </div>

      <CharacterEquipment arcana key={snapshotKey} snapshot={snapshot} lang={lang} onPick={upgradesEnabled ? choice => {
        setRequest({ ...choice, profile: snapshotKey });
        showGearFinder();
      } : undefined} />

      <CalibrationPicker.Provider value={calibration}>
        <CharacterTools upgradesEnabled={upgradesEnabled} label={copy.tools} labels={tabLabels} panels={{ talents: tools.talents(), upgrades: upgradesEnabled && tools.upgrades(), logs: tools.logs(), history: tools.history() }} />
      </CalibrationPicker.Provider>
    </div>
  );
}

/**
 * The tool tabs. The tab state lives here, so a switch re-renders only the tab list: the panels
 * arrive as ready elements and React skips them. A tool mounts the first time its tab opens, in a
 * transition behind the moved marker; the area keeps its height until the new panel settles.
 */
function CharacterTools({ upgradesEnabled, label, labels, panels }: { upgradesEnabled: boolean; label: string; labels: Record<TabId, string>; panels: Record<TabId, ReactNode> }) {
  const visibleTabs: readonly TabId[] = upgradesEnabled ? tabIds : tabsWithoutUpgrades;
  const [tab, setTab] = useState<TabId>("talents");
  const [opened, setOpened] = useState<ReadonlySet<TabId>>(() => new Set(["talents"]));
  const sectionRef = useRef<HTMLElement>(null);
  const releaseHold = useRef<() => void>(undefined);

  const holdHeight = useCallback(() => {
    const section = sectionRef.current;
    if (!section || typeof ResizeObserver === "undefined") return;
    releaseHold.current?.();
    section.style.minHeight = `${section.getBoundingClientRect().height}px`;
    let settle: ReturnType<typeof setTimeout> | undefined;
    const release = () => {
      clearTimeout(settle);
      clearTimeout(limit);
      observer.disconnect();
      section.style.minHeight = "";
      releaseHold.current = undefined;
    };
    const observer = new ResizeObserver(() => {
      clearTimeout(settle);
      settle = setTimeout(release, 450);
    });
    const limit = setTimeout(release, 2500);
    // The panel that is about to show: its content grows inside the held area.
    observer.observe(section.querySelector("[role=tablist]")?.parentElement ?? section);
    releaseHold.current = release;
  }, []);

  const tabRef = useRef<TabId>("talents");
  const openTab = useCallback((id: TabId) => {
    if (tabRef.current !== id) holdHeight();
    tabRef.current = id;
    setTab(id);
    startTransition(() => setOpened((current) => current.has(id) ? current : new Set([...current, id])));
  }, [holdHeight]);

  useEffect(() => {
    const fromHash = () => {
      const id = tabFromHash(window.location.hash, visibleTabs);
      if (!id) return;
      openTab(id);
      document.getElementById("character-tools")?.scrollIntoView({ block: "start" });
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [openTab, visibleTabs]);

  useEffect(() => () => releaseHold.current?.(), []);

  const selectTab = (id: string) => {
    if (!(visibleTabs as readonly string[]).includes(id)) return;
    openTab(id as TabId);
    window.history.replaceState(window.history.state, "", `#${id}`);
  };

  return (
    <section ref={sectionRef} id="character-tools" className={styles.tools} aria-label={label} onPointerOver={event => warmTool(event.target)} onFocus={event => warmTool(event.target)}>
      <AtlasTabs
        label={label}
        value={tab}
        onChange={selectTab}
        className={styles.tabs}
        tabs={visibleTabs.map((id) => ({
          id,
          label: <span className={styles.tabLabel}>{createElement(icons[id], { "aria-hidden": true })}{labels[id]}</span>,
          content: <div className={styles.panel} data-tool-panel={id}>
            {opened.has(id) ? <Suspense fallback={<CharacterUpgradesSkeleton plaqueClassName={styles.tool} />}>{panels[id]}</Suspense> : <CharacterUpgradesSkeleton plaqueClassName={styles.tool} />}
          </div>,
        }))}
      />
    </section>
  );
}
