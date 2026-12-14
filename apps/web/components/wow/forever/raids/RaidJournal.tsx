"use client";

import { useState } from "react";
import { AtlasSection } from "@/components/atlas";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import type { Lang } from "@/lib/i18n-paths";
import { ForeverPanel } from "../shared";
import { InstanceLootTable, type LootItem } from "../InstanceLootTable";
import { instanceArt } from "../instanceArt";
import { raidEncounters } from "../instanceData";
import { chapter } from "../ChapterTitle";
import { useDungeonLocation } from "../map/navigation";
import { notifyForeverNavigation } from "@/lib/forever/navigation";
import { tactics } from "./tactics";
import type { RaidId } from "./raidInfo";
import s from "./raid.module.css";

export function RaidJournal({ slug, lang, items }: { slug: RaidId; lang: Lang; items: LootItem[] }) {
  const ru = lang === "ru";
  const roster = raidEncounters[slug];
  const search = useDungeonLocation().split("#")[0];
  const requested = Number(new URLSearchParams(search).get("boss")) - 1;
  const index = roster[requested] ? requested : 0;
  const boss = roster[index];
  const { notes, client, ru: name } = tactics[boss];
  const [filter, setFilter] = useState({ name: "", key: 0 });
  const image = notes ? "/images/wow/forever/raids/" + boss.toLowerCase().replaceAll("’", "").replaceAll(" ", "-") + ".webp" : instanceArt(slug)?.src;
  function select(i: number) {
    const url = new URL(location.href);
    url.searchParams.set("boss", String(i + 1));
    url.hash = "bosses";
    if (location.href !== url.href) history.pushState(history.state, "", url);
    notifyForeverNavigation();
  }
  return <>
    <AtlasSection id="bosses" title={chapter("bosses", ru ? "Боссы" : "Bosses")}>
      <ForeverPanel>
        {roster.length > 1 && <div className={s.strip} role="group" aria-label={ru ? "Выбрать босса" : "Choose boss"}>
          {roster.map((key, i) => <button type="button" key={key} aria-pressed={i === index} aria-controls="raid-boss" onClick={() => select(i)}>
            <b>{i + 1}</b><span>{ru ? tactics[key].ru : key}</span>
          </button>)}
        </div>}
        <div id="raid-boss" aria-live="polite">
          <div className={s.boss} key={boss}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={notes ? s.portrait : s.scene} src={image} alt="" width={300} height={300} />
            <div>
              {ru && <small lang="en">{boss}</small>}
              <h3>{ru ? name : boss}</h3>
              {client && <small>{ru ? "По данным клиента · Тактика в бою не подтверждена" : "Client data · Unconfirmed in combat"}</small>}
              {notes ? <ul>{notes.map(pair => <li key={pair[0]}>{pair[ru ? 1 : 0]}</li>)}</ul> :
                <p>{ru ? "Подтверждённых данных о тактике и добыче пока нет." : "No verified strategy or loot data yet."}</p>}
              {items.some(row => row.boss === boss) && <AtlasButton size="sm" onClick={() => {
                setFilter(prev => ({ name: boss, key: prev.key + 1 }));
                location.hash = "loot";
                document.querySelector<HTMLElement>("#loot")?.scrollIntoView();
              }}>{ru ? "Добыча босса" : "Boss loot"}</AtlasButton>}
            </div>
          </div>
        </div>
      </ForeverPanel>
    </AtlasSection>
    <InstanceLootTable key={filter.key} slug={slug} lang={lang} items={items} raidBoss={filter.name} />
  </>;
}
