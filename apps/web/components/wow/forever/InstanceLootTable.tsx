"use client";
import { GuideValue } from "./shared/GuideValue";
import { countsOnly, lootFrequency, dropTables, dropTablesSource } from "./lootFrequency";
import { currentLootSource, groupedSources, matchesDropBoss, lootSource as source } from "./lootSource";
import { RaidGearFields } from "./raids/RaidGearFields";
import { accessCopy } from "./raids/accessCopy";
import { dropSightings } from "./dropSightings";
import { foreverHotfixes } from "./raids/raidChangesCopy";
import { selectedGear, matchesGear } from "./raids/gearFilter";
import { DropSource } from "./DropSource";
import { dungeonText } from "../shared/dungeons/dungeonCopy";
import { chapter } from "./ChapterTitle";
import { AtlasTooltip } from "@gildra/atlas-ui/AtlasTooltip";
import { AtlasLinkButton } from "@gildra/atlas-ui/AtlasButton";
import { RecordTooltip } from "./library/RecordTooltip";
import type { ForeverRecord } from "@/lib/forever/database/contract";
import { updateGuide, useGuideQuery } from "./guideQuery";
import { AtlasSection } from "@gildra/atlas-ui/AtlasSection";
import { AtlasTable } from "@gildra/atlas-ui/AtlasTable";
import { itemQualityColors } from "@/lib/atlas/dataPalette";
import type { Lang } from "@/lib/i18n-paths";
import { ForeverFilters, ForeverLevel, ForeverSearch, ForeverSelect } from "./shared/ForeverFilters";
import { ForeverPanel, foreverIconFrame, foreverPanelStyles } from "./shared/ForeverPanel";
import { ForeverEmpty } from "./shared/ForeverStates";
import { instanceDetailCopy } from "./instanceDetailCopy";
import { instanceName } from "./instanceLocalization";
import { matchesLoot } from "./foreverFilters";
import styles from "./instanceDetails.module.css";
export type LootItem = { id: number; name: Record<Lang, string>; icon: string; level: number; itemLevel: number; slot: number; boss: string; url: string; quality?: number; chase?: boolean; external?: boolean;
  disputed?: { alternate: string } & Record<Lang, string>; dropper?: Record<Lang,string>; record?: ForeverRecord; specs?: number[]; bis?: Partial<Record<string, string>>; rate?: { groupBuild?: number; smallSample?: boolean; lootWindows?: number; source?: string; member?: Record<Lang, string>; percent: number; href: string; rare?: boolean; seen?: number; trials?: number } };
/** A long list opens with its first rows; the rest is one press away. */
// Indices correspond to the Forever simulator's equipment-rules.json specializations.
const specs = [
  ["Druid · Balance", "Друид · Баланс"], ["Priest · Shadow", "Жрец · Тьма"], ["Warrior · Damage", "Воин · Урон"],
  ["Shaman · Elemental", "Шаман · Стихии"], ["Shaman · Enhancement", "Шаман · Совершенствование"],
  ["Druid · Bear", "Друид · Медведь"], ["Druid · Cat", "Друид · Кошка"], ["Priest · Healing", "Жрец · Исцеление"],
  ["Paladin · Holy", "Паладин · Свет"], ["Hunter", "Охотник"], ["Mage", "Маг"], ["Paladin · Protection", "Паладин · Защита"],
  ["Warrior · Protection", "Воин · Защита"], ["Druid · Restoration", "Друид · Исцеление"],
  ["Shaman · Restoration", "Шаман · Исцеление"], ["Paladin · Retribution", "Паладин · Воздаяние"],
  ["Rogue", "Разбойник"], ["Warlock", "Чернокнижник"],
];
const FIRST_ROWS = 12;
const iconFrame = foreverIconFrame(40);
export function InstanceLootTable({ slug, items, lang, raidBoss, initialQuery = "" }: { initialQuery?: string; raidBoss?: string; slug: string; items: LootItem[]; lang: Lang }) {
  const params = useGuideQuery();
  const query = params.get("lootSearch") ?? initialQuery;
  const raid = raidBoss !== undefined;
  const level = raid ? "" : params.get("lootLevel") ?? "";
  const all = params.get("showDrops") === "all";
  const gear = selectedGear(params);
  const ru = lang === "ru";
  const unavailable = (field: string) => <span className={styles.unavailable}>
    <span>{field} · </span>{dungeonText(ru).noVerifiedData}
  </span>;
  const noRate = ru ? "Частота выпадения не подтверждена" : "Drop rate unconfirmed";
  function unmeasuredDrop(row: LootItem) {
    const seen = dropSightings(slug, row.boss, row.id);
    if (!seen) return <span className={styles.unavailable}>{noRate}</span>;
    return <DropSource href="https://foreverdb.net/" className={styles.rate}>
      {dungeonText(ru).dropsSeen} <GuideValue>{seen}</GuideValue>
      <small className={styles.alias}>{noRate}</small>
      <small className={styles.alias}>{dungeonText(ru).unknownTrials} · ForeverDB.net</small>
    </DropSource>;
  }
  if (!items?.length) return null;
  const t = instanceDetailCopy[lang];
  const groups = groupedSources(items);
  const sourceName = (row: LootItem) => row.dropper?.[lang] ?? instanceName(row.boss, lang);
  const enemies = new Map(items.filter(row => source(row)).map(row => [source(row), sourceName(row)]));
  for (const [key, name] of groups) enemies.set(key, dungeonText(ru).wholeEncounter + " · " + instanceName(name, lang));
  const selected = currentLootSource(slug, params.get("lootFrom") ?? raidBoss ?? "");
  const boss = enemies.has(selected) ? selected
    : selected === "Gelihast" && enemies.has("Geilhast") ? "Geilhast" : "";
  const slotId = Number(params.get("lootSlot"));
  const slot = slotId && items.some(row => row.slot === slotId) ? t.slots[slotId] || t.other : "";
  const filtered = Boolean(gear.player || query || slot || boss || level);
  const reset = () => updateGuide({ raidItem: "", player: "", spec: "", lootSpec: "", lootLevel: "",
    lootFrom: "", lootSearch: "", lootSlot: "", showDrops: "" });
  const rows = items.filter(row =>
    matchesGear(row.id, gear) && matchesLoot(query, row) && (!slot || (t.slots[row.slot] || t.other) === slot) && (!boss || matchesDropBoss(row, boss) || groups.get(boss) === row.boss) && (!level || row.level <= Number(level)));
  const shown = all ? rows : rows.slice(0, FIRST_ROWS);
  const slots = [...new Set(items.map(row => t.slots[row.slot] || t.other))].sort((a, b) => a.localeCompare(b, lang));
  return <AtlasSection id="loot" title={chapter("loot", t.loot)}><ForeverPanel>
    {slug === "barrow-deeps" && <p>{accessCopy[lang].sealedLoot}</p>}
    {raid && <p className={styles.alias}>
      <a href={foreverHotfixes} target="_blank" rel="noreferrer">
        {dungeonText(ru).raidChanges} ↗
      </a>
    </p>}
    <ForeverFilters lang={lang} live inline onReset={filtered ? reset : undefined}
      search={<ForeverSearch id="loot-search" label={t.search} placeholder={t.searchHint} value={query} onChange={e => updateGuide({ lootSearch: e.target.value, raidItem: "", lootFrom: boss })} />}>
      <ForeverSelect id="loot-slot" label={t.slot} value={slot} onChange={e => updateGuide({ lootSlot: e.target.value ? String(items.find(row => (t.slots[row.slot] || t.other) === e.target.value)?.slot) : "" })} options={[{ value: "", label: t.allSlots }, ...slots.map(value => ({ value, label: value }))]} />
      <ForeverSelect id="loot-boss" label={t.enemy} value={boss} onChange={e => updateGuide({ lootFrom: e.target.value, raidItem: "" })} options={[{ value: "", label: t.allEnemies }, ...Array.from(enemies, ([value, label]) => ({ value, label }))]} />
      {!raid && <ForeverLevel id="loot-level" label={t.yourLevel} value={level} onChange={e => updateGuide({ lootLevel: e.target.value })} />}
    </ForeverFilters>
    <div className={styles.tools}>
      <RaidGearFields lang={lang} value={gear} change={value => updateGuide({ ...value, showDrops: "", lootSpec: "" })} />
      <AtlasLinkButton size="sm" prefetch={false} href={`${ru ? "/ru" : ""}/wow/forever/auction?dungeon=${slug}`}>{dungeonText(ru).compareInSimulator}</AtlasLinkButton>
    </div>
    {rows.length ? <>
      <AtlasTable className={styles.loot} label={t.loot} rows={shown} rowKey={row => `${row.id}-${row.boss}`} columns={[
        { key: "item", header: t.item, rowHeader: true, cell: row => <div className={styles.choice}>
          <AtlasTooltip content={row.record ? <RecordTooltip record={row.record} lang={lang} /> :
            <span>{row.name[lang]} · {dungeonText(ru).itemLevel} {row.itemLevel}</span>}>
          <a className={styles.item} href={row.url || undefined} tabIndex={row.url ? undefined : 0} {...(row.external ? { target: "_blank", rel: "noreferrer" } : {})}>
          <span className={foreverPanelStyles.iconFrame} style={iconFrame}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={row.icon} alt="" width={40} height={40} loading="lazy" />
          </span>
          <span className={styles.itemName} style={row.quality !== undefined && row.quality in itemQualityColors ? { color: itemQualityColors[row.quality as keyof typeof itemQualityColors].text } : undefined}>{row.name[lang]}
            {row.chase && <small className={styles.alias} data-chase-item={row.id}>{dungeonText(ru).chaseItem} · Icy Veins</small>}
            {Object.entries(row.bis ?? {}).filter(([i]) => !gear.player || specs[Number(i)][0].toLowerCase().startsWith(gear.player)).map(([i, label]) =>
            <small key={i} className={styles.alias}>{label} · {specs[Number(i)][ru ? 1 : 0]} · WoWSims</small>)}</span>
        </a></AtlasTooltip></div> },
        { key: "rate", header: dungeonText(ru).dropRate, cell: row => row.rate ?
          <DropSource href={row.rate.href} className={styles.rate}><GuideValue>{lootFrequency(row.rate, lang)}</GuideValue>
            {countsOnly(row.rate) && <small className={styles.alias}>{noRate}</small>}
            {row.rate.member && <small className={styles.alias}>{row.rate.member[lang]}</small>}
            {row.rate.lootWindows && <small className={styles.alias}>
              AHledger · {dungeonText(ru).lootWindows} {row.rate.lootWindows.toLocaleString(lang)}
            </small>}
            {row.rate.trials && !countsOnly(row.rate) && <small className={styles.alias}>
              {row.rate.seen !== undefined
                ? <GuideValue>{row.rate.seen} / {row.rate.trials.toLocaleString(lang)}</GuideValue>
                : <>{dungeonText(ru).killSample} {row.rate.trials.toLocaleString(lang)}</>}
            </small>}
            {row.rate.source && <small className={styles.alias}>{row.rate.source} · {dungeonText(ru).smallSample}</small>}
            {row.rate.rare && <small className={styles.alias}>{dungeonText(ru).rareKill}</small>}
          </DropSource> : unmeasuredDrop(row) },
        { key: "slot", header: t.slot, cell: row => t.slots[row.slot] || unavailable(t.slot) },
        { key: "level", header: raid ? dungeonText(ru).itemLevel : t.required, numeric: true, cell: row => raid ? <><span className={styles.levelLabel}>{dungeonText(ru).itemLevel} </span>{row.itemLevel}</> : row.level ? <><span className={styles.levelLabel}>{t.levelShort} </span>{row.level}</> : unavailable(t.required) },
        { key: "boss", header: t.enemy, cell: row => row.disputed?.[lang] ?? (sourceName(row) || unavailable(t.enemy)) },
      ]} />
      {shown.some(row => row.rate?.source === dropTables) && <p className={styles.alias}>
        {dungeonText(ru).openedLootWindows}{" "}
        <a href={dropTablesSource} target="_blank" rel="noreferrer">Forever Drop Tables contributors</a>
        {" · "}<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>
      </p>}
      {rows.length > FIRST_ROWS && <div className={styles.more}><button type="button" className={foreverPanelStyles.link} aria-expanded={all} onClick={() => updateGuide({ showDrops: all ? "" : "all" })}>{all ? t.showLess : `${t.showAll} · ${rows.length}`}</button></div>}
    </> : <ForeverEmpty lang={lang} title={t.noResults} />}
  </ForeverPanel></AtlasSection>;
}
