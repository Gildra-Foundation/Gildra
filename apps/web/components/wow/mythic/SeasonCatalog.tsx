"use client";
import { useState, type ReactNode } from "react";
import { AtlasGrid } from "@gildra/atlas-ui/AtlasGrid";
import gates from "@/data/wow/mythic-reviews/entrances.json";
import { useRun, useDungeonStars, useRunBook } from "../forever/useDungeonSave";
import { SeasonEntrance, SeasonStar } from "./SeasonEntrance";
import { RunJournal } from "./RunJournal";
import { bookKey, translate, type Language } from "./guideCopy";
import s from "./guide.module.css";
import cardStyles from "./dungeonCardGrid.module.css";
type Place = keyof typeof gates;
type Entry = { slug: Place; name: string; alias: string; href: string; total: number };
const keys = Object.keys(gates).map((k) => ({ slug: bookKey(k) }));
function resume(row: Entry, done: number[]) {
  const next = Array.from({ length: row.total }, (_, i) => i).find((i) => !done.includes(i));
  return row.href + (next === undefined ? "#route" : "#pull-" + (next + 1));
}
export function CardProgress({ entry, locale }: { entry: Entry; locale: Language }) {
  const { slug, name, total } = entry,
    [run] = useRun(bookKey(slug));
  return (
    <>
      <SeasonStar slug={slug} name={name} locale={locale} />
      <SeasonEntrance slug={slug} name={name} locale={locale} />
      {run.started && (
        <a href={resume(entry, run.done)}>
          {run.finished ? "✓" : translate(locale)("Resume", "Продолжить")} {run.done.length}/{total}
        </a>
      )}
    </>
  );
}
export function SeasonCatalog({
  entries,
  children,
  locale,
}: {
  entries: Entry[];
  children: ReactNode[];
  locale: Language;
}) {
  const [query, search] = useState(""),
    [mode, filter] = useState(""),
    [area, choose] = useState("");
  const t = translate(locale),
    [stars] = useDungeonStars("midnight-season-2"),
    book = useRunBook(keys);
  const rows = entries.map((e, i) => ({ ...e, card: children[i], gate: gates[e.slug], run: book[bookKey(e.slug)] }));
  const remaining = rows.filter((x) => !x.run?.finished);
  const next =
    remaining.filter((x) => x.run?.started).sort((a, b) => (b.run.started ?? 0) - (a.run.started ?? 0))[0] ??
    remaining.find((x) => stars.includes(x.slug)) ??
    remaining[0];
  const shown = rows.filter(
    (x) =>
      (!area || area === x.gate.region.en) &&
      [x.name, x.alias, x.slug, ...Object.values(x.gate.zone), ...Object.values(x.gate.region)]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()) &&
      (!mode ||
        (mode === "stars"
          ? stars.includes(x.slug)
          : mode === "done"
            ? x.run?.finished
            : mode === "active"
              ? x.run?.started && !x.run.finished
              : !x.run?.started)),
  );
  return (
    <>
      <div className={s.section}>
        <div className={s.bar}>
          <input
            type="search"
            aria-label={t("Search dungeons", "Поиск подземелий")}
            placeholder={t("Dungeon or zone", "Подземелье или зона")}
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <select aria-label={t("Region", "Регион")} value={area} onChange={(e) => choose(e.target.value)}>
            <option value="">{t("All regions", "Все регионы")}</option>
            {Array.from(new Map(rows.map((x) => [x.gate.region.en, x.gate.region[locale]])), ([id, v]) => (
              <option key={id} value={id}>
                {v}
              </option>
            ))}
          </select>
          <select aria-label={t("Progress", "Прогресс")} value={mode} onChange={(e) => filter(e.target.value)}>
            <option value="">{t("All dungeons", "Все подземелья")}</option>
            <option value="stars">{t("Favorites", "Избранное")}</option>
            <option value="active">{t("In progress", "Начаты")}</option>
            <option value="done">{t("Completed", "Пройдены")}</option>
            <option value="new">{t("Not started", "Не начаты")}</option>
          </select>
        </div>
        <div className={s.bar}>
          <strong>
            {t("Completed", "Пройдено")} · {rows.length - remaining.length}/{rows.length}
          </strong>
          <progress max={rows.length} value={rows.length - remaining.length} aria-label={t("Progress", "Прогресс")} />
          {next && (
            <a href={resume(next, next.run?.done ?? [])}>
              {next.run?.started ? t("Resume", "Продолжить") : t("Next", "Далее")} · {next.name}
            </a>
          )}
        </div>
        {rows
          .filter((x) => x.run?.finished || x.run?.history?.length)
          .map((x) => (
            <div key={x.slug}>
              <strong>{x.name}</strong>
              <RunJournal id={bookKey(x.slug)} locale={locale} />
            </div>
          ))}
        {!shown.length && <p role="status">{t("No matches", "Ничего не найдено")}</p>}
      </div>
      <AtlasGrid min={290} fit className={cardStyles.hubGrid}>
        {shown.map((x) => x.card)}
      </AtlasGrid>
    </>
  );
}
