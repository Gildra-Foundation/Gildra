"use client";
import world from "./dungeonWorld.json";
import { memo, useDeferredValue, useMemo, useState, type ReactNode } from "react";
import { RaidGearFields } from "./raids/RaidGearFields";
import { foreverClasses } from "@/lib/data/wow/foreverRoster";
import { matchesGear, raidSpecs, selectedGear } from "./raids/gearFilter";
import type { GuideIndex } from "./guide.types";
import { finderCopy } from "./finderCopy";
import { instanceDetailCopy } from "./instanceDetailCopy";
import { dungeonText } from "../shared/dungeons/dungeonCopy";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ChevronDown, Gem, Map as WorldMap, MapPin, SlidersHorizontal, Star, X } from "lucide-react";
import { AtlasFillGrid } from "@gildra/atlas-ui/AtlasFillGrid";
import { BossIcon, TimerIcon } from "@gildra/atlas-ui/icons/game";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { useDungeonStars, useRunBook } from "../shared/dungeons/useDungeonSave";
import { historyOf, duration, bestTime } from "../shared/dungeons/dungeonHistory";
import css from "./catalog.module.css";
import { useCatalogSearch } from "../shared/dungeons/useCatalogSearch";
import { useLootQuery, updateGuide } from "./guideQuery";
import { p, type Lang } from "@/lib/i18n-paths";
import { ForeverFilters, ForeverLevel, ForeverSelect, ForeverSearch } from "./shared/ForeverFilters";
import { ForeverEmpty } from "./shared/ForeverStates";
import { bossCount, instanceCopy } from "./instanceCopy";
import type { DungeonCardFacts } from "./instanceFacts";
import { AtlasInstanceCard, AtlasInstanceLinks } from "@gildra/atlas-ui/AtlasInstanceCard";
import { AtlasHidden } from "@gildra/atlas-ui/AtlasHidden";
import { instanceLook } from "./InstanceCards";
import { lootQueryId, createDungeonSearch, matchesLevel, validDungeonLevel } from "./foreverFilters";
import styles from "./foreverInstances.module.css";

const searchCatalogue = createDungeonSearch();
const DungeonWorld = dynamic(() => import("./DungeonWorld").then((module) => module.DungeonWorld));

type Dungeon = DungeonCardFacts & GuideIndex & { total: number };

type CatalogProps = { lang: Lang; dungeons: readonly Dungeon[] };

export function ForeverDungeonCatalog(props: CatalogProps) {
  const params = useLootQuery();
  const query = useDeferredValue(params.get("q") ?? "");
  params.delete("q");
  return <CatalogResults {...props} filtersKey={params.toString()} query={query} />;
}

// Keep the URL and the visible results on the same committed query.
function DungeonSearch({ lang, resetLimit }: { lang: Lang; resetLimit: () => void }) {
  const value = useLootQuery().get("q") ?? "";
  const search = useCatalogSearch(q => {
    resetLimit();
    updateGuide({ q });
  }, value);
  return <ForeverSearch id="dungeon-search" label={instanceCopy[lang].search} placeholder={finderCopy[lang].hint} {...search} />;
}

function catalogFilters(filtersKey: string) {
  const params = new URLSearchParams(filtersKey);
  const rawLevel = params.get("level") ?? "";
  const gear = selectedGear(params);
  const slot = params.get("lootSlot") ?? "";
  const origin = params.get("origin") ?? "";
  const region = params.get("region") ?? "";
  const progress = params.get("progress") ?? "";
  const sort = params.get("order") ?? "";
  return {
    gear, slot, origin, region, progress, sort,
    gearOnly: !!(gear.player || slot),
    filtered: !!(origin || region || progress || sort),
    rawLevel, level: validDungeonLevel(rawLevel) ? rawLevel : "",
    favorites: params.get("favorites") === "1",
  };
}

const CatalogResults = memo(function CatalogResults({ lang, dungeons, filtersKey, query }: CatalogProps & {
  filtersKey: string;
  query: string;
}) {
  const t = instanceCopy[lang];
  const ru = lang === "ru";
  const c = finderCopy[lang];
  const loot = instanceDetailCopy[lang];
  const slotName = (id: number) => loot.slots[id] || loot.other;
  const options = useMemo(() => catalogFilters(filtersKey), [filtersKey]);
  const { gear, slot, origin, region, progress, sort, gearOnly, filtered, level, favorites } = options;
  const [invalidLevel, setInvalidLevel] = useState<string | null>(null);
  const levelError = invalidLevel !== null || !validDungeonLevel(options.rawLevel);
  const [limit, setLimit] = useState(8);
  const [tool, setTool] = useState<string | null>(null);
  const [mapLoaded, loadMap] = useState(false);
  const expanded = tool ?? (gearOnly ? "loot" : filtered ? "filters" : "");
  const book = useRunBook(dungeons);
  const [stars, toggleStar] = useDungeonStars();
  const pages = useMemo(() => dungeons.map(d => {
    const run = book[d.slug] ?? { done: [] };
    const history = historyOf(run);
    const cleared = new Set(run.done.filter(i => i >= 0 && i < d.total)).size;
    const best = history.length ? bestTime(history) : undefined;
    return { ...d, run, history, cleared, record: best ? best[1] - best[0] : Infinity };
  }), [book, dungeons]);
  const itemId = lootQueryId(query);
  const match = searchCatalogue(query);
  // Count every hit for the summary, but only build links for the visible page.
  let totalHits = 0;
  const results: { name: string; detail: string; href: string }[] = [];
  const ordered = sort === "short" ? [...pages].sort((a,b) => a.total - b.total)
    : sort === "record" ? [...pages].sort((a,b) => a.record - b.record) : pages;
  const rows = ordered.filter(d => {
    if ((favorites && !stars.includes(d.slug)) || !matchesLevel(level, d.min, d.max)) return false;
    if (origin && d.fresh !== (origin === "new")) return false;
    if (region && world[d.slug as keyof typeof world][0] !== Number(region)) return false;
    if (progress === "new" && d.history.length) return false;
    if (progress === "done" && !d.history.length) return false;
    if (progress === "active" && (!d.run.started || d.run.finished)) return false;
    const direct = !itemId && match.direct(d);
    if (!gearOnly && direct) return true;
    const before = totalHits;
    const path = p(lang, "/wow/forever/dungeons/" + d.slug);
    if (!gearOnly && !itemId) {
      for (const hit of d.hits) {
        const [name, , anchor] = hit;
        if (!match.hit(d, hit)) continue;
        totalHits++;
        if (totalHits <= limit) results.push({ name, detail: d.name, href: path + "#" + anchor });
      }
    }
    for (const item of d.items) {
      const [id, name, , source, label, type, required] = item;
      if (slot && slotName(type) !== slotName(Number(slot))) continue;
      if ((level && required > Number(level)) || !matchesGear(id, gear)) continue;
      if (itemId) {
        if (String(id) !== itemId) continue;
      } else if (!direct && !match.item(d, item)) continue;
      totalHits++;
      if (totalHits > limit) continue;
      const link = new URLSearchParams({ lootSearch: String(id) });
      if (source) link.set("lootFrom", source);
      if (gear.player) link.set("player", gear.player);
      if (gear.spec) link.set("spec", gear.spec);
      results.push({ name, detail: [d.name, label, slotName(type)].filter(Boolean).join(" · "), href: path + "?" + link + "#loot" });
    }
    return totalHits > before;
  });
  const upcoming = level && !query && !gearOnly && !favorites && !origin && !region && !progress
    ? pages.filter(d => d.min > Number(level)).slice(0, 3) : [];
  return <div className={css.catalog}>
    <div className={css.bar}>
      <ForeverFilters lang={lang} live inline onReset={query || level || levelError || favorites || gearOnly || filtered ? () => {
        setInvalidLevel(null);
        updateGuide({ q: "", level: "", favorites: "", region: "", progress: "", origin: "", order: "", player: "", spec: "", lootSlot: "" });
      } : undefined}
        search={<DungeonSearch lang={lang} resetLimit={() => setLimit(8)} />}>
        <ForeverLevel id="dungeon-level" label={t.yourLevel} value={invalidLevel ?? options.rawLevel}
          error={levelError ? c.levelError + " " + c.appliedLevel(level) : undefined} onChange={event => {
            const { value, validity } = event.currentTarget;
            if (validity.badInput || !validDungeonLevel(value)) return setInvalidLevel(value);
            setInvalidLevel(null);
            updateGuide({ level: value });
          }} />
      </ForeverFilters>
      <CatalogTools lang={lang} dungeons={dungeons} options={options}
        hasRows={rows.length > 0} expanded={expanded} setTool={setTool} loadMap={loadMap} setLimit={setLimit}>
        <button type="button" className={css.control} aria-pressed={favorites} onClick={() => updateGuide({ favorites: favorites ? "" : "1" })}>
          <Star size={16} fill={favorites ? "currentColor" : "none"} aria-hidden />{dungeonText(ru).favorites}{stars.length ? ` · ${stars.length}` : ""}
        </button>
      </CatalogTools>
      <div id="catalog-world" hidden={expanded !== "world"}>{mapLoaded && <DungeonWorld rows={rows} lang={lang} open={expanded === "world"} />}</div>
      {!!results.length && <div className={css.results}>
        <strong aria-live="polite">{c.found} · {totalHits}</strong>
        <ul>{results.map((hit, i) => <li key={hit.href + i}><Link href={hit.href} prefetch={false}>
          {hit.name}<small>{hit.detail}</small>
        </Link></li>)}</ul>
        {limit < totalHits && <AtlasButton size="sm" onClick={() => setLimit(limit + 12)}>{c.more}</AtlasButton>}
      </div>}
      {!rows.length && <ForeverEmpty lang={lang} title={t.noResults} />}
      {!!upcoming.length && <p className={css.next}>
        <strong>{c.next}</strong>
        {upcoming.map(d => <Link key={d.slug} href={p(lang, "/wow/forever/dungeons/" + d.slug)} prefetch={false}>{d.name} · {d.min}–{d.max}</Link>)}
      </p>}
    </div>
    <AtlasHidden as="h2">{t.dungeons}</AtlasHidden>
    <AtlasFillGrid as="ul" min={260} max={4} label={t.dungeons}>
      {rows.map(d => <DungeonTile key={d.slug} d={d} lang={lang} first={d === rows[0]} starred={stars.includes(d.slug)} toggleStar={toggleStar} />)}
    </AtlasFillGrid>
  </div>;
});

// Opening a drawer and changing its filters affect these controls. Text edits
// only need to change the map button if the result list becomes empty.
const CatalogTools = memo(function CatalogTools({
  lang, dungeons, options, hasRows, expanded, setTool, loadMap, setLimit, children,
}: CatalogProps & {
  children: ReactNode;
  options: ReturnType<typeof catalogFilters>;
  hasRows: boolean;
  expanded: string;
  setTool: (tool: string) => void;
  loadMap: (loaded: boolean) => void;
  setLimit: (limit: number) => void;
}) {
  const t = instanceCopy[lang];
  const ru = lang === "ru";
  const c = finderCopy[lang];
  const loot = instanceDetailCopy[lang];
  const { gear, slot, origin, region, progress, sort, gearOnly, filtered } = options;
  const slots = useMemo(() => {
    const labels = new Map<string, string>();
    for (const dungeon of dungeons) for (const item of dungeon.items) {
      labels.set(loot.slots[item[5]] || loot.other, String(item[5]));
    }
    return Array.from(labels, ([label, value]) => ({label, value})).sort((a,b) => a.label.localeCompare(b.label, lang));
  }, [dungeons, lang, loot]);
  const filters = [
    ["origin", c.type, origin, [["", c.any], ["new", t.newDungeons], ["classic", c.returning]]],
    ["region", c.region, region, [["", c.allRegions], ["12", dungeonText(ru).kalimdor], ["13", dungeonText(ru).easternKingdoms]]],
    ["progress", c.progress, progress, [["", c.any], ["new", c.untouched], ["active", c.started], ["done", c.cleared]]],
    ["order", c.sort, sort, [["", c.level], ["short", c.short], ["record", c.record]]],
  ] as const;
  const active: { key: string; label: string }[] = [];
  if (!hasRows) {
    for (const [key, , value, choices] of filters) {
      if (!value || key === "order") continue;
      const label = choices.find(([id]) => id === value)?.[1];
      if (label) active.push({ key, label });
    }
    const player = foreverClasses.find(row => row.slug === gear.player);
    const spec = raidSpecs(gear.player).find(row => row.slug === gear.spec);
    if (player) active.push({ key: "player", label: player.name[lang] });
    if (spec) active.push({ key: "spec", label: spec.name[lang] });
    if (slot) active.push({ key: "lootSlot", label: loot.slots[Number(slot)] || loot.other });
  }
  const tools = [
    ["filters", c.filters, SlidersHorizontal, filtered],
    ["loot", c.gear, Gem, gearOnly],
    ["world", dungeonText(ru).worldMap, WorldMap, false],
  ] as const;
  return (
    <>
      <div className={css.toolsRow}>
        {children}
        {tools.map(([id, label, Icon, active]) =>
          (id !== "world" || hasRows) && <button type="button" key={id}
            className={css.control} aria-expanded={expanded === id} aria-controls={"catalog-" + id}
            data-active={active || undefined} onClick={() => {
              if (id === "world") loadMap(true);
              setTool(expanded === id ? "" : id);
            }}>
            <Icon size={17} aria-hidden />{label}<ChevronDown size={16} aria-hidden />
          </button>)}
      </div>
      <div id="catalog-filters" className={css.tools} hidden={expanded !== "filters"}>
          {filters.map(([key,label,value,options]) => <ForeverSelect key={key} id={"finder-" + key} label={label} value={value}
            onChange={event => updateGuide({ [key]: event.target.value })} options={options.map(([value, label]) => ({value, label}))} />)}
      </div>
      <div id="catalog-loot" className={css.tools} hidden={expanded !== "loot"}>
            <RaidGearFields lang={lang} value={gear} change={value => { setLimit(8); updateGuide(value); }} />
            <ForeverSelect id="finder-slot" label={loot.slot} value={slot}
              onChange={e => { setLimit(8); updateGuide({ lootSlot: e.target.value }); }}
              options={[{ value: "", label: loot.allSlots }, ...slots]} />
      </div>
      {active.length > 0 && <div role="group" aria-label={c.active} className={css.active}>
        {active.map(({ key, label }) => <AtlasButton key={key} aria-label={c.remove(label)}
          icon={<X size={15} aria-hidden />} onClick={() => {
            setLimit(8);
            updateGuide(key === "player" ? { player: "", spec: "" } : { [key]: "" });
          }}>{label}</AtlasButton>)}
      </div>}
    </>
  );
});

const DungeonTile = memo(function DungeonTile({ d, lang, first, starred, toggleStar }: {
  d: Dungeon & { history: ReturnType<typeof historyOf>; cleared: number };
  lang: Lang;
  first: boolean;
  starred: boolean;
  toggleStar: (slug: string) => void;
}) {
  const t = instanceCopy[lang];
  const text = dungeonText(lang === "ru");
  const href = p(lang, `/wow/forever/dungeons/${d.slug}`);
  const personal = d.history.length ? "✓ " + duration(bestTime(d.history)) : d.cleared ? d.cleared + " / " + d.total : "";
  return <AtlasInstanceCard {...instanceLook(d.slug)} className={css.card} href={href} title={d.name} priority={first} sizes="(max-width: 640px) 112px, (max-width: 1100px) 50vw, 300px"
    meta={<>
      <strong className={styles.level}>{t.level} {d.min}–{d.max}</strong>
      <span><BossIcon size={15} />{bossCount(d.bosses, lang)}</span>
      {d.time ? <span><TimerIcon size={15} />{d.time} {text.minutesSuffix}</span> : null}
      <span><MapPin aria-hidden="true" />{d.location}</span>
      {personal ? <span>{personal}</span> : null}
    </>}
    corner={<button type="button" className={css.star} aria-pressed={starred} onClick={() => toggleStar(d.slug)}
      aria-label={text.favorite + d.name}><Star size={18} fill={starred ? "currentColor" : "none"} /></button>}>
    <details className={css.preview}>
      <summary>{t.bosses}<ChevronDown size={16} aria-hidden /></summary>
      <AtlasInstanceLinks ordered label={d.name + " · " + t.bosses} items={d.route.map(([label], i) => ({ href: href + "#encounter-" + (i + 1), label }))} />
    </details>
  </AtlasInstanceCard>;
});
