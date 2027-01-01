"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasInput, AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import { AtlasSection } from "@gildra/atlas-ui/AtlasSection";
import { notifyLocaleQuery } from "@/components/platform/locale/useLocaleQuery";
import { lootAnchor, lootBoss } from "./lootAnchor";
import { useArcana } from "@/lib/arcana/store";
import { readStoredJson, useStored, writeStoredJson } from "@/lib/client/stored";
import type { Lang } from "@/lib/i18n-paths";
import { SpellIcon } from "./PictureIcons";
import type { BossEntry, LootItem, LootSlot } from "./dungeonPage.types";
import { dungeonPageCopy } from "./dungeonPageCopy";
import { playerProfileKey } from "./playerProfileKey";
import styles from "./dungeonPage.module.css";

type LootSpec = { id: number; classId: number; name: string };
type LootClass = { id: number; name: string };
/** Item level at the end of the run and in the Great Vault, by key level. */
type LootLevel = { key: number; drop: number; vault: number };

type Props = { locale: Lang; slug: string; items: LootItem[]; bosses: Pick<BossEntry, "id" | "name">[]; classes: LootClass[]; specs: LootSpec[]; levels: LootLevel[] };

function savedFields(raw: string | null): { keyLevel?: number; classId?: number; specId?: number } {
  try { return JSON.parse(raw ?? "null") ?? {}; } catch { return {}; }
}

/** The dungeon's items. All of them are in the page; the filters only hide. */
export function DungeonLoot({ locale, slug, items, bosses, classes, specs, levels }: Props) {
  const copy = dungeonPageCopy[locale];
  const { account: { retail } } = useArcana();
  const [query, setQuery] = useState(""), [boss, setBoss] = useState(0), [slot, setSlot] = useState<LootSlot | "">("");
  const [pickedClass, setClass] = useState<number>(), [spec, setSpec] = useState(0);
  const [all, setAll] = useState(false);
  const storage = `gildra:mythic:${slug}:v3`;
  const [{ keyLevel }] = useStored(storage, savedFields), [profile] = useStored(playerProfileKey, savedFields);
  const mine = specs.find((entry) => entry.id === profile.specId && entry.classId === profile.classId);
  const classId = pickedClass ?? retail?.classId ?? 0;

  useEffect(() => {
    // #loot-2488 (a boss's link) shows that boss's items.
    const follow = () => {
      const id = lootBoss(location.hash, bosses);
      if (!id) return;
      setBoss(id); setQuery(""); setSlot(""); setClass(0); setSpec(0);
      document.getElementById("loot")?.scrollIntoView();
    };
    // A repeat visit to the current fragment does not fire hashchange.
    const repeat = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (link?.getAttribute("href") === location.hash) follow();
    };
    const section = document.getElementById("bosses");
    section?.addEventListener("click", repeat);
    const frame = requestAnimationFrame(follow);
    window.addEventListener("hashchange", follow);
    return () => {
      cancelAnimationFrame(frame);
      section?.removeEventListener("click", repeat);
      window.removeEventListener("hashchange", follow);
    };
  }, [bosses]);

  const selectBoss = (id: number) => {
    setBoss(id);
    window.history.replaceState(window.history.state, "", lootAnchor(id));
    notifyLocaleQuery();
  };

  // Rewards stop growing at the last level of the list.
  const key = keyLevel && Number.isInteger(keyLevel) && keyLevel >= levels[0].key ? Math.min(keyLevel, levels[levels.length - 1].key) : 10;
  const level = levels.find((entry) => entry.key === key) ?? levels[0];
  const term = query.trim().toLocaleLowerCase(locale);
  const usable = specs.filter((entry) => entry.classId === classId && (!spec || entry.id === spec)).map((entry) => entry.id);
  const matches = (item: LootItem) => (!boss || item.boss === boss) && (!slot || item.slot === slot) && item.name.toLocaleLowerCase(locale).includes(term) && (!classId || item.specs.some((id) => usable.includes(id)));
  const short = !all && !term && !boss && !slot && !classId;
  const upgrades = `${locale === "ru" ? "/ru" : ""}/wow/characters${retail ? `/${retail.id}` : ""}${slot ? `?lootSlot=${slot}` : ""}${retail ? "#upgrades" : ""}`;

  return (
    <AtlasSection id="loot" title={copy.loot} aside={<div className={styles.lootLevels}>
      <label>{copy.key} <AtlasSelect value={level.key} onChange={(event) => writeStoredJson(storage, { ...(readStoredJson(storage) as object | null), keyLevel: Number(event.target.value) })}>{levels.map((entry, index) => <option key={entry.key} value={entry.key}>+{entry.key}{index === levels.length - 1 ? ` ${copy.andUp}` : ""}</option>)}</AtlasSelect></label>
      <span>{copy.endOfRun} <b>{level.drop}</b></span>
      <span>{copy.vault} <b>{level.vault}</b></span>
    </div>}>
      <div className={styles.filters}>
        <AtlasInput type="search" icon={<Search />} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={copy.searchItems} aria-label={copy.searchItems} />
        <AtlasSelect aria-label={copy.bossFilter} value={boss} onChange={(event) => selectBoss(Number(event.target.value))}>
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
        {mine && spec !== mine.id ? <AtlasButton onClick={() => { setClass(mine.classId); setSpec(mine.id); }}>{copy.mySpec}</AtlasButton> : null}
      </div>
      {!items.some(matches) ? <p role="status" className={styles.quiet}>{copy.noItems}</p> : null}
      <ul className={styles.items} data-short={short || undefined}>
        {items.map((item) => (
          <li key={item.id} hidden={!matches(item)} data-loot-item={item.id}>
            <SpellIcon item src={`/assets/wow/mythic/rewards/${item.id}.jpg`} size={40} />
            <div>
              {item.href ? <Link href={item.href} prefetch={false}>{item.name}</Link> : <b>{item.name}</b>}
              <p>{[copy.slots[item.slot], ...item.stats].join("\u00a0· ")}</p>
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
