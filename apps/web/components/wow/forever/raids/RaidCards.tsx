import type { ReactNode } from "react";
import { MapPin, Users } from "lucide-react";
import { BossIcon } from "@gildra/atlas-ui/icons/game";
import { p, type Lang } from "@/lib/i18n-paths";
import { AtlasInstanceCard, AtlasInstanceLinks } from "@gildra/atlas-ui/AtlasInstanceCard";
import { instanceLook } from "../InstanceCards";
import { instanceName } from "../instanceLocalization";
import { bossCount, instanceCopy, playerCount } from "../instanceCopy";
import { raidEncounters, type foreverRaids } from "../instanceData";
import { bossOrder } from "./interiors";
import { raidPath } from "./raidInfo";
import { raidPortrait } from "./raidPortrait";
import { tactics } from "./tactics";

type Raid = typeof foreverRaids[number];
const raidMeta = (raid: Raid, lang: Lang) => <>
  <span><Users aria-hidden="true" />{playerCount(raid.players, lang)}</span>
  <span><BossIcon size={15} />{bossCount(raid.bosses, lang)}</span>
  <span><MapPin aria-hidden="true" />{instanceName(raid.location, lang)}</span>
</>;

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
