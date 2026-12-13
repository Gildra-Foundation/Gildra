"use client";
import { chapter } from "./ChapterTitle";
import { AtlasTooltip } from "@gildra/atlas-ui/AtlasTooltip";
import { AtlasButton, AtlasLinkButton } from "@gildra/atlas-ui/AtlasButton";
import { Check, Star } from "lucide-react";
import { RecordTooltip } from "./library/RecordTooltip";
import type { ForeverRecord } from "@/lib/forever/database/contract";
import { useCollected, useFavorites } from "./useDungeonSave";
import { useState } from "react";
import { AtlasSection } from "@gildra/atlas-ui/AtlasSection";
import { AtlasTable } from "@gildra/atlas-ui/AtlasTable";
import { itemQualityColors } from "@/lib/atlas/dataPalette";
import type { Lang } from "@/lib/i18n-paths";
import { ForeverFilters, ForeverLevel, ForeverSearch, ForeverSelect } from "./shared/ForeverFilters";
import { ForeverPanel, foreverIconFrame, foreverPanelStyles } from "./shared/ForeverPanel";
import { ForeverEmpty } from "./shared/ForeverStates";
import { instanceDetailCopy } from "./instanceDetailCopy";
import { instanceName } from "./instanceLocalization";
import { matchesSearch } from "./foreverFilters";
import styles from "./instanceDetails.module.css";
export type LootItem = { id: number; name: Record<Lang, string>; icon: string; level: number; itemLevel: number; slot: number; boss: string; url: string; quality?: number; external?: boolean;
  dropper?: Record<Lang,string>; record?: ForeverRecord; specs?: number[]; bis?: Partial<Record<string, string>>; rate?: { percent: number; href: string } };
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
export function InstanceLootTable({ slug, items, lang }: { slug: string; items: LootItem[]; lang: Lang }) {
  const [query, setQuery] = useState("");
  const [slot, setSlot] = useState("");
  const [boss, setBoss] = useState("");
  const [level, setLevel] = useState("");
  const [all, setAll] = useState(false);
  const [favorites, save] = useFavorites();
  const [obtained, collect] = useCollected(slug);
  const [missing, showMissing] = useState(false);
  const unique = new Set(items.map(item => item.id));
  const [onlyStars, stars] = useState(false);
  const [spec, setSpec] = useState("");
  const ru = lang === "ru";
  const unavailable = (field: string) => <span className={styles.unavailable}>
    <span>{field} · </span>{ru ? "Нет подтверждённых данных" : "No verified data"}
  </span>;
  if (!items?.length) return null;
  const t = instanceDetailCopy[lang];
  const filtered = Boolean(missing || onlyStars || spec || query || slot || boss || level);
  const reset = () => { showMissing(false); stars(false); setSpec(""); setQuery(""); setSlot(""); setBoss(""); setLevel(""); };
  const source = (row: LootItem) => row.dropper?.en ?? row.boss;
  const sourceName = (row: LootItem) => row.dropper?.[lang] ?? instanceName(row.boss, lang);
  const rows = items.filter(row => (!missing || !obtained.includes(row.id)) && (!onlyStars || favorites.includes(row.id)) &&
    (!spec || row.specs?.includes(Number(spec))) && matchesSearch(query, [row.name.en, row.name.ru]) && (!slot || (t.slots[row.slot] || t.other) === slot) && (!boss || source(row) === boss) && (!level || row.level <= Number(level)));
  const shown = all ? rows : rows.slice(0, FIRST_ROWS);
  const slots = [...new Set(items.map(row => t.slots[row.slot] || t.other))].sort((a, b) => a.localeCompare(b, lang));
  const enemies = new Map(items.filter(row => source(row)).map(row => [source(row), sourceName(row)]));
  return <AtlasSection id="loot" title={chapter("loot", t.loot)}><ForeverPanel>
    <ForeverFilters lang={lang} live inline onReset={filtered ? reset : undefined}
      search={<ForeverSearch id="loot-search" label={t.search} placeholder={t.searchHint} value={query} onChange={e => setQuery(e.target.value)} />}>
      <ForeverSelect id="loot-slot" label={t.slot} value={slot} onChange={e => setSlot(e.target.value)} options={[{ value: "", label: t.allSlots }, ...slots.map(value => ({ value, label: value }))]} />
      <ForeverSelect id="loot-boss" label={t.enemy} value={boss} onChange={e => setBoss(e.target.value)} options={[{ value: "", label: t.allEnemies }, ...Array.from(enemies, ([value, label]) => ({ value, label }))]} />
      <ForeverLevel id="loot-level" label={t.yourLevel} value={level} onChange={e => setLevel(e.target.value)} />
    </ForeverFilters>
    <div className={styles.tools}>
      <ForeverSelect id="loot-spec" label={ru ? "Класс и специализация" : "Class and specialization"} value={spec} onChange={e => setSpec(e.target.value)}
        options={[{ value: "", label: ru ? "Все классы" : "All classes" }, ...specs.map((pair, i) => ({ value: String(i), label: pair[ru ? 1 : 0] }))]} />
      <AtlasButton size="sm" aria-pressed={onlyStars} onClick={() => stars(!onlyStars)} icon={<Star fill={onlyStars ? "currentColor" : "none"} />}>{ru ? "Избранное" : "Favorites"}</AtlasButton>
      <AtlasButton size="sm" aria-pressed={missing} onClick={() => showMissing(!missing)}>
        {ru ? "Осталось собрать" : "Missing"} · {unique.size - obtained.filter(id => unique.has(id)).length}
      </AtlasButton>
      <AtlasLinkButton size="sm" prefetch={false} href={`${ru ? "/ru" : ""}/wow/forever/auction?dungeon=${slug}`}>{ru ? "Сравнить в симуляторе" : "Compare in simulator"}</AtlasLinkButton>
    </div>
    {rows.length ? <>
      <AtlasTable className={styles.loot} label={t.loot} rows={shown} rowKey={row => `${row.id}-${row.boss}`} columns={[
        { key: "item", header: t.item, rowHeader: true, cell: row => <div className={styles.choice}>
          <button type="button" className={styles.collected} aria-pressed={obtained.includes(row.id)}
            title={ru ? "Получено" : "Collected"} aria-label={(ru ? "Получено · " : "Collected · ") + row.name[lang]}
            onClick={() => collect(obtained.includes(row.id) ? obtained.filter(id => id !== row.id) : [...obtained, row.id])}>
            <Check size={16} />
          </button>
          <button type="button" className={styles.star} aria-pressed={favorites.includes(row.id)}
            aria-label={(ru ? "Избранное · " : "Favorite · ") + row.name[lang]}
            onClick={() => save(favorites.includes(row.id) ? favorites.filter(id => id !== row.id) : [...favorites, row.id])}>
            <Star size={18} fill={favorites.includes(row.id) ? "currentColor" : "none"} />
          </button>
          <AtlasTooltip content={row.record ? <RecordTooltip record={row.record} lang={lang} /> :
            <span>{row.name[lang]} · {ru ? "Уровень предмета" : "Item level"} {row.itemLevel}</span>}>
          <a className={styles.item} href={row.url} {...(row.external ? { target: "_blank", rel: "noreferrer" } : {})}>
          <span className={foreverPanelStyles.iconFrame} style={iconFrame}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={row.icon} alt="" width={40} height={40} loading="lazy" />
          </span>
          <span className={styles.itemName} style={row.quality !== undefined && row.quality in itemQualityColors ? { color: itemQualityColors[row.quality as keyof typeof itemQualityColors].text } : undefined}>{row.name[lang]}{Object.entries(row.bis ?? {}).filter(([i]) => !spec || spec === i).map(([i, label]) =>
            <small key={i} className={styles.alias}>{label} · {specs[Number(i)][ru ? 1 : 0]} · WoWSims</small>)}</span>
        </a></AtlasTooltip></div> },
        { key: "rate", header: ru ? "Частота" : "Drop rate", cell: row => row.rate ?
          <a href={row.rate.href} target="_blank" rel="noreferrer" className={styles.rate}>{row.rate.percent.toLocaleString(lang, { maximumSignificantDigits: 4 })}%</a> : unavailable(ru ? "Частота" : "Drop rate") },
        { key: "slot", header: t.slot, cell: row => t.slots[row.slot] || "—" },
        { key: "level", header: t.required, numeric: true, cell: row => row.level ? <><span className={styles.levelLabel}>{t.levelShort} </span>{row.level}</> : "—" },
        { key: "boss", header: t.enemy, cell: row => sourceName(row) || unavailable(t.enemy) },
      ]} />
      {rows.length > FIRST_ROWS && <div className={styles.more}><button type="button" className={foreverPanelStyles.link} aria-expanded={all} onClick={() => setAll(value => !value)}>{all ? t.showLess : `${t.showAll} · ${rows.length}`}</button></div>}
    </> : <ForeverEmpty lang={lang} title={t.noResults} />}
  </ForeverPanel></AtlasSection>;
}
