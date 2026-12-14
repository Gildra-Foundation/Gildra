import { p, type Lang } from "@/lib/i18n-paths";
import { InstanceCard, InstanceCardGrid } from "../InstanceCard";
import { instanceName } from "../instanceLocalization";
import { bossCount, playerCount } from "../instanceCopy";
import { foreverRaids } from "../instanceData";
import { raidPath, type RaidId } from "./raidInfo";

export function RaidCards({ lang, except }: { lang: Lang; except?: RaidId }) {
  return <InstanceCardGrid>
    {foreverRaids.filter(r => r.id !== except).map(r =>
      <li key={r.id} id={r.id}>
        <InstanceCard art={r.id} title={instanceName(r.name, lang)} alias={lang === "ru" ? r.name : undefined}
          location={instanceName(r.location, lang)} href={p(lang, raidPath(r.id))}
          facts={[playerCount(r.players, lang), bossCount(r.bosses, lang)]} />
      </li>)}
  </InstanceCardGrid>;
}
