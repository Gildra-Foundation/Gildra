import type { ReactNode } from "react";
import { MapPin, Users } from "lucide-react";
import { AtlasFillGrid } from "@gildra/atlas-ui/AtlasFillGrid";
import { BossIcon } from "@gildra/atlas-ui/icons/game";
import { p, type Lang } from "@/lib/i18n-paths";
import { AtlasInstanceCard, AtlasInstanceLinks } from "@gildra/atlas-ui/AtlasInstanceCard";
import { instanceLook } from "../InstanceCards";
import { instanceName } from "../instanceLocalization";
import { bossCount, instanceCopy, playerCount } from "../instanceCopy";
import { foreverRaids, raidEncounters } from "../instanceData";
import { bossOrder } from "./interiors";
import { raidPath, type RaidId } from "./raidInfo";
import { raidPortrait } from "./raidPortrait";
import { tactics } from "./tactics";

type Raid = typeof foreverRaids[number];
const raidMeta = (raid: Raid, lang: Lang) => <>
  <span><Users aria-hidden="true" />{playerCount(raid.players, lang)}</span>
  <span><BossIcon size={15} />{bossCount(raid.bosses, lang)}</span>
  <span><MapPin aria-hidden="true" />{instanceName(raid.location, lang)}</span>
</>;

/** The raids as picture cards: on the hub and, without the open one, under a raid. */
export function RaidCards({ lang, except }: { lang: Lang; except?: RaidId }) {
  return <AtlasFillGrid as="ul" min={300} max={3} label={instanceCopy[lang].raids}>
    {foreverRaids.filter(raid => raid.id !== except).map(raid => <AtlasInstanceCard key={raid.id} {...instanceLook(raid.id)}
      href={p(lang, raidPath(raid.id))} title={instanceName(raid.name, lang)} meta={raidMeta(raid, lang)} />)}
  </AtlasFillGrid>;
}

/** A raid of the list: the picture beside every boss as a link, in the order they are met. */
export function RaidListCard({ raid, lang, corner, priority }: { raid: Raid; lang: Lang; corner?: ReactNode; priority?: boolean }) {
  const href = p(lang, raidPath(raid.id));
  return <AtlasInstanceCard {...instanceLook(raid.id)} layout="row" href={href} title={instanceName(raid.name, lang)} priority={priority} corner={corner}
    sizes="(max-width: 640px) 112px, (max-width: 1100px) 38vw, 340px" meta={raidMeta(raid, lang)} text={raid.bosses < 3 ? raid.text[lang] : undefined}>
    <AtlasInstanceLinks ordered columns={raid.bosses > 8 ? 3 : 2} label={instanceCopy[lang].bosses} items={bossOrder(raid.id).map(index => {
      const boss = raidEncounters[raid.id][index];
      return { href: `${href}?boss=${index + 1}#bosses`, label: lang === "ru" ? tactics[boss].ru : boss, image: raidPortrait(boss) };
    })} />
  </AtlasInstanceCard>;
}
