"use client";
import { useState, type ReactNode } from "react";
import { MapIcon } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasFillGrid } from "@gildra/atlas-ui/AtlasFillGrid";
import { AtlasSection } from "@gildra/atlas-ui/AtlasSection";
import { AtlasSegmented } from "@gildra/atlas-ui/AtlasSegmented";
import gates from "@/lib/data/wow/mythicEntrances";
import { ZoneTiles } from "../shared/dungeons/ZoneTiles";
import { useDungeonStars, useRun, useRunBook } from "../shared/dungeons/useDungeonSave";
import { RunJournal } from "./RunJournal";
import { EntranceDialog, mapGrid } from "./SeasonEntrance";
import { bookKey, type Language } from "./guideCopy";
import { mythicAtlasCopy } from "./mythicAtlasCopy";
import s from "./dungeonCardGrid.module.css";

type Place = keyof typeof gates;
type Entry = { slug: Place; name: string; href: string; total: number };
type Mode = "all" | "favorites" | "active" | "done";
const keys = Object.keys(gates).map((slug) => ({ slug: bookKey(slug) }));

/** The next pull that is not done yet, or the map of a finished route. */
function resume(row: Entry, done: number[]) {
  const next = Array.from({ length: row.total }, (_, i) => i).find((i) => !done.includes(i));
  return row.href + (next === undefined ? "#map" : "#pull-" + (next + 1));
}

/** The saved run of a dungeon on its card; nothing for a player who has not started one. */
export function CardProgress({ entry, locale }: { entry: Entry; locale: Language }) {
  const [run] = useRun(bookKey(entry.slug));
  const copy = mythicAtlasCopy[locale];
  if (!run.started) return null;
  return (
    <a className={s.progress} data-done={run.finished ? "" : undefined} href={resume(entry, run.done)}>
      {run.finished ? copy.completed : copy.resume} {run.done.length}/{entry.total}
    </a>
  );
}

/** The dungeon list; filters appear once the player has favourites or runs to filter by. */
export function SeasonCatalog({ entries, children, locale }: { entries: Entry[]; children: ReactNode[]; locale: Language }) {
  const copy = mythicAtlasCopy[locale];
  const [picked, pick] = useState<Mode>("all");
  const [map, showMap] = useState(false);
  const [stars] = useDungeonStars("midnight-season-2");
  const book = useRunBook(keys);
  const rows = entries.map((entry, index) => ({ entry, card: children[index], run: book[bookKey(entry.slug)] }));
  const lists: Record<Mode, typeof rows> = {
    all: rows,
    favorites: rows.filter(({ entry }) => stars.includes(entry.slug)),
    active: rows.filter(({ run }) => run?.started && !run.finished),
    done: rows.filter(({ run }) => run?.finished),
  };
  const modes = (Object.keys(lists) as Mode[]).filter((mode) => lists[mode].length);
  const mode = modes.includes(picked) ? picked : "all";
  const journals = rows.filter(({ run }) => run?.history?.length);
  return (
    <AtlasSection id="dungeons" title={copy.listTitle} description={copy.timersText} aside={
      <div className={s.toolbar}>
        {modes.length > 1 ? (
          <AtlasSegmented aria-label={copy.show} size="sm" value={mode} onValueChange={(value) => pick(value as Mode)}
            options={modes.map((value) => ({ value, label: value === "all" ? copy.all : `${copy[value]} ${lists[value].length}` }))} />
        ) : null}
        <AtlasButton size="sm" icon={<MapIcon aria-hidden="true" />} aria-haspopup="dialog" onClick={() => showMap(true)}>{copy.entranceMap}</AtlasButton>
      </div>
    }>
      <AtlasFillGrid min={240} max={4}>{lists[mode].map(({ card }) => card)}</AtlasFillGrid>
      {journals.length ? (
        <div className={s.runs}>
          <h3>{copy.runs}</h3>
          {journals.map(({ entry }) => (
            <div key={entry.slug} className={s.run}>
              <strong>{entry.name}</strong>
              <RunJournal id={bookKey(entry.slug)} locale={locale} />
            </div>
          ))}
        </div>
      ) : null}
      <SeasonMap entries={entries} locale={locale} open={map} onClose={() => showMap(false)} />
    </AtlasSection>
  );
}

function SeasonMap({ entries, locale, open, onClose }: { entries: Entry[]; locale: Language; open: boolean; onClose: () => void }) {
  const copy = mythicAtlasCopy[locale];
  const [selected, choose] = useState(2537);
  const continents = new Map(entries.map(({ slug }) => [gates[slug].continent.map, gates[slug].continent]));
  const area = continents.get(selected) ?? [...continents.values()][0];
  const list = entries.filter(({ slug }) => gates[slug].continent.map === area.map);
  return (
    <EntranceDialog title={copy.entranceMap} locale={locale} open={open} onClose={onClose}>
      <AtlasSegmented aria-label={copy.entranceMap} size="sm" value={String(area.map)} onValueChange={(value) => choose(Number(value))}
        options={[...continents.values()].map((continent) => ({ value: String(continent.map), label: continent.name[locale] }))} />
      <div className={s.zone} style={mapGrid(area)}>
        <ZoneTiles key={area.map} base={`/maps/tiles/${locale === "ru" ? "ru/" : ""}${area.map}/2`} ru={locale === "ru"} />
        {list.map(({ slug, name, href }, index) => (
          <a key={slug} className={s.marker} href={href} title={name} aria-label={name}
            style={{ left: `${gates[slug].continent.x * 100}%`, top: `${gates[slug].continent.y * 100}%` }}>{index + 1}</a>
        ))}
      </div>
      <ol className={s.places}>
        {list.map(({ slug, name, href }) => <li key={slug}><a href={href}>{name}</a></li>)}
      </ol>
    </EntranceDialog>
  );
}
