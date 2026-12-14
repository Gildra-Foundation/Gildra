"use client";

import { useState } from "react";
import { AtlasSection } from "@/components/atlas";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import type { Lang } from "@/lib/i18n-paths";
import { ForeverSelect } from "../shared/ForeverFilters";
import { ForeverPanel } from "../shared";
import { InstanceLootTable, type LootItem } from "../InstanceLootTable";
import { instanceArt } from "../instanceArt";
import { raidEncounters } from "../instanceData";
import { chapter } from "../ChapterTitle";
import { useDungeonLocation } from "../../shared/dungeons/useDungeonLocation";
import { notifyForeverNavigation } from "@/lib/forever/navigation";
import { DungeonModel } from "../../shared/dungeons/DungeonModel";
import { raidModels } from "./raidModels";
import { routeCopy } from "./routeCopy";
import { tactics } from "./tactics";
import type { RaidId } from "./raidInfo";
import { stops } from "./interiors";
import { RaidInterior } from "./RaidInterior";
import { raidCopy } from "./raidCopy";
import s from "./raid.module.css";

export function RaidJournal({ slug, lang, items }: { slug: RaidId; lang: Lang; items: LootItem[] }) {
  const c = raidCopy[lang];
  const ru = lang === "ru";
  const roster = raidEncounters[slug];
  const number = (i: number) => stops[slug].findIndex(([id]) => id === i) + 1 || i + 1;
  const order = roster.map((key,i) => ({key,i})).sort((a,b) => number(a.i) - number(b.i));
  const search = useDungeonLocation().split("#")[0];
  const params = new URLSearchParams(search);
  const requested = Number(params.get("boss")) - 1;
  const index = roster[requested] ? requested : slug === "barrow-deeps" ? 2 : 0;
  const boss = roster[index];
  const item = items.find(row => row.id === Number(params.get("raidItem")) && row.boss === boss);
  const { notes, ru: name } = tactics[boss];
  const [filter, setFilter] = useState({ name: "", key: 0 });
  const image = notes ? "/images/wow/forever/raids/" + boss.toLowerCase().replaceAll("’", "").replaceAll(" ", "-") + ".webp" : instanceArt(slug)?.src;
  function select(i: number, hash = "bosses") {
    const url = new URL(location.href);
    url.searchParams.set("boss", String(i + 1));
    url.searchParams.delete("raidItem");
    url.hash = hash;
    if (location.href !== url.href) history.pushState(history.state, "", url);
    notifyForeverNavigation();
  }
  return <>
    <RaidInterior lang={lang} slug={slug} index={index} select={select} />
    <AtlasSection id="bosses" title={chapter("bosses", c.bosses)}>
      <ForeverPanel>
        {roster.length > 1 && <>
        <div className={s.mobileChoice}>
          <ForeverSelect id="raid-encounter" label={c.choose} value={String(index)} onChange={event => select(Number(event.target.value))}
            options={order.map(({key, i}) => ({ value: String(i), label: number(i) + " · " + (ru ? tactics[key].ru : key) }))} />
        </div>
        <div className={s.strip} role="group" aria-label={c.choose}>
          {order.map(({key, i}) => <button type="button" key={key} data-raid-index={i} aria-pressed={i === index} aria-controls="raid-boss" onClick={() => select(i)}>
            <b>{number(i)}</b><span>{ru ? tactics[key].ru : key}</span>
          </button>)}
        </div>
        </>}
        <div id="raid-boss" aria-live="polite">
          <div className={s.boss} key={boss} data-encounter={boss}>
            <div className={s.model}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={notes ? s.portrait : s.scene} src={image} alt="" width={300} height={300} />
            <DungeonModel name={boss} label={ru ? name : boss} lang={lang} portrait={image!}
              classic={{ displays: raidModels[boss], ...(slug !== "onyxias-lair" && { reference: true }) }} />
            <small>{slug === "onyxias-lair" ? "WoW Classic" : !notes ? c.typeOnly : boss === "Gharalis the Abyssal" ? c.spirit : c.similar}</small>
            </div>
            <div>
              {ru && <small lang="en">{boss}</small>}
              <h3>{ru ? name : boss}</h3>
              <a href="#route">← {routeCopy[lang].map}</a>
              {notes ? <dl className={s.roles}>{notes.map((pair, i) => <div key={pair[0]}>
                <dt>{(slug === "onyxias-lair" ? routeCopy[lang].phases : routeCopy[lang].roles)[i]}</dt>
                <dd>{pair[ru ? 1 : 0]}</dd>
              </div>)}</dl> :
                <p>{c.unknown}</p>}
              {items.some(row => row.boss === boss) && <AtlasButton size="sm" onClick={() => {
                if (item) select(index, "loot");
                setFilter(prev => ({ name: boss, key: prev.key + 1 }));
                location.hash = "loot";
                document.querySelector<HTMLElement>("#loot")?.scrollIntoView();
              }}>{c.bossLoot}</AtlasButton>}
            </div>
          </div>
        </div>
      </ForeverPanel>
    </AtlasSection>
    <InstanceLootTable key={item ? "item-" + item.id + "-" + index : filter.key} slug={slug} lang={lang} items={items}
      initialQuery={item?.name[lang]} raidBoss={item?.boss ?? filter.name} />
  </>;
}
