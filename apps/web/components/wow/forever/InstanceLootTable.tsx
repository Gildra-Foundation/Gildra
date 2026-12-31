"use client";
import { useState } from "react";
import { finderCopy } from "./finderCopy";
import { GuideValue } from "./shared/GuideValue";
import { lootFrequency, dropTables, dropTablesSource } from "./lootFrequency";
import { currentLootSource, groupedSources, matchesDropBoss, lootSource as source } from "./lootSource";
import { RaidGearFields } from "./raids/RaidGearFields";
import { selectedGear, matchesGear } from "./raids/gearFilter";
import { dungeonText } from "../shared/dungeons/dungeonCopy";
import { AtlasTooltip } from "@gildra/atlas-ui/AtlasTooltip";
import { AtlasButton, AtlasLinkButton } from "@gildra/atlas-ui/AtlasButton";
import { RecordTooltip } from "./library/RecordTooltip";
import type { ForeverRecord } from "@/lib/forever/database/contract";
import { updateLoot, useLootQuery } from "./guideQuery";
import { AtlasSection } from "@gildra/atlas-ui/AtlasSection";
import { AtlasTable } from "@gildra/atlas-ui/AtlasTable";
import { itemQualityColors } from "@/lib/atlas/dataPalette";
import { AuctionIcon } from "@gildra/atlas-ui/icons/sections";
import { p, type Lang } from "@/lib/i18n-paths";
import { ForeverFilters, ForeverLevel, ForeverSearch, ForeverSelect } from "./shared/ForeverFilters";
import { ForeverEmpty } from "./shared/ForeverStates";
import { instanceDetailCopy } from "./instanceDetailCopy";
import { instanceName } from "./instanceLocalization";
import { matchesLoot, validDungeonLevel } from "./foreverFilters";
import styles from "./instanceDetails.module.css";
export type LootItem = { id: number; name: Record<Lang, string>; icon: string; level: number; itemLevel: number; slot: number; boss: string; url: string; quality?: number; chase?: boolean; external?: boolean;
  disputed?: { alternate: string } & Record<Lang, string>; dropper?: Record<Lang,string>; record?: ForeverRecord; specs?: number[]; bis?: Partial<Record<string, string>>; rate?: { groupBuild?: number; smallSample?: boolean; lootWindows?: number; source?: string; member?: Record<Lang, string>; percent: number; href: string; rare?: boolean; seen?: number; trials?: number } };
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
/** A long list opens with its first rows; the rest is one press away. */
const FIRST_ROWS = 12;
export function InstanceLootTable({ slug, items, lang, raidBoss, coverage, initialQuery = "" }: { coverage?: string; initialQuery?: string; raidBoss?: string; slug: string; items: LootItem[]; lang: Lang }) {
  const params = useLootQuery();
  const query = params.get("lootSearch") ?? initialQuery;
  const text = dungeonText(lang === "ru");
  const raid = raidBoss !== undefined;
  const rawLevel = raid ? "" : params.get("lootLevel") ?? "";
  const [invalidLevel, setInvalidLevel] = useState<string | null>(null);
  const levelError = invalidLevel !== null || !validDungeonLevel(rawLevel);
  const level = validDungeonLevel(rawLevel) ? rawLevel : "";
  const all = params.get("showDrops") === "all";
  const gear = selectedGear(params);
  if (!items?.length) return null;
  const t = instanceDetailCopy[lang];
  const groups = groupedSources(items);
  const sourceName = (row: LootItem) => row.dropper?.[lang] ?? instanceName(row.boss, lang);
  const enemies = new Map(items.filter(row => source(row)).map(row => [source(row), sourceName(row)]));
  for (const [key, name] of groups) enemies.set(key, text.wholeEncounter + " · " + instanceName(name, lang));
  const selected = currentLootSource(slug, params.get("lootFrom") ?? raidBoss ?? "");
  const boss = enemies.has(selected) ? selected
    : selected === "Gelihast" && enemies.has("Geilhast") ? "Geilhast" : "";
  const slotId = Number(params.get("lootSlot"));
  const slot = slotId && items.some(row => row.slot === slotId) ? t.slots[slotId] || t.other : "";
  const filtered = Boolean(gear.player || query || slot || boss || level || levelError);
  const compare = new URLSearchParams({ dungeon: slug });
  if (gear.player) compare.set("player", gear.player);
  if (gear.spec) compare.set("spec", gear.spec);
  const reset = () => {
    setInvalidLevel(null);
    updateLoot({ raidItem: "", player: "", spec: "", lootSpec: "", lootLevel: "",
      lootFrom: "", lootSearch: "", lootSlot: "", showDrops: "" });
  };
  const rows = items.filter(row =>
    matchesGear(row.id, gear) && matchesLoot(query, row) && (!slot || (t.slots[row.slot] || t.other) === slot) && (!boss || matchesDropBoss(row, boss) || groups.get(boss) === row.boss) && (!level || row.level <= Number(level)));
  const shown = all ? rows : rows.slice(0, FIRST_ROWS);
  const slots = [...new Set(items.map(row => t.slots[row.slot] || t.other))].sort((a, b) => a.localeCompare(b, lang));
  return <AtlasSection id="loot" title={t.loot} description={coverage}>
    <ForeverFilters lang={lang} live inline onReset={filtered ? reset : undefined}
      search={<ForeverSearch id="loot-search" label={t.search} placeholder={t.searchHint} value={query} onChange={e => updateLoot({ lootSearch: e.target.value, raidItem: "", lootFrom: boss })} />}>
      <ForeverSelect id="loot-slot" label={t.slot} value={slot} onChange={e => updateLoot({ lootSlot: e.target.value ? String(items.find(row => (t.slots[row.slot] || t.other) === e.target.value)?.slot) : "" })} options={[{ value: "", label: t.allSlots }, ...slots.map(value => ({ value, label: value }))]} />
      {!raid && <ForeverLevel id="loot-level" label={t.yourLevel} value={invalidLevel ?? rawLevel}
        error={levelError ? finderCopy[lang].levelError + " " + finderCopy[lang].appliedLevel(level) : undefined} onChange={event => {
          const { value, validity } = event.currentTarget;
          if (validity.badInput || !validDungeonLevel(value)) return setInvalidLevel(value);
          setInvalidLevel(null);
          updateLoot({ lootLevel: value });
        }} />}
      <ForeverSelect id="loot-boss" fullRow width={320} label={t.enemy} value={boss} onChange={e => updateLoot({ lootFrom: e.target.value, lootSearch: query, raidItem: "" })} options={[{ value: "", label: t.allEnemies }, ...Array.from(enemies, ([value, label]) => ({ value, label }))]} />
    </ForeverFilters>
    <div className={styles.tools}>
      <RaidGearFields lang={lang} value={gear} change={value => updateLoot({ ...value, showDrops: "", lootSpec: "" })} />
      <AtlasLinkButton prefetch={false} icon={<AuctionIcon />} href={p(lang, `/wow/forever/auction?${compare}`)}>{text.compareInSimulator}</AtlasLinkButton>
    </div>
    {rows.length ? <>
      <AtlasTable className={styles.loot} label={t.loot} rows={shown} rowKey={row => `${row.id}-${row.boss}`} columns={[
        { key: "item", header: t.item, rowHeader: true, cell: row => <AtlasTooltip content={row.record ? <RecordTooltip record={row.record} lang={lang} /> :
          <span>{row.name[lang]} · {text.itemLevel} {row.itemLevel}</span>}>
          <a className={styles.item} href={row.url || undefined} tabIndex={row.url ? undefined : 0} {...(row.external ? { target: "_blank", rel: "noreferrer" } : {})}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a 36 px game icon served as is */}
            <img src={row.icon} alt="" width={36} height={36} loading="lazy" />
            <span className={styles.itemName} style={row.quality !== undefined && row.quality in itemQualityColors ? { color: itemQualityColors[row.quality as keyof typeof itemQualityColors].text } : undefined}>{row.name[lang]}
              {row.chase && <small data-chase-item={row.id}>{text.chaseItem}</small>}
              {Object.entries(row.bis ?? {}).filter(([i]) => !gear.player || specs[Number(i)][0].toLowerCase().startsWith(gear.player)).map(([i, label]) =>
                <small key={i}>{label} · {specs[Number(i)][lang === "ru" ? 1 : 0]}</small>)}</span>
          </a></AtlasTooltip> },
        { key: "rate", header: text.dropRate, numeric: true, cell: row => row.rate ? <span className={styles.rate}>
          <GuideValue>{lootFrequency(row.rate, lang)}</GuideValue>
          {row.rate.member && <small>{row.rate.member[lang]}</small>}
          {row.rate.rare && <small>{text.rareKill}</small>}
        </span> : "—" },
        { key: "slot", header: t.slot, cell: row => t.slots[row.slot] || "—" },
        { key: "level", header: raid ? text.itemLevel : t.required, numeric: true, cell: row => raid ? row.itemLevel : row.level || "—" },
        { key: "boss", header: t.enemy, cell: row => row.disputed ? `${sourceName(row)} / ${instanceName(row.disputed.alternate, lang)}` : sourceName(row) || "—" },
      ]} />
      {rows.length > FIRST_ROWS && <div className={styles.more}><AtlasButton aria-expanded={all} onClick={() => updateLoot({ showDrops: all ? "" : "all" })}>{all ? t.showLess : `${t.showAll} · ${rows.length}`}</AtlasButton></div>}
      {items.some(row => row.rate?.source === dropTables) && <p className={styles.credit}>
        <a href={dropTablesSource} target="_blank" rel="noreferrer">Forever Drop Tables</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>
      </p>}
    </> : <ForeverEmpty lang={lang} title={t.noResults} />}
  </AtlasSection>;
}
