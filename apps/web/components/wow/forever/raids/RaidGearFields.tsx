import type { Lang } from "@/lib/i18n-paths";
import { foreverClasses } from "@/lib/data/wow/foreverRoster";
import { ForeverSelect } from "../shared/ForeverFilters";
import { raidSpecs, type RaidFilter } from "./gearFilter";
import { gearCopy } from "./gearCopy";
import s from "./gear.module.css";

export function RaidGearFields({ lang, value, change }: {
  lang: Lang; value: RaidFilter; change: (filter: RaidFilter) => void;
}) {
  const c = gearCopy[lang];
  return <div className={s.fields}>
    <ForeverSelect label={c.player} id="raid-class" value={value.player}
      options={[{ value: "", label: c.any }, ...foreverClasses.map(row => ({ value: row.slug, label: row.name[lang] }))]}
      onChange={event => change({ player: event.target.value as RaidFilter["player"], spec: "" })} />
    <ForeverSelect label={c.spec} id="raid-spec" value={value.spec} disabled={!value.player}
      options={[{ value: "", label: c.all }, ...raidSpecs(value.player).map(row => ({ value: row.slug, label: row.name[lang] }))]}
      onChange={event => change({ ...value, spec: event.target.value })} />
    {value.spec && <small>{c.hint}</small>}
  </div>;
}
