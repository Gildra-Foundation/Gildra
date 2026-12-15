"use client";
import { Expedition } from "./Expedition";
import { SeasonLoot } from "./SeasonLoot";
import { RouteTools, RouteLine } from "./RouteTools";
import { RunControls, StartRun } from "../shared/dungeons/RunControls";
import { DungeonSync } from "../shared/dungeons/DungeonSync";
import { useRun } from "../shared/dungeons/useDungeonSave";
import { RunJournal } from "./RunJournal";
import g from "./guide.module.css";
import { bookKey, translate } from "./guideCopy";
import { Bestiary } from "./Bestiary";

import { dungeonArtDirections, dungeonFrameArtwork } from "@/lib/wow/dungeonArtDirection";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Skull } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasChoiceHighlight } from "@gildra/atlas-ui/AtlasChoiceHighlight";
import { AtlasSegmented } from "@gildra/atlas-ui/AtlasSegmented";
import { PlayerProfilePicker } from "./PlayerProfilePicker";
import { lessMotion } from "@gildra/atlas-ui/motionPreference";
import { usePullRolePreference, pullRoleCopy } from "../shared/usePullRolePreference";
import { playerSpecs } from "./playerTools";
import { talentsForProfile } from "./playerTalents";
import { TalentImportPanel } from "./TalentImportPanel";
import type { MdtDataset } from "@/lib/data/wow/mythicReview.types";
import type { RouteStop } from "@/lib/data/wow/mythic/rubyLifePoolsData";
import type { DungeonCombatIntel } from "./dungeonCombatIntel.types";
import { buildMdtPullIntel, buildReviewedPull } from "./mdtPullIntel";
import { MdtPullDetails } from "./MdtPullDetails";
import { PullActionPanel } from "./PullActionPanel";
import { pullMapModel, pullPosition } from "./pullMapModel";
import type { DungeonSlug } from "@/lib/data/wow/mythic/dungeonRoutes";
import { mdtPullMapCopy } from "./mdtPullMapCopy";
import { pullWorkspaceCopy } from "./pullWorkspaceCopy";
import { dungeonMapFrameLayout } from "./dungeonMapFrameLayout";
import { dungeonThemeClass } from "./dungeonTheme";
import { dungeonPullArtClass } from "./dungeonPullArt";
import styles from "./mdtPullMap.module.css";

export default function MdtPullMap({
  name,
  keyLevel,
  slug,
  locale,
  routeUrl,
  data,
  stops,
  combatIntel,
}: {
  name: string;
  keyLevel: number;
  slug: DungeonSlug;
  locale: "ru" | "en";
  routeUrl: string;
  data: MdtDataset;
  stops: RouteStop[];
  combatIntel: DungeonCombatIntel;
}) {
  const copy = mdtPullMapCopy[locale],
    t = pullWorkspaceCopy[locale],
    roles = pullRoleCopy[locale];
  const { role: selectedRole, profile, setProfile, selectRole, setRole: setSelectedRole } = usePullRolePreference();
  const [selected, setSelected] = useState(0);
  const [preview, setPreview] = useState<number | null>(null);
  const pullStrip = useRef<HTMLOListElement>(null);
  const [pullList, setPullList] = useState<HTMLOListElement | null>(null);
  const attachPullStrip = useCallback((node: HTMLOListElement | null) => {
    pullStrip.current = node;
    setPullList(node);
  }, []);
  const root = useRef<HTMLElement>(null),
    builds = useRef<HTMLDetailsElement>(null);
  const themeClassName = `${dungeonThemeClass(slug)} ${dungeonPullArtClass(slug)}`;
  const selectedSpec = playerSpecs.find((spec) => spec.id === profile.specId && spec.classId === profile.classId);
  const activeRole = selectedSpec?.role ?? selectedRole;
  const talents = useMemo(
    () => talentsForProfile({ classId: profile.classId, specId: profile.specId, talentString: profile.talentString }),
    [profile.classId, profile.specId, profile.talentString],
  );
  const { authored, pulls, floors } = useMemo(() => pullMapModel(data), [data]);
  const pullIntel = useMemo(
    () => pulls.map((members) => buildMdtPullIntel(members, stops, combatIntel, locale)),
    [pulls, stops, combatIntel, locale],
  );
  const positions = useMemo(() => {
    const index = new Map<number, number[]>();
    pullIntel.forEach((pull, i) =>
      pull.enemies.forEach((e) => {
        if (e.npcId) index.set(e.npcId, [...(index.get(e.npcId) ?? []), i]);
      }),
    );
    return index;
  }, [pullIntel]);
  const [outside, setOutside] = useState<number | null>(null);
  const extra = combatIntel.reviewed?.enemies.find((e) => e.npcId === outside);
  const label = authored ? copy.pull : copy.group;
  const active = Math.min(selected, Math.max(0, pulls.length - 1));
  const tr = translate(locale);
  const [zoom, setZoom] = useState(100),
    [line, toggleLine] = useState(false),
    [filter, setFilter] = useState(0),
    [broken, fail] = useState(false);
  const id = bookKey(slug),
    [run] = useRun(id);
  const [expanded, expand] = useState(false);
  useEffect(() => {
    if (!expanded) return;
    function leaveMap() {
      if (!/^#(pull|npc)-/.test(location.hash)) expand(false);
    }
    window.addEventListener("hashchange", leaveMap);
    const previous = document.activeElement;
    root.current?.focus({ preventScroll: true });
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function exit(e: KeyboardEvent) {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) expand(false);
    }
    window.addEventListener("keydown", exit);
    return () => {
      window.removeEventListener("hashchange", leaveMap);
      document.body.style.overflow = before;
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
      window.removeEventListener("keydown", exit);
    };
  }, [expanded]);
  const danger = pullIntel.map((x) =>
    x.mechanics.some((a) => ["Кик", "Стоп", "Пурж", "Диспел", "Фокус"].includes(a.action)),
  );
  const bossIds = new Set(combatIntel.guide?.bosses.flatMap((b) => b.npc));
  const isBoss = (npcId: number, fallback: boolean) => (bossIds.size ? bossIds.has(npcId) : fallback);
  const layers = [
    tr("All", "Все"),
    tr("Bosses", "Боссы"),
    tr("Enemies", "Противники"),
    tr("Priority", "Приоритет"),
    tr("Patrols", "Патрули"),
    tr("Remaining", "Осталось"),
  ];
  const groups = layers.map((_, k) =>
    pulls.flatMap((group, i) =>
      [
        true,
        group.some((n) => isBoss(n.npcId, n.boss)),
        group.some((n) => !isBoss(n.npcId, n.boss)),
        danger[i],
        group.some((n) => combatIntel.guide?.patrol.includes(n.id)),
        !run.done.includes(i),
      ][k]
        ? [i]
        : [],
    ),
  );
  const visible = groups[filter];
  const members = pulls[active];
  const title = `${label} ${active + 1}`;
  const forcesPercent = (forces: number) => (data.total > 0 ? `${((forces / data.total) * 100).toFixed(1)}%` : "—");
  useEffect(() => {
    const revealBuild = () => {
      if (window.location.hash.startsWith("#mythic-build=") && builds.current) builds.current.open = true;
    };
    revealBuild();
    window.addEventListener("hashchange", revealBuild);
    return () => window.removeEventListener("hashchange", revealBuild);
  }, []);
  const revealMarker = useCallback((index: number, animate = false) => {
    const marker = root.current?.querySelector<HTMLElement>(
      `[data-testid="mdt-pull-marker"][data-pull-index="${index}"]`,
    );
    const viewport = marker?.closest<HTMLElement>("[data-map-viewport]");
    if (marker && viewport)
      viewport.scrollTo({
        left: marker.offsetLeft - viewport.clientWidth / 2,
        top: marker.offsetTop - viewport.clientHeight / 2,
        behavior: animate && !lessMotion() ? "smooth" : "instant",
      });
  }, []);
  useEffect(() => {
    // On a phone the initial camera must show the initially selected pull too.
    const restore = () => {
      const hash = location.hash;
      const boss = combatIntel.guide?.bosses.find((b) => hash === "#boss-" + b.id);
      const npc = boss?.npc.find((id) => positions.has(id)) ?? Number(hash.match(/^#npc-(\d+)$/)?.[1]);
      const enemy = combatIntel.reviewed?.enemies.find((e) => e.npcId === npc);
      setOutside(null);
      if (enemy) {
        const index = positions.get(npc)?.[0];
        if (index === undefined) setOutside(npc);
        else {
          setFilter(0);
          setSelected(index);
        }
        requestAnimationFrame(() => {
          if (index !== undefined) revealMarker(index);
          const card = document.getElementById("npc-" + npc);
          card?.querySelector("details")?.setAttribute("open", "");
          card?.scrollIntoView({ block: "start" });
          card?.querySelector("summary")?.focus({ preventScroll: true });
        });
        return;
      }
      const index = Number(location.hash.match(/^#pull-(\d+)$/)?.[1] ?? 0) - 1;
      if (index >= 0 && index < pulls.length) {
        setFilter(0);
        setSelected(index);
        requestAnimationFrame(() => {
          root.current?.scrollIntoView();
          revealMarker(index);
          root.current
            ?.querySelector<HTMLElement>(`[data-pull-choice="${index}"]`)
            ?.scrollIntoView({ block: "nearest", inline: "center" });
        });
      } else if (/^#(map|bosses|enemies|route|loot|prepare|boss-\d+|npc-\d+)$/.test(location.hash))
        requestAnimationFrame(() => {
          const target = document.getElementById(
            hash === "#route" ? "map" : hash === "#bosses" || hash === "#enemies" ? "enemy-search" : hash.slice(1),
          );
          if (target instanceof HTMLDetailsElement) target.open = true;
          target?.scrollIntoView();
        });
    };
    const frame = requestAnimationFrame(() => {
      revealMarker(0);
      restore();
    });
    const back = () => {
      if (location.hash) restore();
      else {
        setOutside(null);
        setFilter(0);
        setSelected(0);
        requestAnimationFrame(() => revealMarker(0));
      }
    };
    window.addEventListener("popstate", back);
    window.addEventListener("hashchange", restore);
    return () => {
      window.removeEventListener("popstate", back);
      window.removeEventListener("hashchange", restore);
      cancelAnimationFrame(frame);
    };
  }, [pulls, revealMarker, positions, combatIntel]);
  function selectPull(index: number, reveal = false, layer = filter) {
    setOutside(null);
    if (!groups[layer].includes(index)) setFilter(0);
    const hash = "#pull-" + (index + 1);
    if (location.hash !== hash) history.pushState(history.state, "", hash);
    setSelected(index);
    requestAnimationFrame(() => {
      if (reveal) revealMarker(index, true);
      const choice = root.current?.querySelector<HTMLElement>(`[data-pull-choice="${index}"]`);
      const strip = choice?.closest<HTMLElement>("[data-pull-strip]");
      if (choice && strip)
        strip.scrollTo({
          left:
            strip.scrollLeft +
            choice.getBoundingClientRect().left -
            strip.getBoundingClientRect().left -
            strip.clientWidth / 2 +
            choice.clientWidth / 2,
          behavior: !lessMotion() ? "smooth" : "instant",
        });
    });
  }
  return (
    <>
      <Expedition
        locale={locale}
        slug={slug}
        name={name}
        intel={pullIntel}
        routeUrl={data.route.url || routeUrl}
        routeLabel={copy.authoredRoute}
      />
      <section
        id="map"
        tabIndex={-1}
        data-expanded={expanded || undefined}
        ref={root}
        className={`${styles.panel} ${dungeonPullArtClass(slug)}`}
        data-dungeon-map={slug}
        data-testid="mdt-map"
        aria-label={copy.mapLabel}
      >
        <div className={styles.mapOptions}>
          <details ref={builds} className={styles.buildDisclosure}>
            <summary data-pull-art-control="material">
              {tr("Class and talents", "Класс и таланты")}
              {selectedSpec && <span>{selectedSpec.name[locale]}</span>}
            </summary>
            <PlayerProfilePicker
              locale={locale}
              themeClassName={themeClassName}
              profile={profile}
              onProfileChange={setProfile}
              onRoleChange={setSelectedRole}
            />
            <TalentImportPanel
              locale={locale}
              profile={profile}
              result={talents.result}
              onProfileChange={setProfile}
              onRoleChange={setSelectedRole}
            />
          </details>
          {combatIntel.reviewed && (
            <Bestiary enemies={combatIntel.reviewed.enemies} locale={locale} positions={positions} />
          )}
        </div>
        {!authored && (
          <p className={styles.routeStatus} data-testid="mdt-route-status">
            {t.unverified} · {copy.incompatible}
          </p>
        )}
        {!members ? (
          <p role="status">{copy.empty}</p>
        ) : (
          <>
            <div className={styles.toolbar}>
              <div className={g.bar}>
                <StartRun label={tr("Start run", "Начать")} slug={id} ru={locale === "ru"} floors={pulls.map((p) => p[0].floor)} />
                <RunControls
                  progressAfterStart
                  groupLabel={authored ? undefined : t.groups}
                  clearLabel={authored ? undefined : tr("Clear group", "Группа пройдена")}
                  title={name}
                  bosses={combatIntel.guide?.bosses.length ?? 0}
                  slug={id}
                  ru={locale === "ru"}
                  total={pulls.length}
                  index={visible.includes(active) ? active : -1}
                  visible={visible}
                  next={(i) => selectPull(i ?? 0, true)}
                  expanded={expanded}
                  expand={() => expand(!expanded)}
                />
              </div>
              <RouteTools
                root={root}
                locale={locale}
                zoom={zoom}
                setZoom={setZoom}
                active={active}
                reveal={revealMarker}
                authored={authored}
                line={line}
                toggle={() => toggleLine(!line)}
                filter={filter}
                filters={layers.map((x, i) => x + " · " + groups[i].length)}
                choose={(i) => {
                  setFilter(i);
                  if (groups[i].length && !groups[i].includes(active)) {
                    selectPull(groups[i][0], true, i);
                  }
                }}
              />
            </div>
            {!visible.length && <p role="status">{tr("No matching markers", "Нет подходящих меток")}</p>}
            <nav className={styles.pullNav} aria-label={authored ? t.poolList : t.groupList}>
              <ol
                ref={attachPullStrip}
                className={styles.pullStrip}
                data-pull-strip
                onPointerOver={(event) => {
                  if (event.pointerType === "mouse") {
                    const choice = (event.target as HTMLElement).closest<HTMLElement>("[data-pull-choice]");
                    if (choice) setPreview(Number(choice.dataset.pullChoice));
                  }
                }}
                onPointerLeave={() => setPreview(null)}
                onFocusCapture={(event) => {
                  const choice = (event.target as HTMLElement).closest<HTMLElement>("[data-pull-choice]");
                  if (choice?.matches(":focus-visible")) setPreview(Number(choice.dataset.pullChoice));
                }}
                onBlurCapture={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPreview(null);
                }}
              >
                {pulls.map((group, index) => (
                  <li hidden={!visible.includes(index)} key={group.map((node) => node.id).join(",")}>
                    <button
                      type="button"
                      data-cleared={run.done.includes(index)}
                      data-pull-choice={index}
                      aria-pressed={active === index}
                      aria-controls="pull-selected-panel"
                      onClick={() => selectPull(index, true)}
                      aria-label={`${label} ${index + 1}: ${copy.enemyCount(group.length)}`}
                    >
                      <b>{index + 1}</b>
                      <span>
                        {group.every((node) => node.boss) ? (
                          <>
                            <Skull size={14} aria-hidden="true" /> {t.boss}
                          </>
                        ) : (
                          copy.enemyCount(group.length)
                        )}
                      </span>
                    </button>
                  </li>
                ))}
                {pullList && (
                  <li className={styles.pullHighlights} role="presentation" aria-hidden="true">
                    <AtlasChoiceHighlight
                      listRef={pullStrip}
                      activeKey={active}
                      selector={`[data-pull-choice="${active}"]`}
                      name="selected"
                      className={styles.selectionHighlight}
                    />
                    <AtlasChoiceHighlight
                      listRef={pullStrip}
                      activeKey={preview ?? active}
                      selector={`[data-pull-choice="${preview ?? active}"]`}
                      name="hover"
                      visible={preview !== null}
                      className={styles.hoverHighlight}
                    />
                  </li>
                )}
              </ol>
            </nav>
            <div className={styles.workspace}>
              <div className={styles.maps}>
                {floors.map((floor) => (
                  <figure
                    className={styles.floor}
                    key={floor}
                    data-map-frame={`${slug}-mdt-${floor}`}
                    data-frame-motif={dungeonArtDirections[slug].motif}
                  >
                    {floors.length > 1 && (
                      <figcaption>
                        {copy.floor} {floor}
                      </figcaption>
                    )}
                    <div className={styles.mapFrame} style={dungeonMapFrameLayout(slug, dungeonFrameArtwork(slug))}>
                      <span className={styles.frameArtwork} aria-hidden="true" />
                      <div
                        className={styles.viewport}
                        data-map-viewport
                        onKeyDown={(e) => {
                          if (e.ctrlKey || e.metaKey || !["0", "=", "+", "-"].includes(e.key)) return;
                          e.preventDefault();
                          setZoom((z) =>
                            e.key === "0" ? 100 : Math.max(100, Math.min(400, z + (e.key === "-" ? -25 : 25))),
                          );
                          requestAnimationFrame(() => revealMarker(active));
                        }}
                        tabIndex={0}
                        role="region"
                        aria-label={`${copy.mapLabel} · ${copy.floor} ${floor}`}
                      >
                        {broken ? (
                          <AtlasButton onClick={() => fail(false)}>
                            {tr("Retry map", "Загрузить карту снова")}
                          </AtlasButton>
                        ) : (
                          <div className={styles.map} style={{ width: zoom + "%", minWidth: 7.6 * zoom }}>
                            {/* Keep original MDT pixels and marker coordinates in the same 3:2 plane. */}
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              onError={() => fail(true)}
                              draggable={false}
                              src={data.image}
                              alt={copy.mapAlt}
                              width={1680}
                              height={1120}
                            />
                            {authored && line && <RouteLine pulls={pulls} floor={floor} />}
                            {pulls.map((group, index) => {
                              const position = pullPosition(group, floor);
                              if (!position || !visible.includes(index)) return null;
                              return (
                                <MdtPullDetails
                                  themeClassName={themeClassName}
                                  key={group.map((node) => node.id).join(",")}
                                  onSelect={() => selectPull(index)}
                                  title={`${label} ${index + 1} · ${copy.enemyCount(group.length)}`}
                                  intel={pullIntel[index]}
                                  locale={locale}
                                  selectedRole={activeRole}
                                  selectedSpec={selectedSpec}
                                  selectedSpells={talents.selection}
                                >
                                  <button
                                    type="button"
                                    className={styles.marker}
                                    data-testid="mdt-pull-marker"
                                    data-pull-index={index}
                                    data-cleared={run.done.includes(index)}
                                    data-danger={danger[index] || undefined}
                                    data-boss={position.boss || undefined}
                                    aria-pressed={active === index}
                                    aria-controls="pull-selected-panel"
                                    style={{ left: `${position.x}%`, top: `${position.y}%` }}
                                    aria-label={`${label} ${index + 1}: ${copy.enemyCount(position.count)}${position.boss ? ` · ${copy.boss}` : ""}`}
                                  >
                                    <strong aria-hidden="true">{index + 1}</strong>
                                    <span className={styles.markerCount} aria-hidden="true">
                                      {position.boss ? <Skull size={13} /> : `×${position.count}`}
                                    </span>
                                  </button>
                                </MdtPullDetails>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </figure>
                ))}
              </div>
              <aside
                id="pull-selected-panel"
                className={styles.selectedPanel}
                data-testid="pull-selected-panel"
                aria-label={title}
              >
                <header className={styles.selectedHeader}>
                  {extra ? (
                    <>
                      <h4>{tr("Off route", "Вне маршрута")}</h4>
                      <AtlasButton size="sm" onClick={() => selectPull(active, true)}>
                        <ChevronLeft size={16} />
                        {title}
                      </AtlasButton>
                    </>
                  ) : (
                    <>
                      <div className={styles.selectedIdentity}>
                        <div>
                          <h4 aria-live="polite" aria-atomic="true">
                            {title} / {pulls.length}
                          </h4>
                          <span>
                            {copy.enemyCount(members.length)} · {t.forces}{" "}
                            {forcesPercent(members.reduce((sum, node) => sum + node.forces, 0))}
                          </span>
                        </div>
                      </div>
                      <div className={styles.pullArrows}>
                        <AtlasButton
                          data-pull-art-control="icon"
                          size="sm"
                          variant="ghost"
                          disabled={visible.indexOf(active) <= 0}
                          aria-label={`${t.previous} ${label.toLocaleLowerCase(locale)}`}
                          onClick={() => selectPull(visible[visible.indexOf(active) - 1], true)}
                        >
                          <ChevronLeft size={20} aria-hidden="true" />
                        </AtlasButton>
                        <AtlasButton
                          data-pull-art-control="icon"
                          size="sm"
                          variant="ghost"
                          disabled={visible.indexOf(active) < 0 || visible.indexOf(active) === visible.length - 1}
                          aria-label={`${t.next} ${label.toLocaleLowerCase(locale)}`}
                          onClick={() => selectPull(visible[visible.indexOf(active) + 1], true)}
                        >
                          <ChevronRight size={20} aria-hidden="true" />
                        </AtlasButton>
                      </div>
                    </>
                  )}
                </header>
                <div className={styles.rolePicker} data-testid="pull-role-picker">
                  <AtlasSegmented
                    aria-label={roles.label}
                    animation="spring"
                    size="sm"
                    fullWidth
                    value={activeRole}
                    onValueChange={selectRole}
                    options={(["all", "tank", "healer", "dps"] as const).map((value) => ({
                      value,
                      ariaLabel: roles[value],
                      label: value === "all" ? tr("All", "Все") : roles[value],
                    }))}
                  />
                </div>
                <div className={styles.selectedBody} key={extra ? "extra-" + outside : active}>
                  <PullActionPanel
                    guide={combatIntel.guide}
                    intel={
                      extra && combatIntel.reviewed
                        ? buildReviewedPull(
                            [{ npcId: extra.npcId, name: extra.name[locale] }],
                            combatIntel.reviewed,
                            locale,
                          )
                        : pullIntel[active]
                    }
                    locale={locale}
                    role={activeRole}
                    spec={selectedSpec}
                    spells={talents.selection}
                  />
                </div>
              </aside>
            </div>
          </>
        )}
      </section>
      <div className={g.bar}>
        <RunJournal id={id} locale={locale} />
        <DungeonSync slug={id} ru={locale === "ru"} total={pulls.length} />
      </div>
      {combatIntel.guide && <SeasonLoot guide={combatIntel.guide} locale={locale} level={keyLevel} profile={profile} />}
    </>
  );
}
