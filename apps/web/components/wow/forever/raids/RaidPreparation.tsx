"use client";
import { EntranceLink } from "../EntranceLink";
import { instanceName } from "../instanceLocalization";
import { RaidComposition } from "./RaidComposition";
import { RaidAccess } from "./RaidAccess";
import { updateGuide, useGuideQuery } from "../guideQuery";
import { composition, roles } from "./composition";
import { compositionCopy } from "./compositionCopy";
import { accessCopy } from "./accessCopy";
import { foreverRaids } from "../instanceData";
import { playerCount, bossCount } from "../instanceCopy";
import Link from "next/link";
import { lessMotion } from "@gildra/atlas-ui/motionPreference";
import { useSwapMotion } from "@gildra/atlas-ui/swapMotion";
import { useState } from "react";
import { instanceArt } from "../instanceArt";
import { ChevronDown, Columns2, LockKeyhole, Map, Route, ShieldCheck, Skull } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import type { Lang } from "@/lib/i18n-paths";
import { ForeverPanel } from "../shared/ForeverPanel";
import { RaidMap } from "./RaidMap";
import { approach, type RaidId } from "./raidInfo";
import { raidCopy } from "./raidCopy";
import { catalogCopy } from "./catalogCopy";
import { stops } from "./interiors";
import s from "./catalog.module.css";

type Guide = { title: string; id: RaidId; encounters: { name: string; href: string; icon?: string }[] };

export function RaidPreparation({ guides, lang }: { guides: Guide[]; lang: Lang }) {
  const [tool, setTool] = useState<"overview" | "compare" | null>(null);
  const params = useGuideQuery();
  const index = Math.max(0, guides.findIndex(g => g.id === params.get("raid")));
  const preparation = useSwapMotion<HTMLDivElement>(index);
  const select = (i: number) => updateGuide({ raid: guides[i].id });
  const regions = [...new Set(guides.map(g => approach[g.id].map))];
  function visit(i: number) {
    select(i);
    document.getElementById("raid-selection")?.scrollIntoView({ block: "center", behavior: lessMotion() ? "instant" : "smooth" });
  }
  const a = accessCopy[lang];
  const { id, encounters } = guides[index];
  const c = catalogCopy[lang];
  const [where, before] = approach[id][lang];
  const order = stops[id].map(([i]) => i);
  const list = [...order, ...encounters.map((_, i) => i).filter(i => !order.includes(i))];
  return <ForeverPanel className={s.harbor}>
    <div className={s.utilities}>
      {(["overview", "compare"] as const).map(key =>
        <AtlasButton key={key} aria-expanded={tool === key} aria-controls={"raid-" + key}
          icon={key === "overview" ? <Map aria-hidden /> : <Columns2 aria-hidden />}
          iconAfter={<ChevronDown aria-hidden />}
          onClick={() => setTool(tool === key ? null : key)}>
          {key === "overview" ? c.overview : a.compare}
        </AtlasButton>
      )}
    </div>
    <div id="raid-overview" inert={tool !== "overview"} className={s.compare}>
      <div><div className={s.comparisonGrid}>{regions.map(map => {
        const markers = guides.map((guide, i) => ({ ...guide, ...approach[guide.id], i })).filter(g => g.map === map);
        return <figure className={s.region} key={map}>
          <figcaption>{instanceName(markers[0].zone, lang)}</figcaption>
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img loading="lazy" src={"/images/wow/forever/raids/map-" + map + ".webp"} alt="" width={1002} height={668} />
            {markers.map(({ id, title, gate, i }) => <button key={id} type="button" aria-label={title} aria-pressed={i === index}
              style={{ left: gate[0] + "%", top: gate[1] + "%" }} onClick={() => visit(i)}>{i + 1}</button>)}
          </div>
          {markers.map(({ id, title, i }) => <span key={id} className={s.gateLinks}>
            <AtlasButton size="sm" aria-pressed={i === index} onClick={() => visit(i)}>
              {i + 1} · {title}
            </AtlasButton>
            <EntranceLink slug={id} lang={lang} />
          </span>)}
          {markers[0].id !== "onyxias-lair" && <small>{raidCopy[lang].approximate}</small>}
        </figure>;
      })}</div></div>
    </div>
    <div id="raid-compare" inert={tool !== "compare"} className={s.compare}>
      <div><div className={s.comparisonGrid}>{guides.map((guide, i) => {
        const raid = foreverRaids.find(row => row.id === guide.id)!;
        return <section key={guide.id}>
          <h3>{guide.title}</h3>
          <strong>{playerCount(raid.players, lang)} · {bossCount(raid.bosses, lang)}</strong>
          <p>{roles.map(role => compositionCopy[lang][role] + " " + composition[guide.id][role]).join(" · ")}</p>
          <p>{a[guide.id].gate}</p>
          <AtlasButton size="sm" onClick={() => visit(i)}>{a.selected}</AtlasButton>
        </section>;
      })}</div></div>
    </div>
    <div id="raid-selection" role="group" aria-label={c.choose} className={s.destinations}>
      {guides.map((guide, i) => {
        const art = instanceArt(guide.id);
        return <AtlasButton key={guide.id} aria-pressed={i === index} onClick={() => select(i)}
          style={art ? { backgroundImage: `linear-gradient(90deg, var(--atlas-dungeon-entrance-base), var(--atlas-dungeon-model-toolbar) 44%, transparent), url("${art.src}")` } : undefined}>
          {guide.title}
        </AtlasButton>;
      })}
    </div>
    <div ref={preparation} className={s.prepare}>
      <RaidMap key={id} slug={id} lang={lang} />
      <div key={"guide-" + id}>
        <h3><Route aria-hidden />{raidCopy[lang].entrance}</h3>
        <p>{where}</p>
        <h3><ShieldCheck aria-hidden />{raidCopy[lang].prepare}</h3>
        <p>{before}</p>
        <RaidComposition slug={id} lang={lang} />
        <RaidAccess slug={id} lang={lang} />
        <h3><Skull aria-hidden />{raidCopy[lang].bosses}</h3>
        <div className={s.portraits}>
          {list.map(i => {
            const boss = encounters[i];
            return <Link key={boss.href} href={boss.href} prefetch={false} title={boss.name} aria-label={boss.icon ? boss.name : boss.name + " · " + c.access}>
              {boss.icon ?
                // eslint-disable-next-line @next/next/no-img-element
                <img src={boss.icon} alt="" width="52" height="52" loading="lazy" /> : <LockKeyhole aria-hidden />}
              <span>{boss.name}</span>
            </Link>;
          })}
        </div>
      </div>
    </div>
  </ForeverPanel>;
}
