"use client";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { useDungeonStars } from "../../shared/dungeons/useDungeonSave";
import { updateGuide, useGuideQuery } from "../guideQuery";
import { accessCopy } from "./accessCopy";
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
  const [stars] = useDungeonStars("forever:raids");
  const params = useGuideQuery();
  const only = !except && params.get("favorites") === "1" && !!stars.length;
  const c = accessCopy[lang];
  return <>
    {!except && !!stars.length && <div className={s.choices}>
      <AtlasButton size="sm" aria-pressed={!only} onClick={() => updateGuide({ favorites: "" })}>{c.all}</AtlasButton>
      <AtlasButton size="sm" aria-pressed={only} onClick={() => updateGuide({ favorites: "1" })}>{c.favorites} · {stars.length}</AtlasButton>
    </div>}
    <InstanceCardGrid>
    {foreverRaids.filter(r => r.id !== except && (!only || stars.includes(r.id))).map(r =>
      <li key={r.id} id={r.id} className={except ? undefined : s.door}>
        <InstanceCard tag={r.id === "barrow-deeps" ? c.restricted : r.id === "onyxias-lair" ? c.amulet : undefined}
          art={r.id} title={instanceName(r.name, lang)} alias={lang === "ru" ? r.name : undefined}
          location={instanceName(r.location, lang)} href={p(lang, raidPath(r.id))}
          facts={[playerCount(r.players, lang), bossCount(r.bosses, lang)]} />
        {!except && <nav aria-label={instanceName(r.name, lang)} className={s.shortcuts}>
          <Link prefetch={false} href={p(lang, raidPath(r.id)) + "#route"}><Route aria-hidden />{catalogCopy[lang].route}</Link>
          <Link prefetch={false} href={p(lang, raidPath(r.id)) + "#bosses"}><Skull aria-hidden />{raidCopy[lang].bosses}</Link>
          <Link prefetch={false} href={p(lang, raidPath(r.id)) + "#loot"}><Gem aria-hidden />{raidCopy[lang].loot}</Link>
        </nav>}
        {!except && <RaidProgress slug={r.id} lang={lang} />}
      </li>)}
    </InstanceCardGrid>
  </>;
}
