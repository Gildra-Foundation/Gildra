"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasInput, AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import { AtlasSection } from "@gildra/atlas-ui/AtlasSection";
import { useArcana } from "@/lib/arcana/store";
import type { Lang } from "@/lib/i18n-paths";
import { SpellIcon } from "./CastIcons";
import type { BossEntry, LootItem, LootSlot } from "./dungeonPage.types";
import { dungeonPageCopy } from "./dungeonPageCopy";
import { playerProfileKey } from "./playerProfileKey";
import styles from "./dungeonPage.module.css";

export type LootSpec = { id: number; classId: number; name: string };
export type LootClass = { id: number; name: string };
/** Item level at the end of the run and in the Great Vault, by key level. */
export type LootLevel = { key: number; drop: number; vault: number };

type Props = { locale: Lang; slug: string; items: LootItem[]; bosses: Pick<BossEntry, "id" | "name">[]; classes: LootClass[]; specs: LootSpec[]; levels: LootLevel[] };

/** The dungeon's items. All of them are in the page; the filters only hide. */
export function DungeonLoot({ locale, slug, items, bosses, classes, specs, levels }: Props) {
  const copy = dungeonPageCopy[locale];
  const { account: { retail } } = useArcana();
  const [query, setQuery] = useState(""), [boss, setBoss] = useState(0), [slot, setSlot] = useState<LootSlot | "">("");
  const [pickedClass, setClass] = useState<number>(), [spec, setSpec] = useState(0);
  const [all, setAll] = useState(false);
  const [key, setKey] = useState(10), [mine, setMine] = useState<{ classId: number; specId: number } | null>(null);
  const classId = pickedClass ?? retail?.classId ?? 0;
  const storage = `gildra:mythic:${slug}:v3`;

  useEffect(() => {
    // #loot-2488 (a boss's link) shows that boss's items.
    const follow = () => {
      const id = Number(location.hash.match(/^#loot-(\d+)$/)?.[1]);
      if (!bosses.some((entry) => entry.id === id)) return;
      setBoss(id); setQuery(""); setSlot(""); setClass(0); setSpec(0);
      document.getElementById("loot")?.scrollIntoView();
    };
    const frame = requestAnimationFrame(() => {
      try {
        const level = JSON.parse(localStorage.getItem(storage) ?? "null")?.keyLevel;
        // Rewards stop growing at the last level of the list.
        if (Number.isInteger(level) && level >= levels[0].key) setKey(Math.min(level, levels[levels.length - 1].key));
        const profile = JSON.parse(localStorage.getItem(playerProfileKey) ?? "null");
        if (specs.some((entry) => entry.id === profile?.specId && entry.classId === profile.classId)) setMine({ classId: profile.classId, specId: profile.specId });
      } catch { /* A malformed saved choice leaves the defaults. */ }
      follow();
    });
    window.addEventListener("hashchange", follow);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("hashchange", follow); };
  }, [bosses, levels, specs, storage]);

  const level = levels.find((entry) => entry.key === key) ?? levels[0];
  const term = query.trim().toLocaleLowerCase(locale);
  const usable = specs.filter((entry) => entry.classId === classId && (!spec || entry.id === spec)).map((entry) => entry.id);
  const matches = (item: LootItem) => (!boss || item.boss === boss) && (!slot || item.slot === slot) && item.name.toLocaleLowerCase(locale).includes(term) && (!classId || item.specs.some((id) => usable.includes(id)));
  const short = !all && !term && !boss && !slot && !classId;
  const upgrades = `${locale === "ru" ? "/ru" : ""}/wow/characters${retail ? `/${retail.id}` : ""}${slot ? `?lootSlot=${slot}` : ""}${retail ? "#upgrades" : ""}`;

  return (
    <AtlasSection id="loot" title={copy.loot} aside={<div className={styles.lootLevels}>
      <label>{copy.key} <AtlasSelect value={level.key} onChange={(event) => {
        const next = Number(event.target.value);
        setKey(next);
        try { localStorage.setItem(storage, JSON.stringify({ ...JSON.parse(localStorage.getItem(storage) ?? "{}"), keyLevel: next })); } catch { /* Storage is off: the choice lives until the page closes. */ }
      }}>{levels.map((entry, index) => <option key={entry.key} value={entry.key}>+{entry.key}{index === levels.length - 1 ? ` ${copy.andUp}` : ""}</option>)}</AtlasSelect></label>
      <span>{copy.endOfRun} <b>{level.drop}</b></span>
      <span>{copy.vault} <b>{level.vault}</b></span>
    </div>}>
      <div className={styles.filters}>
        <AtlasInput type="search" icon={<Search />} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={copy.searchItems} aria-label={copy.searchItems} />
        <AtlasSelect aria-label={copy.bossFilter} value={boss} onChange={(event) => setBoss(Number(event.target.value))}>
          <option value={0}>{copy.allBosses}</option>{bosses.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
        </AtlasSelect>
        <AtlasSelect aria-label={copy.slotFilter} value={slot} onChange={(event) => setSlot(event.target.value as LootSlot | "")}>
          <option value="">{copy.allSlots}</option>{(Object.keys(copy.slots) as LootSlot[]).filter((id) => items.some((item) => item.slot === id)).map((id) => <option key={id} value={id}>{copy.slots[id]}</option>)}
        </AtlasSelect>
        <AtlasSelect aria-label={copy.classFilter} value={classId} onChange={(event) => { setClass(Number(event.target.value)); setSpec(0); }}>
          <option value={0}>{copy.allClasses}</option>{classes.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
        </AtlasSelect>
        <AtlasSelect aria-label={copy.specFilter} value={spec} disabled={!classId} onChange={(event) => setSpec(Number(event.target.value))}>
          <option value={0}>{copy.allSpecs}</option>{specs.filter((entry) => entry.classId === classId).map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
        </AtlasSelect>
        {mine && spec !== mine.specId ? <AtlasButton onClick={() => { setClass(mine.classId); setSpec(mine.specId); }}>{copy.mySpec}</AtlasButton> : null}
      </div>
      {!items.some(matches) ? <p role="status" className={styles.quiet}>{copy.noItems}</p> : null}
      <ul className={styles.items} data-short={short || undefined}>
        {items.map((item) => (
          <li key={item.id} hidden={!matches(item)} data-loot-item={item.id}>
            <SpellIcon item src={`/assets/wow/mythic/rewards/${item.id}.jpg`} size={40} />
            <div>
              {item.href ? <Link href={item.href} prefetch={false}>{item.name}</Link> : <b>{item.name}</b>}
              <p>{[copy.slots[item.slot], ...item.stats].join(" · ")}</p>
              <p>{bosses.find((entry) => entry.id === item.boss)?.name}</p>
            </div>
          </li>
        ))}
      </ul>
      {short && items.length > 8 ? <AtlasButton className={styles.showAll} onClick={() => setAll(true)}>{copy.showAll(items.length)}</AtlasButton> : null}
      <p><Link className={styles.more} href={upgrades} prefetch={false}>{copy.upgrades}</Link></p>
    </AtlasSection>
  );
}
