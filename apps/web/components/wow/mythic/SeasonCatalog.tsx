"use client";
import { usePanelArt } from "../shared/usePanelArt";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { ZoneTiles } from "../shared/dungeons/ZoneTiles";
import r from "../shared/dungeons/run.module.css";
import { startTransition, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AtlasGrid } from "@gildra/atlas-ui/AtlasGrid";
import gates from "@/lib/data/wow/mythicEntrances";
import { useRun, useDungeonStars, useRunBook } from "../shared/dungeons/useDungeonSave";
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
  return row.href + (next === undefined ? "#map" : "#pull-" + (next + 1));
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
// Keep the controlled text edit independent from map and card updates.
function SeasonSearch({ locale, onTerm }: { locale: Language; onTerm: (term: string) => void }) {
  const [text, setText] = useState("");
  const t = translate(locale);
  return (
    <input
      type="search"
      aria-label={t("Search dungeons", "Поиск подземелий")}
      placeholder={t("Dungeon or zone", "Подземелье или зона")}
      value={text}
      onChange={event => {
        const value = event.target.value;
        setText(value);
        startTransition(() => onTerm(value.trim().toLowerCase()));
      }}
    />
  );
}

// The blurred continuation normally follows the height of the whole page.
// Keep its full-list crop behind the backdrop's clip while filtering on a
// phone, without forcing a layout read on focus or changing the animation.
function useSeasonBackdrop(filtered: boolean) {
  const fullHeight = useRef(0);
  useLayoutEffect(() => {
    const continuation = document.querySelector<HTMLElement>("[data-mythic-hub-continuation]");
    if (!continuation || typeof ResizeObserver === "undefined") return;
    if (filtered) {
      if (!fullHeight.current) return;
      continuation.style.minHeight = fullHeight.current + "px";
      const width = window.innerWidth;
      const resize = () => {
        if (window.innerWidth !== width) continuation.style.minHeight = "";
      };
      window.addEventListener("resize", resize);
      return () => {
        window.removeEventListener("resize", resize);
        continuation.style.minHeight = "";
      };
    }
    const observer = new ResizeObserver(([entry]) => {
      fullHeight.current = entry.contentRect.width <= 640 ? entry.contentRect.height : 0;
    });
    observer.observe(continuation);
    return () => observer.disconnect();
  }, [filtered]);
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
  const [term, search] = useState(""),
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
      [
        x.name,
        x.alias,
        x.slug,
        ...Object.values(x.gate.zone),
        ...Object.values(x.gate.region),
        ...Object.values(x.gate.continent.name),
      ]
        .join(" ")
        .toLowerCase()
        .includes(term) &&
      (!mode ||
        (mode === "stars"
          ? stars.includes(x.slug)
          : mode === "done"
            ? x.run?.finished
            : mode === "active"
              ? x.run?.started && !x.run.finished
              : !x.run?.started)),
  );
  // Filtering hides slots in place. The same observer can follow them
  // through every search, including when a hidden card becomes visible.
  usePanelArt("season");
  useSeasonBackdrop(shown.length < rows.length);
  return (
    <>
      <div className={s.section}>
        <div className={s.bar}>
          <SeasonSearch locale={locale} onTerm={search} />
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
        <SeasonMap entries={shown} locale={locale} />
        {!shown.length && <p role="status">{t("No matches", "Ничего не найдено")}</p>}
      </div>
      <AtlasGrid min={290} fit className={cardStyles.hubGrid}>
        {/* Preserve decoded scenes, controls and motion observers across searches. */}
        {rows.map(row => (
          <div key={row.slug} hidden={!shown.includes(row)} className={cardStyles.slot}>
            {row.card}
          </div>
        ))}
      </AtlasGrid>
    </>
  );
}

function SeasonMap({ entries, locale }: { entries: Entry[]; locale: Language }) {
  const t = translate(locale),
    [selected, choose] = useState(2537),
    [open, show] = useState(false);
  const regions = new Map(entries.map((x) => [gates[x.slug].continent.map, gates[x.slug].continent]));
  const area = regions.get(selected) ?? regions.values().next().value;
  if (!area) return null;
  const list = entries.filter((x) => gates[x.slug].continent.map === area.map);
  return (
    <details onToggle={(e) => show(e.currentTarget.open)}>
      <summary>{t("Dungeon entrances", "Карта входов")}</summary>
      {open && (
        <div className={s.bar}>
          {Array.from(regions, ([k, v]) => (
            <AtlasButton key={k} size="sm" aria-pressed={area.map === k} onClick={() => choose(k)}>
              {v.name[locale]}
            </AtlasButton>
          ))}
        </div>
      )}
      {open && (
        <div className={s.grid}>
          <div
            className={r.zone}
            style={{
              gridTemplateColumns: "repeat(4," + 25600 / area.width + "%)",
              gridTemplateRows: "repeat(3," + 25600 / area.height + "%)",
            }}
          >
            <ZoneTiles key={area.map} base={"/maps/tiles/" + t("", "ru/") + area.map + "/2"} ru={locale === "ru"} />
            {list.map((x, i) => {
              const a = gates[x.slug].continent;
              return (
                <a
                  className={s.place}
                  key={x.slug}
                  href={x.href}
                  title={x.name}
                  aria-label={x.name}
                  style={{ left: a.x * 100 + "%", top: a.y * 100 + "%" }}
                >
                  {i + 1}
                </a>
              );
            })}
          </div>
          <div>
            {list.map((x, i) => (
              <div className={s.bar} key={x.slug}>
                <a href={x.href}>
                  {i + 1} · {x.name}
                </a>
                <SeasonEntrance {...x} locale={locale} />
              </div>
            ))}
          </div>
        </div>
      )}
    </details>
  );
}
