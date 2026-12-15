"use client";

import { accessCopy } from "./accessCopy";
import { RaidPreview } from "./RaidPreview";
import { RaidChanges } from "./RaidChanges";
import { Supplies } from "../Supplies";
import { Formation } from "../Formation";
import { fightLayouts } from "../formationCopy";
import { RaidProgress } from "./RaidProgress";
import { RaidTimeline } from "./RaidTimeline";
import { usePartyRole } from "../../shared/dungeons/useDungeonSave";
import { PartyRole } from "../PartyRole";
import { TacticBrief } from "../TacticBrief";
import { updateGuide } from "../guideQuery";
import { bossLootQuery, matchesDropBoss } from "../lootSource";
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
  const encounterLabel = (key: string) => {
    const title = ru ? tactics[key].ru : key;
    return slug === "barrow-deeps" && !tactics[key].notes ? title + " · " + accessCopy[lang].gated : title;
  };
  const order = roster.map((key,i) => ({key,i})).sort((a,b) => number(a.i) - number(b.i));
  const search = useDungeonLocation().split("#")[0];
  const params = new URLSearchParams(search);
  const requested = Number(params.get("boss")) - 1;
  const index = roster[requested] ? requested : slug === "barrow-deeps" ? 2 : 0;
  const boss = roster[index];
  const item = items.find(row => row.id === Number(params.get("raidItem")) && matchesDropBoss(row, boss));
  const { notes, ru: name } = tactics[boss];
  const [role] = usePartyRole();
  const phases = slug === "onyxias-lair";
  const labels = phases ? routeCopy[lang].phases : routeCopy[lang].roles;
  const entries = notes?.map((pair, i) => ({ label: labels[i], advice: pair[ru ? 1 : 0], i }));
  const focus = ["all", "tank", "healer", "dps"].indexOf(role);
  const summary = entries?.filter(row => phases || !focus || [0, focus, 4].includes(row.i));
  const image = notes ? "/images/wow/forever/raids/" + boss.toLowerCase().replaceAll("’", "").replaceAll(" ", "-") + ".webp" : instanceArt(slug)?.src;
  function select(i: number, hash = "bosses") {
    const focusLoot = hash === "loot" || params.has("lootFrom") || Boolean(item);
    const from = focusLoot && items.some(row => row.boss === roster[i]) ? roster[i] : "";
    const filters = focusLoot ? bossLootQuery(from) : { raidItem: "" };
    updateGuide({ boss: String(i + 1), ...filters }, hash);
  }
  return <>
    <RaidInterior lang={lang} slug={slug} index={index} select={select} />
    <AtlasSection id="bosses" title={chapter("bosses", c.bosses)}>
      <ForeverPanel>
        {roster.length > 1 && <>
        <div className={s.mobileChoice}>
          <ForeverSelect id="raid-encounter" label={c.choose} value={String(index)} onChange={event => select(Number(event.target.value))}
            options={order.map(({key, i}) => ({ value: String(i), label: number(i) + " · " + encounterLabel(key) }))} />
        </div>
        <div className={s.strip} role="group" aria-label={c.choose}>
          {order.map(({key, i}) => <button type="button" key={key} data-raid-index={i} aria-pressed={i === index} aria-controls="raid-boss" onClick={() => select(i)}>
            <b>{number(i)}</b><span>{encounterLabel(key)}</span>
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
              <RaidProgress slug={slug} lang={lang} boss={boss} />
              <a href="#route">← {routeCopy[lang].map}</a>
              {entries && summary ? <>
                {!phases && <PartyRole lang={lang} />}
                <TacticBrief lang={lang} title={ru ? name : boss} lines={summary.map(row => row.label + " — " + row.advice)}>
                  <dl className={s.roles}>{entries.map(row => <div key={row.label} className={!phases && focus === row.i && focus ? s.focus : undefined}>
                    <dt>{row.label}</dt>
                    <dd>{row.advice}</dd>
                  </div>)}</dl>
                </TacticBrief>
                {fightLayouts[boss] && <Formation lang={lang} layout={fightLayouts[boss]} note={entries[0].advice} />}
                <RaidTimeline boss={boss} lang={lang} />
                <RaidChanges subject={boss} lang={lang} />
                <Supplies lang={lang} level={60} boss={boss} />
              </> :
                <>
                  {slug === "barrow-deeps" && <p><strong>{accessCopy[lang].gated}</strong> · {ru
                    ? "Проход закрыт до открытия врат брошью Стражей."
                    : "Access is locked until the raid opens the gate with the Brooch of the Wardens."}</p>}
                  <p>{c.unknown}</p>
                  <RaidPreview boss={boss} lang={lang} name={ru ? name : boss} />
                </>}
              {items.some(row => row.boss === boss) && <AtlasButton size="sm" onClick={() => {
                select(index, "loot");
                document.querySelector<HTMLElement>("#loot")?.scrollIntoView();
              }}>{c.bossLoot}</AtlasButton>}
            </div>
          </div>
        </div>
      </ForeverPanel>
    </AtlasSection>
    <InstanceLootTable slug={slug} lang={lang} items={items}
      initialQuery={item?.name[lang]} raidBoss={item ? boss : ""} />
  </>;
}
