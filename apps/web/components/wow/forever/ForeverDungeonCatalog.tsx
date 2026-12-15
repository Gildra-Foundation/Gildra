"use client";
import { dungeonGuideCopy } from "./dungeonGuideCopy";
import { dungeonAccess } from "./dungeonAccess";
import { GuideValue } from "./shared/GuideValue";
import world from "./dungeonWorld.json";
import { useState } from "react";
import { RaidGearFields } from "./raids/RaidGearFields";
import { matchesGear, selectedGear } from "./raids/gearFilter";
import type { GuideIndex } from "./dungeonIndex";
import { finderCopy } from "./finderCopy";
import { instanceDetailCopy } from "./instanceDetailCopy";
import { dungeonText } from "../shared/dungeons/dungeonCopy";
import { DungeonWorld } from "./DungeonWorld";
import Link from "next/link";
import { Star } from "lucide-react";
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
import { lootQueryId, matchesSearch, matchesLevel } from "./foreverFilters";
import styles from "./foreverInstances.module.css";

/** Every dungeon as a card with its painting; search by name or place, filter by the player's level. */
export function ForeverDungeonCatalog({ lang, dungeons }: { lang: Lang; dungeons: readonly (DungeonCardFacts & GuideIndex & { total: number })[] }) {
  const t = instanceCopy[lang];
  const params = useGuideQuery();
  const query = params.get("q") ?? "";
  const level = params.get("level") ?? "";
  const ru = lang === "ru";
  const c = finderCopy[lang];
  const loot = instanceDetailCopy[lang];
  const gear = selectedGear(params);
  const slot = params.get("lootSlot") ?? "";
  const gearOnly = !!(gear.player || slot);
  const slotName = (id: number) => loot.slots[id] || loot.other;
  const slots = new Map(dungeons.flatMap(d => d.items.map(item => [slotName(item[5]), String(item[5])] as const)));
  const [limit, setLimit] = useState(8);
  const origin = params.get("origin") ?? "";
  const region = params.get("region") ?? "";
  const progress = params.get("progress") ?? "";
  const sort = params.get("order") ?? "";
  const filters = [
    ["origin", c.type, origin, [["", c.any], ["new", t.newDungeons], ["classic", c.returning]]],
    ["region", c.region, region, [["", c.allRegions], ["12", dungeonText(ru).kalimdor], ["13", dungeonText(ru).easternKingdoms]]],
    ["progress", c.progress, progress, [["", c.any], ["new", c.untouched], ["active", c.started], ["done", c.cleared]]],
    ["order", c.sort, sort, [["", c.level], ["short", c.short], ["record", c.record]]],
  ] as const;
  const book = useRunBook(dungeons);
  const [stars, toggleStar] = useDungeonStars();
  const favorites = params.get("favorites") === "1";
  const pages = dungeons.map(d => {
    const run = book[d.slug] ?? { done: [] };
    const history = historyOf(run);
    const cleared = new Set(run.done.filter(i => i >= 0 && i < d.total)).size;
    const best = history.length ? bestTime(history) : undefined;
    return { ...d, run, history, cleared, record: best ? best[1] - best[0] : Infinity };
  });
  const history = pages.flatMap(d => d.history.map(pair => ({ d, pair }))).sort((a,b) => b.pair[1] - a.pair[1]);
  const complete = pages.filter(d => d.history.length).length;
  const explored = pages.reduce((n,d) => n + (d.history.length ? d.total : d.cleared), 0);
  const total = pages.reduce((n,d) => n + d.total, 0);
  const itemId = lootQueryId(query);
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
    const direct = !itemId && matchesSearch(query, d.search);
    if (!gearOnly && direct) return true;
    const before = results.length;
    const path = p(lang, "/wow/forever/dungeons/" + d.slug);
    if (!gearOnly && !itemId) {
      for (const [name, alias, anchor] of d.hits) {
        if (matchesSearch(query, [name, alias, ...d.search])) results.push({ name, detail: d.name, href: path + "#" + anchor });
      }
    }
    for (const [id, name, alias, source, label, type, required] of d.items) {
      if (slot && slotName(type) !== slotName(Number(slot))) continue;
      if ((level && required > Number(level)) || !matchesGear(id, gear)) continue;
      if (itemId) {
        if (String(id) !== itemId) continue;
      } else if (!direct && !matchesSearch(query, [name, alias, String(id), label, source, ...d.search])) continue;
      const link = new URLSearchParams({ lootSearch: String(id) });
      if (source) link.set("lootFrom", source);
      if (gear.player) link.set("player", gear.player);
      if (gear.spec) link.set("spec", gear.spec);
      results.push({ name, detail: [d.name, label, slotName(type)].filter(Boolean).join(" · "), href: path + "?" + link + "#loot" });
    }
    return results.length > before;
  });
  const next = rows.filter(d => d.run.started && !d.run.finished).sort((a,b) => b.run.started! - a.run.started!)[0]
    ?? rows.find(d => !d.history.length) ?? rows[0];
  const resume = next?.run.started && !next.run.finished;
  const target = next ? Array.from({ length: next.total }, (_, i) => i).find(i => !next.run.done.includes(i)) : undefined;
  const upcoming = level && !query && !gearOnly && !favorites && !origin && !region && !progress
    ? pages.filter(d => d.min > Number(level)).slice(0, 3) : [];
  return <div className={styles.catalog}>
    <ForeverPanel>
      <div className={css.overview}>
        <div className={css.progress}>
          <strong>{dungeonText(ru).dungeonsCleared} · <GuideValue>{complete} / {pages.length}</GuideValue></strong>
          <progress value={explored} max={total} aria-label={dungeonText(ru).pullsExplored} />
          <small>{dungeonText(ru).pullsExplored} · {explored} / {total}</small>
        </div>
        {next && <Link className={css.next} prefetch={false} href={p(lang, "/wow/forever/dungeons/" + next.slug) + (resume && target !== undefined ? "#pull-" + (target + 1) : "")}>
          <span>{resume ? (dungeonText(ru).resume) : next.history.length ? (dungeonText(ru).runAgain) : (dungeonText(ru).upNext)}</span>
          <strong>{next.name} →</strong>
          <small>{t.level} {next.min}–{next.max}{resume && target !== undefined ? (dungeonText(ru).pullLabel) + (target + 1) : ""}</small>
        </Link>}
      </div>
      <details className={css.history}>
        <summary>{dungeonText(ru).runHistoryAndRecords}</summary>
        {!history.length ? <p>{dungeonText(ru).clearInstructions}</p> :
          <ol>{history.map(({d, pair}) => <li key={d.slug + pair[0]}>
            <Link href={p(lang, "/wow/forever/dungeons/" + d.slug)}>{d.name}</Link>
            <time dateTime={new Date(pair[1]).toISOString()}>{new Date(pair[1]).toLocaleString(lang, { dateStyle: "medium", timeStyle: "short" })}</time>
            <span>{duration(pair)}</span>
            {pair === bestTime(d.history) && <b>{dungeonText(ru).best}</b>}
          </li>)}</ol>}
      </details>
    </ForeverPanel>
    <ForeverPanel>
      <ForeverFilters lang={lang} live inline onReset={query || level || favorites || gearOnly || filters.some(f => f[2]) ? () => updateGuide({ q: "", level: "", favorites: "", region: "", progress: "", origin: "", order: "", player: "", spec: "", lootSlot: "" }) : undefined}
        search={<ForeverSearch id="dungeon-search" label={t.search} placeholder={c.hint} value={query} onChange={e => { setLimit(8); updateGuide({ q: e.target.value }); }} />}>
        <ForeverLevel id="dungeon-level" label={t.yourLevel} value={level} onChange={e => updateGuide({ level: e.target.value })} />
        <AtlasButton size="sm" aria-pressed={favorites} onClick={() => updateGuide({ favorites: favorites ? "" : "1" })} icon={<Star fill={favorites ? "currentColor" : "none"} />}>{dungeonText(ru).favorites} · {stars.length}</AtlasButton>
      </ForeverFilters>
      <details className={css.history} open={filters.some(f => f[2]) || undefined}>
        <summary>{c.filters}</summary>
        <div className={css.tools}>
        {filters.map(([key,label,value,options]) => <ForeverSelect key={key} id={"finder-" + key} label={label} value={value}
          onChange={event => updateGuide({ [key]: event.target.value })} options={options.map(([value, label]) => ({value, label}))} />)}
        </div>
      </details>
      <details className={css.history} open={gearOnly || undefined}>
        <summary>{c.gear}</summary>
        <div className={css.tools}>
          <RaidGearFields lang={lang} value={gear} change={value => { setLimit(8); updateGuide(value); }} />
          <ForeverSelect id="finder-slot" label={loot.slot} value={slot}
            onChange={e => { setLimit(8); updateGuide({ lootSlot: e.target.value }); }}
            options={[{ value: "", label: loot.allSlots }, ...Array.from(slots, ([label, value]) => ({label, value})).sort((a,b) => a.label.localeCompare(b.label, lang))]} />
        </div>
      </details>
      {!!results.length && <div className={css.results}>
        <strong aria-live="polite">{c.found} · {results.length}</strong>
        <div>{results.slice(0, limit).map((hit, i) => <Link href={hit.href} key={hit.href + i} prefetch={false}>
          {hit.name}<small>{hit.detail}</small>
        </Link>)}</div>
        {limit < results.length && <AtlasButton size="sm" onClick={() => setLimit(limit + 12)}>{c.more}</AtlasButton>}
      </div>}
      {!!upcoming.length && <div className={css.tools}>
        <strong>{c.next}</strong>
        {upcoming.map(d => <Link key={d.slug} href={p(lang, "/wow/forever/dungeons/" + d.slug)} prefetch={false}>{d.name} · {d.min}–{d.max}</Link>)}
      </div>}
      <DungeonWorld rows={rows} lang={lang} />
      {!rows.length && <ForeverEmpty lang={lang} title={t.noResults} />}
    </ForeverPanel>
    {!!rows.length && <InstanceCardGrid>{rows.map(d => <li className={css.tile} key={d.slug}>
      <div className={css.cover}>
      <button type="button" className={css.star} aria-pressed={stars.includes(d.slug)} onClick={() => toggleStar(d.slug)}
        aria-label={(dungeonText(ru).favorite) + d.name}><Star size={18} fill={stars.includes(d.slug) ? "currentColor" : "none"} /></button>
      <InstanceCard compact art={d.slug} href={p(lang, `/wow/forever/dungeons/${d.slug}`)} title={d.name} alias={d.alias} location={d.location}
        tag={d.fresh ? t.fresh : undefined} facts={[`${t.level} ${d.min}–${d.max}`, bossCount(d.bosses, lang), ...(dungeonAccess(d.slug, lang)?.slice(0, 1) ?? []), ...(d.history.length ? ["✓ " + duration(bestTime(d.history))] : d.cleared ? [d.cleared + " / " + d.total] : [])]} />
      </div>
      <nav className={css.jumps} aria-label={d.name}>
        {Object.entries({map: c.map, route: dungeonGuideCopy[lang].route, loot: loot.loot}).map(([id,label]) =>
          <Link key={id} href={p(lang, "/wow/forever/dungeons/" + d.slug) + "#" + id} prefetch={false}>{label}</Link>)}
      </nav>
      <details className={css.preview}>
        <summary>{c.preview} · {d.total}{d.time && " · ≈ " + d.time + " " + dungeonText(ru).minutesSuffix}</summary>
        <ol>{d.route.map(([name, pull], i) => <li key={name}>
          <Link href={p(lang, "/wow/forever/dungeons/" + d.slug) + "#encounter-" + (i + 1)} prefetch={false}>{name}</Link>
          {!!pull && <Link href={p(lang, "/wow/forever/dungeons/" + d.slug) + "#pull-" + pull} prefetch={false}>{dungeonText(ru).pullLabel}{pull}</Link>}
        </li>)}</ol>
      </details>
    </li>)}</InstanceCardGrid>}
  </div>;
}
