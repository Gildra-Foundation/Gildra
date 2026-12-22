import { Bird } from "lucide-react";
import { AtlasSplit } from "@gildra/atlas-ui/AtlasSplit";
import { EntranceIcon } from "@gildra/atlas-ui/icons/game";
import type { Lang } from "@/lib/i18n-paths";
import { MapViewport } from "../../shared/dungeons/foreverMap/MapViewport";
import map from "../../shared/dungeons/foreverMap/map.module.css";
import { EntranceLink } from "../EntranceLink";
import guide from "../dungeonGuide.module.css";
import { instanceName } from "../instanceLocalization";
import { loreCopy } from "./loreCopy";
import { RaidAccess } from "./RaidAccess";
import { RaidComposition } from "./RaidComposition";
import { raidCopy } from "./raidCopy";
import { approach, type RaidId } from "./raidInfo";
import s from "./raid.module.css";

/** The way to the raid on the zone map, the party and what to bring. */
export function RaidApproach({ slug, lang }: { slug: RaidId; lang: Lang }) {
  const c = raidCopy[lang];
  const row = approach[slug];
  const points = [
    { at: row.gate, label: c.gate, Icon: EntranceIcon },
    { at: row.flight, label: c.flight, Icon: Bird },
  ];
  return <AtlasSplit className={guide.prepare} weights={[1, 1]}>
    <div>
      <MapViewport src={`/images/wow/forever/raids/map-${row.map}.webp`} width={1002} height={668} label={instanceName(row.zone, lang)} lang={lang} showOriginal={false}>
        {points.map(({ at, label, Icon }) => <span key={label} className={`${map.pin} ${s.place}`} role="img" aria-label={label} title={label} style={{ left: `${at[0]}%`, top: `${at[1]}%` }}><Icon size={18} /></span>)}
      </MapViewport>
      <ul className={s.points}>{points.map(({ at, label, Icon }) => <li key={label}><Icon size={16} aria-hidden="true" />{label} {at.join(", ")}</li>)}<li><EntranceLink slug={slug} lang={lang} /></li></ul>
    </div>
    <div>
      <h3>{instanceName(row.zone, lang)}</h3>
      <p>{row[lang][0]}</p>
      <h3>{c.prepare}</h3>
      <p>{row[lang][1]}</p>
      <RaidAccess slug={slug} lang={lang} />
      <RaidComposition slug={slug} lang={lang} />
      <h3>{loreCopy[lang][slug].title}</h3>
      <p>{loreCopy[lang][slug].story}</p>
    </div>
  </AtlasSplit>;
}
