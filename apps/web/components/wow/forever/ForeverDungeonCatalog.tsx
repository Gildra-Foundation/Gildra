"use client";
import { DungeonWorld } from "./DungeonWorld";
import Link from "next/link";
import { Star } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { useDungeonStars, useRunBook } from "./useDungeonSave";
import { historyOf, duration, bestTime } from "./dungeonHistory";
import css from "./catalog.module.css";
import { useState } from "react";
import { p, type Lang } from "@/lib/i18n-paths";
import { ForeverFilters, ForeverLevel, ForeverSearch } from "./shared/ForeverFilters";
import { ForeverPanel } from "./shared/ForeverPanel";
import { ForeverEmpty } from "./shared/ForeverStates";
import { bossCount, instanceCopy } from "./instanceCopy";
import type { DungeonCardFacts } from "./instanceFacts";
import { InstanceCard, InstanceCardGrid } from "./InstanceCard";
import { matchesSearch, matchesLevel } from "./foreverFilters";
import styles from "./foreverInstances.module.css";

/** Every dungeon as a card with its painting; search by name or place, filter by the player's level. */
export function ForeverDungeonCatalog({ lang, dungeons }: { lang: Lang; dungeons: readonly (DungeonCardFacts & { total: number })[] }) {
  const t = instanceCopy[lang];
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("");
  const ru = lang === "ru";
  const book = useRunBook(dungeons);
  const [stars, toggleStar] = useDungeonStars();
  const [favorites, onlyFavorites] = useState(false);
  const pages = dungeons.map(d => {
    const run = book[d.slug] ?? { done: [] };
    const history = historyOf(run);
    const cleared = new Set(run.done.filter(i => i >= 0 && i < d.total)).size;
    return { ...d, run, history, cleared };
  });
  const history = pages.flatMap(d => d.history.map(pair => ({ d, pair }))).sort((a,b) => b.pair[1] - a.pair[1]);
  const complete = pages.filter(d => d.history.length).length;
  const explored = pages.reduce((n,d) => n + (d.history.length ? d.total : d.cleared), 0);
  const total = pages.reduce((n,d) => n + d.total, 0);
  const rows = pages.filter(d => (!favorites || stars.includes(d.slug)) && matchesSearch(query, d.search) && matchesLevel(level, d.min, d.max));
  const next = rows.filter(d => d.run.started && !d.run.finished).sort((a,b) => b.run.started! - a.run.started!)[0]
    ?? rows.find(d => !d.history.length) ?? rows[0];
  const resume = next?.run.started && !next.run.finished;
  const target = next ? Array.from({ length: next.total }, (_, i) => i).find(i => !next.run.done.includes(i)) : undefined;
  return <div className={styles.catalog}>
    <ForeverPanel>
      <div className={css.overview}>
        <div className={css.progress}>
          <strong>{ru ? "Пройдено подземелий" : "Dungeons cleared"} · {complete} / {pages.length}</strong>
          <progress value={explored} max={total} aria-label={ru ? "Исследовано пулов" : "Pulls explored"} />
          <small>{ru ? "Исследовано пулов" : "Pulls explored"} · {explored} / {total}</small>
        </div>
        {next && <Link className={css.next} prefetch={false} href={p(lang, "/wow/forever/dungeons/" + next.slug) + (resume && target !== undefined ? "#pull-" + (target + 1) : "")}>
          <span>{resume ? (ru ? "Продолжить" : "Resume") : next.history.length ? (ru ? "Пройти снова" : "Run again") : (ru ? "Куда дальше" : "Up next")}</span>
          <strong>{next.name} →</strong>
          <small>{t.level} {next.min}–{next.max}{resume && target !== undefined ? (ru ? " · Пул " : " · Pull ") + (target + 1) : ""}</small>
        </Link>}
      </div>
      <details className={css.history}>
        <summary>{ru ? "История прохождений и рекорды" : "Run history and records"}</summary>
        {!history.length ? <p>{ru ? "Завершите первое прохождение, отметив все пулы на карте." : "Clear every pull on a map to record your first run."}</p> :
          <ol>{history.map(({d, pair}) => <li key={d.slug + pair[0]}>
            <Link href={p(lang, "/wow/forever/dungeons/" + d.slug)}>{d.name}</Link>
            <time dateTime={new Date(pair[1]).toISOString()}>{new Date(pair[1]).toLocaleString(lang, { dateStyle: "medium", timeStyle: "short" })}</time>
            <span>{duration(pair)}</span>
            {pair === bestTime(d.history) && <b>{ru ? "Рекорд" : "Best"}</b>}
          </li>)}</ol>}
      </details>
    </ForeverPanel>
    <ForeverPanel>
      <ForeverFilters lang={lang} live inline onReset={query || level || favorites ? () => { setQuery(""); setLevel(""); onlyFavorites(false); } : undefined}
        search={<ForeverSearch id="dungeon-search" label={t.search} placeholder={t.searchHint} value={query} onChange={e => setQuery(e.target.value)} />}>
        <ForeverLevel id="dungeon-level" label={t.yourLevel} value={level} onChange={e => setLevel(e.target.value)} />
        <AtlasButton size="sm" aria-pressed={favorites} onClick={() => onlyFavorites(!favorites)} icon={<Star fill={favorites ? "currentColor" : "none"} />}>{ru ? "Избранное" : "Favorites"} · {stars.length}</AtlasButton>
      </ForeverFilters>
      <DungeonWorld rows={rows} lang={lang} />
      {!rows.length && <ForeverEmpty lang={lang} title={t.noResults} />}
    </ForeverPanel>
    {!!rows.length && <InstanceCardGrid>{rows.map(d => <li className={css.tile} key={d.slug}>
      <button type="button" className={css.star} aria-pressed={stars.includes(d.slug)} onClick={() => toggleStar(d.slug)}
        aria-label={(ru ? "Избранное · " : "Favorite · ") + d.name}><Star size={18} fill={stars.includes(d.slug) ? "currentColor" : "none"} /></button>
      <InstanceCard compact art={d.slug} href={p(lang, `/wow/forever/dungeons/${d.slug}`)} title={d.name} alias={d.alias} location={d.location}
        tag={d.fresh ? t.fresh : undefined} facts={[`${t.level} ${d.min}–${d.max}`, bossCount(d.bosses, lang), ...(d.history.length ? ["✓ " + duration(bestTime(d.history))] : d.cleared ? [d.cleared + " / " + d.total] : [])]} />
    </li>)}</InstanceCardGrid>}
  </div>;
}
