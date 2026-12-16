"use client";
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
import { LockKeyhole } from "lucide-react";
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
  const params = useGuideQuery();
  const index = Math.max(0, guides.findIndex(g => g.id === params.get("raid")));
  const select = (i: number) => updateGuide({ raid: guides[i].id });
  const regions = [...new Set(guides.map(g => approach[g.id].map))];
  function visit(i: number) {
    select(i);
    document.getElementById("raid-selection")?.scrollIntoView({ block: "center" });
  }
  const a = accessCopy[lang];
  const { id, encounters } = guides[index];
  const c = catalogCopy[lang];
  const [where, before] = approach[id][lang];
  const order = stops[id].map(([i]) => i);
  const list = [...order, ...encounters.map((_, i) => i).filter(i => !order.includes(i))];
  return <ForeverPanel>
    <details className={s.compare}>
      <summary>{c.overview}</summary>
      <div>{regions.map(map => {
        const markers = guides.map((guide, i) => ({ ...guide, ...approach[guide.id], i })).filter(g => g.map === map);
        return <figure className={s.region} key={map}>
          <figcaption>{instanceName(markers[0].zone, lang)}</figcaption>
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img loading="lazy" src={"/images/wow/forever/raids/map-" + map + ".webp"} alt="" width={1002} height={668} />
            {markers.map(({ id, title, gate, i }) => <button key={id} type="button" aria-label={title} aria-pressed={i === index}
              style={{ left: gate[0] + "%", top: gate[1] + "%" }} onClick={() => visit(i)}>{i + 1}</button>)}
          </div>
          {markers.map(({ id, title, i }) => <AtlasButton size="sm" key={id} aria-pressed={i === index} onClick={() => visit(i)}>
            {i + 1} · {title}
          </AtlasButton>)}
          {markers[0].id !== "onyxias-lair" && <small>{raidCopy[lang].approximate}</small>}
        </figure>;
      })}</div>
    </details>
    <details className={s.compare}>
      <summary>{a.compare}</summary>
      <div>{guides.map((guide, i) => {
        const raid = foreverRaids.find(row => row.id === guide.id)!;
        return <section key={guide.id}>
          <h3>{guide.title}</h3>
          <strong>{playerCount(raid.players, lang)} · {bossCount(raid.bosses, lang)}</strong>
          <p>{roles.map(role => compositionCopy[lang][role] + " " + composition[guide.id][role]).join(" · ")}</p>
          <p>{a[guide.id].gate}</p>
          <AtlasButton size="sm" onClick={() => visit(i)}>{a.selected}</AtlasButton>
        </section>;
      })}</div>
    </details>
    <div id="raid-selection" role="group" aria-label={c.choose} className={s.choices}>
      {guides.map((guide, i) => <AtlasButton key={guide.id} aria-pressed={i === index} onClick={() => select(i)}>{guide.title}</AtlasButton>)}
    </div>
    <div key={id} className={s.prepare}>
      <RaidMap slug={id} lang={lang} />
      <div>
        <h3>{raidCopy[lang].entrance}</h3>
        <p>{where}</p>
        <h3>{raidCopy[lang].prepare}</h3>
        <p>{before}</p>
        <RaidComposition slug={id} lang={lang} />
        <RaidAccess slug={id} lang={lang} />
        <h3>{raidCopy[lang].bosses}</h3>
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
