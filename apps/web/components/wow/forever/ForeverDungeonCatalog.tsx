"use client";
import { dungeonGuideCopy } from "./dungeonGuideCopy";
import { dungeonAccess } from "./dungeonAccess";
import world from "./dungeonWorld.json";
import { memo, useDeferredValue, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { RaidGearFields } from "./raids/RaidGearFields";
import { matchesGear, selectedGear } from "./raids/gearFilter";
import type { GuideIndex } from "./dungeonIndex";
import { finderCopy } from "./finderCopy";
import { instanceDetailCopy } from "./instanceDetailCopy";
import { dungeonText } from "../shared/dungeons/dungeonCopy";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ChevronDown, Gem, Map as WorldMap, MapPinned, Route, SlidersHorizontal, Star } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { useDungeonStars, useRunBook } from "../shared/dungeons/useDungeonSave";
import { historyOf, duration, bestTime } from "../shared/dungeons/dungeonHistory";
import css from "./catalog.module.css";
import { useGuideQuery, updateGuide } from "./guideQuery";
import { p, type Lang } from "@/lib/i18n-paths";
import { ForeverFilters, ForeverLevel, ForeverSelect, ForeverSearch } from "./shared/ForeverFilters";
import { ForeverPanel } from "./shared/ForeverPanel";
import { ForeverEmpty } from "./shared/ForeverStates";
import { bossCount, instanceCopy } from "./instanceCopy";
import type { DungeonCardFacts } from "./instanceFacts";
import { InstanceCard, InstanceCardGrid } from "./InstanceCard";
import { lootQueryId, createDungeonSearch, matchesLevel } from "./foreverFilters";
import styles from "./foreverInstances.module.css";

/** Every dungeon as a card with its painting; search by name or place, filter by the player's level. */
const searchCatalogue = createDungeonSearch();
const DungeonWorld = dynamic(() => import("./DungeonWorld").then((module) => module.DungeonWorld));

type Dungeon = DungeonCardFacts & GuideIndex & { total: number };

type CatalogProps = { lang: Lang; dungeons: readonly Dungeon[] };

export function ForeverDungeonCatalog(props: CatalogProps) {
  const params = useGuideQuery();
  const value = params.get("q") ?? "";
  const query = useDeferredValue(value);
  const field = useRef<HTMLInputElement>(null);
  // Native edits already have the right text and caret. Only write the field
  // on a deep link, reset or history change, independently of the slower list.
  useLayoutEffect(() => {
    if (field.current && field.current.value !== value) field.current.value = value;
  }, [value]);
  params.delete("q");
  return <CatalogResults {...props} filtersKey={params.toString()} query={query} field={field} />;
}

function catalogFilters(filtersKey: string) {
  const params = new URLSearchParams(filtersKey);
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
    level: params.get("level") ?? "",
    favorites: params.get("favorites") === "1",
  };
}

const CatalogResults = memo(function CatalogResults({ lang, dungeons, filtersKey, query, field }: CatalogProps & {
  filtersKey: string;
  query: string;
  field: RefObject<HTMLInputElement | null>;
}) {
  const t = instanceCopy[lang];
  const c = finderCopy[lang];
  const loot = instanceDetailCopy[lang];
  const slotName = (id: number) => loot.slots[id] || loot.other;
  const options = useMemo(() => catalogFilters(filtersKey), [filtersKey]);
  const { gear, slot, origin, region, progress, sort, gearOnly, filtered, level, favorites } = options;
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
  return <div className={styles.catalog}>
    <ForeverPanel className={css.filters}>
      <CatalogBar lang={lang} field={field} options={options} searching={!!query} starCount={stars.length} setLimit={setLimit} />
      <CatalogTools lang={lang} dungeons={dungeons} options={options}
        hasRows={rows.length > 0} expanded={expanded} setTool={setTool} loadMap={loadMap} setLimit={setLimit} />
      <div id="catalog-world" className={css.drawer} inert={expanded !== "world"}>
        <div>{mapLoaded && <DungeonWorld rows={rows} lang={lang} open={expanded === "world"} />}</div>
      </div>
      {!!results.length && <div className={css.results}>
        <strong aria-live="polite">{c.found} · {totalHits}</strong>
        <div>{results.map((hit, i) => <Link href={hit.href} key={hit.href + i} prefetch={false}>
          {hit.name}<small>{hit.detail}</small>
        </Link>)}</div>
        {limit < totalHits && <AtlasButton size="sm" onClick={() => setLimit(limit + 12)}>{c.more}</AtlasButton>}
      </div>}
      {!!upcoming.length && <div className={css.tools}>
        <strong>{c.next}</strong>
        {upcoming.map(d => <Link key={d.slug} href={p(lang, "/wow/forever/dungeons/" + d.slug)} prefetch={false}>{d.name} · {d.min}–{d.max}</Link>)}
      </div>}
      {!rows.length && <ForeverEmpty lang={lang} title={t.noResults} />}
    </ForeverPanel>
    {!!rows.length && <InstanceCardGrid>{rows.map(d => <DungeonTile key={d.slug} d={d} lang={lang}
      starred={stars.includes(d.slug)} toggleStar={toggleStar} />)}</InstanceCardGrid>}
  </div>;
});

const CatalogBar = memo(function CatalogBar({ lang, field, options, searching, starCount, setLimit }: {
  lang: Lang;
  field: RefObject<HTMLInputElement | null>;
  options: ReturnType<typeof catalogFilters>;
  searching: boolean;
  starCount: number;
  setLimit: (limit: number) => void;
}) {
  const t = instanceCopy[lang];
  const { level, favorites, gearOnly, filtered } = options;
  return (
    <ForeverFilters lang={lang} live inline onReset={searching || level || favorites || gearOnly || filtered ? () => updateGuide({ q: "", level: "", favorites: "", region: "", progress: "", origin: "", order: "", player: "", spec: "", lootSlot: "" }) : undefined}
      search={<ForeverSearch ref={field} id="dungeon-search" label={t.search} placeholder={finderCopy[lang].hint}
        onChange={event => {
          setLimit(8);
          updateGuide({ q: event.target.value });
        }} />}>
      <ForeverLevel id="dungeon-level" label={t.yourLevel} value={level} onChange={e => updateGuide({ level: e.target.value })} />
      <AtlasButton className={css.favorite} aria-pressed={favorites} onClick={() => updateGuide({ favorites: favorites ? "" : "1" })} icon={<Star fill={favorites ? "currentColor" : "none"} />}>{dungeonText(lang === "ru").favorites} · {starCount}</AtlasButton>
    </ForeverFilters>
  );
});

// Opening a drawer and changing its filters affect these controls. Text edits
// only need to change the map button if the result list becomes empty.
const CatalogTools = memo(function CatalogTools({
  lang, dungeons, options, hasRows, expanded, setTool, loadMap, setLimit,
}: CatalogProps & {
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
  const tools = [
    ["filters", c.filters, SlidersHorizontal, filtered],
    ["loot", c.gear, Gem, gearOnly],
    ["world", dungeonText(ru).worldMap, WorldMap, false],
  ] as const;
  return (
    <>
      <div className={css.toolsRow}>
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
      <div id="catalog-filters" className={css.drawer} inert={expanded !== "filters"}>
        <div><div className={css.tools}>
          {filters.map(([key,label,value,options]) => <ForeverSelect key={key} id={"finder-" + key} label={label} value={value}
            onChange={event => updateGuide({ [key]: event.target.value })} options={options.map(([value, label]) => ({value, label}))} />)}
        </div></div>
      </div>
      <div id="catalog-loot" className={css.drawer} inert={expanded !== "loot"}>
        <div><div className={css.tools}>
            <RaidGearFields lang={lang} value={gear} change={value => { setLimit(8); updateGuide(value); }} />
            <ForeverSelect id="finder-slot" label={loot.slot} value={slot}
              onChange={e => { setLimit(8); updateGuide({ lootSlot: e.target.value }); }}
              options={[{ value: "", label: loot.allSlots }, ...slots]} />
        </div></div>
      </div>
    </>
  );
});

// Filtering changes the set of cards, but the route links on retained cards stay the same.
const DungeonTile = memo(function DungeonTile({ d, lang, starred, toggleStar }: {
  d: Dungeon & { history: ReturnType<typeof historyOf>; cleared: number };
  lang: Lang;
  starred: boolean;
  toggleStar: (slug: string) => void;
}) {
  const t = instanceCopy[lang];
  const c = finderCopy[lang];
  const ru = lang === "ru";
  return <li className={css.tile}>
    <div className={css.cover}>
      <button type="button" className={css.star} aria-pressed={starred} onClick={() => toggleStar(d.slug)}
        aria-label={(dungeonText(ru).favorite) + d.name}><Star size={18} fill={starred ? "currentColor" : "none"} /></button>
      <InstanceCard compact art={d.slug} href={p(lang, `/wow/forever/dungeons/${d.slug}`)} title={d.name} alias={d.alias} location={d.location}
        tag={d.fresh ? t.fresh : undefined} facts={[`${t.level} ${d.min}–${d.max}`, bossCount(d.bosses, lang), ...(dungeonAccess(d.slug, lang)?.slice(0, 1) ?? []), ...(d.history.length ? ["✓ " + duration(bestTime(d.history))] : d.cleared ? [d.cleared + " / " + d.total] : [])]} />
    </div>
    <nav className={css.jumps} aria-label={d.name}>
      {([["map", c.map, MapPinned], ["route", dungeonGuideCopy[lang].route, Route], ["loot", instanceDetailCopy[lang].loot, Gem]] as const).map(([id,label,Icon]) =>
        <Link key={id} href={p(lang, "/wow/forever/dungeons/" + d.slug) + "#" + id} prefetch={false}><Icon size={16} aria-hidden />{label}</Link>)}
    </nav>
    <details className={css.preview}>
      <summary><span>{c.preview} · {d.total}{d.time && " · ≈ " + d.time + " " + dungeonText(ru).minutesSuffix}</span><ChevronDown size={16} aria-hidden /></summary>
      <ol>{d.route.map(([name, pull], i) => <li key={name}>
        <Link href={p(lang, "/wow/forever/dungeons/" + d.slug) + "#encounter-" + (i + 1)} prefetch={false}>{name}</Link>
        {!!pull && <Link href={p(lang, "/wow/forever/dungeons/" + d.slug) + "#pull-" + pull} prefetch={false}>{dungeonText(ru).pull} {pull}</Link>}
      </li>)}</ol>
    </details>
  </li>;
});
