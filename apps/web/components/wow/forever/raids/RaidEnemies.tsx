import { guideIcon } from "@/lib/forever/database/recordIcon";
import { AbilityIcon } from "../DungeonIcon";
import { AtlasDisclosure } from "@gildra/atlas-ui/AtlasDisclosure";
import { AtlasTable } from "@gildra/atlas-ui/AtlasTable";
import { MapPin } from "lucide-react";
import type { Lang } from "@/lib/i18n-paths";
import { DungeonModel } from "../../shared/dungeons/DungeonModel";
import { EnemyList, EnemyRow } from "../Encounters";
import { modelAppearance, modelThumbnail } from "../modelAppearance";
import { SpellCategory } from "../SpellCategory";
import records from "./combatLog.json";
import { floors } from "./interiors";
import { packs } from "./packs";
import { RaidChanges } from "./RaidChanges";
import { enemyCopy } from "./enemyCopy";
import type { RaidId } from "./raidInfo";
import { RaidSightings } from "./RaidSightings";
import { routeCopy } from "./routeCopy";
import s from "./raid.module.css";

/** The dangerous packs on the way, then every enemy of the raid with its numbers and spells. */
export function RaidEnemies({ slug, lang }: { slug: RaidId; lang: Lang }) {
  const c = enemyCopy[lang];
  const format = new Intl.NumberFormat(lang);
  const rows = records.filter(row => row.raid === slug).sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang));
  const plan = floors[slug].length === 1 ? floors[slug][0] : undefined;
  return <>
    <EnemyList>{packs[slug].map((pack, i) => {
      const [name, pull, priority] = pack[lang];
      const portrait = modelThumbnail(pack.displays[0]);
      return <EnemyRow key={pack.en[0]} id={`pack-${i + 1}`} name={name} portrait={portrait}
        links={<DungeonModel name={pack.en[0]} label={name} lang={lang} portrait={portrait} appearance={modelAppearance(pack.displays)} />}
        skills={[{ key: "pull", name: routeCopy[lang].pull, text: pull }, { key: "priority", name: routeCopy[lang].priority, text: priority }]} />;
    })}</EnemyList>
    <RaidChanges subject={slug} lang={lang} />
    {rows.length ? <AtlasDisclosure className={s.fold} summary={c.title}>
      <p>{c.note}</p>
      <AtlasTable label={c.title} rows={rows} rowKey={row => String(row.id)} columns={[
        { key: "name", header: c.enemy, rowHeader: true, cell: row => <span id={`npc-${row.id}`} className={s.actor}>{row.name[lang]}
          {plan && row.positions.length ? <RaidSightings plan={plan} lang={lang} name={row.name[lang]} positions={row.positions} label={c.places} icon={<MapPin aria-hidden="true" size={16} />} /> : null}</span> },
        { key: "level", header: c.level, numeric: true, cell: row => row.levels.map(entry => <div key={entry.level}>{entry.level}</div>) },
        { key: "health", header: c.health, numeric: true, cell: row => row.levels.map(entry => <div key={entry.level}>{format.format(entry.health)}</div>) },
        { key: "melee", header: c.melee, numeric: true, cell: row => row.levels.map(entry => <div key={entry.level}>{entry.melee ? `${format.format(entry.melee.low)}–${format.format(entry.melee.high)}` : "—"}</div>) },
        { key: "casts", header: c.casts, cell: row => row.casts.length ? <ul className={s.casts}>{row.casts.map(cast => <li key={cast.id} id={`npc-${row.id}-spell-${cast.id}`}><AbilityIcon src={guideIcon("spell", cast.id)} />{cast.name[lang]} <SpellCategory id={cast.id} lang={lang} /></li>)}</ul> : "—" },
      ]} />
      <p className={s.credit}><a href="https://efficient.games" rel="noreferrer" target="_blank">Efficient Games</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></p>
    </AtlasDisclosure> : null}
  </>;
}
