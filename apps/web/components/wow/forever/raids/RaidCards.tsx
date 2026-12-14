import { RaidProgress } from "./RaidProgress";
import Link from "next/link";
import { Route, Skull, Gem } from "lucide-react";
import { catalogCopy } from "./catalogCopy";
import { raidCopy } from "./raidCopy";
import s from "./catalog.module.css";
import { p, type Lang } from "@/lib/i18n-paths";
import { InstanceCard, InstanceCardGrid } from "../InstanceCard";
import { instanceName } from "../instanceLocalization";
import { bossCount, playerCount } from "../instanceCopy";
import { foreverRaids } from "../instanceData";
import { raidPath, type RaidId } from "./raidInfo";

export function RaidCards({ lang, except }: { lang: Lang; except?: RaidId }) {
  return <InstanceCardGrid>
    {foreverRaids.filter(r => r.id !== except).map(r =>
      <li key={r.id} id={r.id} className={except ? undefined : s.door}>
        <InstanceCard art={r.id} title={instanceName(r.name, lang)} alias={lang === "ru" ? r.name : undefined}
          location={instanceName(r.location, lang)} href={p(lang, raidPath(r.id))}
          facts={[playerCount(r.players, lang), bossCount(r.bosses, lang)]} />
        {!except && <nav aria-label={instanceName(r.name, lang)} className={s.shortcuts}>
          <Link prefetch={false} href={p(lang, raidPath(r.id)) + "#route"}><Route aria-hidden />{catalogCopy[lang].route}</Link>
          <Link prefetch={false} href={p(lang, raidPath(r.id)) + "#bosses"}><Skull aria-hidden />{raidCopy[lang].bosses}</Link>
          <Link prefetch={false} href={p(lang, raidPath(r.id)) + "#loot"}><Gem aria-hidden />{raidCopy[lang].loot}</Link>
        </nav>}
        {!except && <RaidProgress slug={r.id} lang={lang} />}
      </li>)}
  </InstanceCardGrid>;
}
