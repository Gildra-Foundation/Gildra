"use client";

import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { Check, Plus, Search, X } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import type { RotationAbility } from "@/lib/platform/rotation/types";
import { AbilityIcon } from "./AbilityIcon";
import { abilityCatalogCopy } from "./abilityCatalogCopy";
import styles from "./rotationBar.module.css";

type Category = "all" | NonNullable<RotationAbility["category"]>;
const categories: Category[] = ["all", "core", "class", "spec", "hero", "pvp"];

/** Abilities of the build under the action bar: search, kinds, and one press (or a drag) puts one on the bar. */
export function AbilityCatalog({ abilities, assignedIds, lang, onClose, onAdd }: {
  abilities: RotationAbility[];
  assignedIds: Set<string>;
  lang: Lang;
  onClose: () => void;
  onAdd: (abilityId: string) => void;
}) {
  const copy = abilityCatalogCopy[lang];
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("all");
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (window.matchMedia("(min-width: 721px)").matches) searchRef.current?.focus({ preventScroll: true }); }, []);
  const visible = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase(copy.numberLocale);
    return abilities.filter((ability) => (category === "all" || (ability.category ?? "core") === category)
      && (!needle || `${ability.name} ${ability.hint}`.toLocaleLowerCase(copy.numberLocale).includes(needle)));
  }, [abilities, category, copy.numberLocale, query]);
  const available = categories.filter((item) => item === "all" || abilities.some((ability) => (ability.category ?? "core") === item));
  const startDrag = (event: DragEvent<HTMLButtonElement>, abilityId: string) => {
    event.dataTransfer.effectAllowed = "copyMove";
    event.dataTransfer.setData("application/x-gildra-ability", abilityId);
    event.dataTransfer.setData("text/plain", abilityId);
  };

  return (
    <section className={styles.catalog} aria-labelledby="ability-catalog-title" onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); onClose(); } }}>
      <header>
        <h3 id="ability-catalog-title">{copy.title}</h3>
        <label><Search aria-hidden="true" /><input ref={searchRef} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={copy.findAnAbility} aria-label={copy.searchAbilities} /></label>
        <button type="button" onClick={onClose} aria-label={copy.close}><X /></button>
      </header>
      {available.length > 2 ? <div className={styles.kinds} role="group" aria-label={copy.kinds}>{available.map((item) => <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)}>{copy.categories[item]}</button>)}</div> : null}
      {visible.length ? <ul>{visible.map((ability) => {
        const assigned = assignedIds.has(ability.id);
        return <li key={ability.id}>
          <button type="button" draggable={!assigned} data-assigned={assigned || undefined} aria-disabled={assigned} title={ability.hint} onDragStart={(event) => startDrag(event, ability.id)} onClick={() => { if (!assigned) onAdd(ability.id); }}>
            <AbilityIcon ability={ability} size="md" />
            <strong>{ability.name}</strong>
            <span>{assigned ? <><Check aria-hidden="true" />{copy.onBar}</> : <><Plus aria-hidden="true" />{copy.add}</>}</span>
          </button>
        </li>;
      })}</ul> : <p>{copy.nothingFound}</p>}
    </section>
  );
}
