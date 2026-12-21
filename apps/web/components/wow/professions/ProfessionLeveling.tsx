"use client";
import Image from "next/image";
import { useId, useMemo, useState, type ReactNode } from "react";
import { Check, FlaskConical, GitBranch, GraduationCap, Info, ScrollText, Skull, Store } from "lucide-react";
import { LibraryHoverPreview } from "@/components/library/LibraryHoverPreview";
import { AtlasMoney } from "@gildra/atlas-ui/AtlasMoney";
import { libraryRecordPath } from "@/lib/library/recordPath";
import {
  buyCost, DEFAULT_ROUTE_SOURCES, planRoute, professionIconUrl, ROUTE_SOURCES, shoppingList, wayCommand,
  type RouteStep, type SpecializationUnlock,
} from "@/lib/wow/professions/leveling";
import type { ProfessionCurrency, ProfessionItem, ProfessionPlace, ProfessionPrices, ProfessionRecipe, RecipeCost, RecipePlace, RecipeSource } from "@/lib/wow/professions/types";
import { CopyCommand } from "./CopyCommand";
import { ProfessionIcon, ProfessionRank, qualityStyle } from "./ProfessionParts";
import { professionsCopy } from "./professionsCopy";
import styles from "./professions.module.css";

type Lang = "en" | "ru";
type Items = Record<string, ProfessionItem>;
type Records = Record<string, { id: string; slug: string }>;
type Props = {
  lang: Lang; recipes: ProfessionRecipe[]; items: Items; prices: ProfessionPrices; maxSkill: number;
  trainer: ProfessionPlace; unlocks: Record<number, SpecializationUnlock>; currencies: Record<string, ProfessionCurrency>;
  records: Records; libraryOpen: boolean;
};
type Copy = (typeof professionsCopy)[Lang];

const SOURCE_ICONS: Record<RecipeSource, typeof Store> = {
  start: Check, trainer: GraduationCap, research: FlaskConical, specialization: GitBranch, vendor: Store, quest: ScrollText, drop: Skull,
};

/** Item or recipe name: a library link with the game tooltip on hover when the library has the record. */
function ItemName({ id, name, records, lang, libraryOpen, className }: { id: number | undefined; name: string; records: Records; lang: Lang; libraryOpen: boolean; className?: string }) {
  const record = id ? records[id] : undefined;
  if (!record || !libraryOpen) return <span className={className}>{name}</span>;
  return <a className={className} href={libraryRecordPath(lang, "item", record.id, record.slug)}>{name}</a>;
}

function Way({ place, c }: { place: RecipePlace | ProfessionPlace; c: Copy }) {
  if (!place.map || place.x === undefined || place.y === undefined) return null;
  return <CopyCommand text={wayCommand({ map: place.map, x: place.x, y: place.y }, place.name.en)} copy={c.copy} copied={c.copied} failed={c.copyFailed}>{place.x.toFixed(1)}, {place.y.toFixed(1)}</CopyCommand>;
}

function Cost({ cost, currencies, lang }: { cost: RecipeCost; currencies: Record<string, ProfessionCurrency>; lang: Lang }) {
  const parts: ReactNode[] = [];
  if (cost.gold) parts.push(<AtlasMoney key="gold" value={cost.gold} locale={lang} />);
  for (const [id, amount] of cost.currencies ?? []) {
    const currency = currencies[id];
    parts.push(<span key={`c${id}`} className={styles.currency}>
      {amount.toLocaleString(lang)}
      {currency?.icon ? <Image src={professionIconUrl(currency.icon) ?? ""} alt="" width={16} height={16} unoptimized loading="lazy" /> : null}
      <span>{currency?.name[lang] ?? ""}</span>
    </span>);
  }
  for (const [id, amount] of cost.items ?? []) {
    const item = currencies[`item:${id}`];
    parts.push(<span key={`i${id}`} className={styles.currency}>
      {amount.toLocaleString(lang)}
      {item?.icon ? <Image src={professionIconUrl(item.icon) ?? ""} alt="" width={16} height={16} unoptimized loading="lazy" /> : null}
      <span>{item?.name[lang] ?? ""}</span>
    </span>);
  }
  return parts.length ? <span className={styles.cost}>{parts}</span> : null;
}

/** Where and for what the recipe is learned, in one line, with a waypoint where there is a place. */
function Learn({ recipe, trainer, unlocks, currencies, lang }: { recipe: ProfessionRecipe; trainer: ProfessionPlace; unlocks: Props["unlocks"]; currencies: Props["currencies"]; lang: Lang }) {
  const c = professionsCopy[lang], learn = recipe.learn, Icon = SOURCE_ICONS[recipe.source];
  const skill = learn?.skill && learn.skill > 1 ? <span className={styles.note}>{c.learnSkill(learn.skill)}</span> : null;
  let text: ReactNode, place: RecipePlace | ProfessionPlace | undefined, extra: ReactNode = null;
  switch (recipe.source) {
    case "start": text = null; break;
    case "trainer":
      text = c.learnTrainer(trainer.name[lang], trainer.zone[lang]); place = trainer;
      extra = recipe.trainingCost ? <AtlasMoney value={recipe.trainingCost} locale={lang} /> : null;
      break;
    case "research":
      if (learn?.station) { text = c.learnStation(learn.station.name[lang], learn.station.zone?.[lang] ?? ""); place = learn.station; }
      else text = c.learnDiscovery;
      break;
    case "specialization": {
      const unlock = unlocks[recipe.spell];
      text = unlock ? <>{unlock.node[lang] === unlock.tree[lang] ? (lang === "ru" ? `«${unlock.node[lang]}»` : unlock.node[lang]) : c.learnSpec(unlock.node[lang], unlock.tree[lang])} <span className={styles.note}>· {c.learnSpecAt(unlock.at)}</span></> : c.sources.specialization;
      break;
    }
    case "vendor": {
      const [first, second] = learn?.vendors ?? [];
      place = first;
      text = first ? <>
        {c.learnVendor(first.name[lang], first.zone?.[lang] ?? "")}
        {second ? <span className={styles.note}> {c.learnOr} {c.learnVendor(second.name[lang], second.zone?.[lang] ?? "")}</span> : null}
      </> : c.sources.vendor;
      extra = <>
        {learn?.cost ? <Cost cost={learn.cost} currencies={currencies} lang={lang} /> : null}
        {learn?.renown ? <span className={styles.note}>{c.learnRenown(learn.renown.faction[lang], learn.renown.rank)}</span> : null}
      </>;
      break;
    }
    case "drop": {
      const drops = (learn?.drops ?? []).filter((d) => d.kind !== "world");
      text = drops.length ? <>{drops.map((d) => d.name ? `${d.name[lang]}${d.zone ? ` (${d.zone[lang]})` : ""}` : d.zone?.[lang] ?? "").filter(Boolean).join(", ")}</> : c.learnWorldDrop;
      break;
    }
    case "quest": text = c.learnQuest; break;
  }
  return <span className={styles.learn}>
    <Icon size={14} aria-hidden="true" />
    <span>{c.sources[recipe.source]}{recipe.source === "start" ? null : <>: {text}</>} {skill}{place ? <Way place={place} c={c} /> : null} {extra}</span>
  </span>;
}

/** One line of the route: which levels, what to craft and where to learn it, what it takes and costs. */
function Step({ step, index, props }: { step: RouteStep; index: number; props: Props }) {
  const { lang, items, records, libraryOpen } = props;
  const recipe = step.recipe;
  const output = recipe.output ? items[recipe.output.item] : undefined;
  const outputRecord = recipe.output ? records[recipe.output.item] : undefined;
  return <tr id={`step-${index + 1}`}>
    <td className={styles.stepIndex}>{index + 1}</td>
    <td className={styles.stepRange}>{step.from}–{step.to}</td>
    <th scope="row" className={styles.stepRecipe}>
      <span className={styles.itemLabel} style={qualityStyle(output?.quality)} data-hover-preview={libraryOpen ? outputRecord?.id : undefined} data-hover-icon={professionIconUrl(output?.icon) ?? undefined}>
        <ProfessionIcon url={professionIconUrl(output?.icon)} size={32} />
        <span><ItemName id={recipe.output?.item} name={recipe.name[lang]} records={records} lang={lang} libraryOpen={libraryOpen} /> <span className={styles.crafts}>×{step.crafts.toLocaleString(lang)}</span></span>
      </span>
      <Learn recipe={recipe} trainer={props.trainer} unlocks={props.unlocks} currencies={props.currencies} lang={lang} />
    </th>
    <td className={styles.stepReagents}>
      <ul className={styles.reagents}>
        {recipe.reagents.map(([id, qty]) => {
          const item = items[id], record = records[id];
          return <li key={id} className={styles.reagent} style={qualityStyle(item?.quality)} data-hover-preview={libraryOpen ? record?.id : undefined} data-hover-icon={professionIconUrl(item?.icon) ?? undefined}>
            <ProfessionIcon url={professionIconUrl(item?.icon)} size={20} />
            <ItemName id={id} name={item?.name[lang] ?? String(id)} records={records} lang={lang} libraryOpen={libraryOpen} />
            <span className={styles.reagentQty}>×{(qty * step.crafts).toLocaleString(lang)}</span>
          </li>;
        })}
      </ul>
    </td>
    {step.cost !== null ? <td data-numeric className={styles.stepCost}><AtlasMoney value={Math.round(step.cost)} locale={lang} /></td> : null}
  </tr>;
}

/** Cheapest leveling route at current prices as one table, the shopping list beside it; recomputed as the player changes the start, sources and stock. */
export function ProfessionLeveling(props: Props) {
  const { lang, recipes, items, prices, maxSkill, records, libraryOpen } = props;
  const c = professionsCopy[lang];
  const legendId = useId();
  const available = useMemo(() => ROUTE_SOURCES.filter((source) => recipes.some((recipe) => recipe.source === source)), [recipes]);
  const [from, setFrom] = useState(1);
  const [legend, setLegend] = useState(false);
  const [sources, setSources] = useState<RecipeSource[]>(() => available.filter((source) => DEFAULT_ROUTE_SOURCES.includes(source)));
  const [have, setHave] = useState<Record<number, number>>({});
  const route = useMemo(() => planRoute(recipes, items, prices, { from, to: maxSkill, sources }), [recipes, items, prices, from, maxSkill, sources]);
  const list = useMemo(() => shoppingList(route.steps, items, prices), [route, items, prices]);
  const costs = list.map((entry) => buyCost(entry, entry.qty - (have[entry.item] ?? 0), items, prices));
  const reagents = costs.reduce((sum, cost) => sum + (cost?.total ?? 0), 0);
  const total = reagents + route.trainingCost;
  const toggle = (source: RecipeSource) => setSources((current) => current.includes(source) ? current.filter((s) => s !== source) : [...current, source]);
  const groups = [
    { key: "auction", title: c.fromAuction, rows: list.map((entry, i) => ({ entry, cost: costs[i] })).filter(({ entry }) => !entry.buy?.vendor) },
    { key: "vendor", title: c.fromVendor, rows: list.map((entry, i) => ({ entry, cost: costs[i] })).filter(({ entry }) => entry.buy?.vendor) },
  ].filter((group) => group.rows.length);

  return <div className={styles.leveling} id="profession-leveling">
    <div className={styles.route}>
      <div className={styles.controls}>
        <label className={styles.skill}>
          <span className={styles.label}>{c.from}</span>
          <input className={styles.range} type="range" min={1} max={maxSkill - 1} value={from} aria-hidden="true" tabIndex={-1}
            onChange={(event) => setFrom(Number(event.target.value))} />
          <input className={styles.number} type="number" inputMode="numeric" min={1} max={maxSkill - 1} value={from}
            onChange={(event) => { const value = Number(event.target.value); if (Number.isFinite(value)) setFrom(Math.min(maxSkill - 1, Math.max(1, Math.floor(value)))); }} />
        </label>
        <fieldset className={styles.sources}>
          <legend className={styles.visuallyHidden}>{c.recipesFrom}</legend>
          {available.map((source) => {
            const Icon = SOURCE_ICONS[source];
            return <label key={source} className={styles.chip}>
              <input type="checkbox" checked={sources.includes(source)} onChange={() => toggle(source)} />
              <span><Icon size={16} aria-hidden="true" />{c.sources[source]}</span>
            </label>;
          })}
          <button type="button" className={styles.legendButton} aria-expanded={legend} aria-controls={legendId} aria-label={c.legend} title={c.legend} onClick={() => setLegend((open) => !open)}><Info size={18} aria-hidden="true" /></button>
        </fieldset>
        <dl className={styles.legend} id={legendId} hidden={!legend}>
          {available.map((source) => <div key={source}><dt>{c.sources[source]}</dt><dd>{c.sourceHelp[source]}</dd></div>)}
        </dl>
      </div>

      {!route.priced ? <p className={styles.notice} role="status">{c.noPrices}</p> : null}
      {route.steps.length === 0 ? <p className={styles.notice} role="status">{c.noRoute}</p> : <div className={styles.panel}>
        <table className={styles.steps} aria-label={c.stepsLabel}>
          <thead><tr>
            <th scope="col"><span className={styles.visuallyHidden}>№</span></th><th scope="col">{c.skill}</th><th scope="col">{c.recipe}</th><th scope="col">{c.reagents}</th>
            {route.priced ? <th scope="col" data-numeric>{c.cost}</th> : null}
          </tr></thead>
          <tbody>{route.steps.map((step, i) => <Step key={`${step.from}-${step.recipe.id}`} step={step} index={i} props={props} />)}</tbody>
        </table>
      </div>}
      {route.steps.length && route.reached < maxSkill ? <p className={styles.notice} role="status">{c.reachedOnly(route.reached)}</p> : null}
    </div>

    {route.steps.length ? <section className={styles.shopping} aria-labelledby="shopping">
      <header className={styles.shoppingHead}>
        <h3 id="shopping">{c.shopping}</h3>
        {route.priced ? <strong><AtlasMoney value={Math.round(total)} locale={lang} /></strong> : null}
      </header>
      <table className={styles.shopTable}>
        <thead className={styles.visuallyHidden}><tr><th scope="col">{c.item}</th><th scope="col">{c.have}</th>{route.priced ? <th scope="col">{c.cost}</th> : null}</tr></thead>
        {groups.map((group) => <tbody key={group.key}>
          <tr className={styles.groupRow}><th scope="rowgroup">{group.title}</th><td data-numeric>{c.have}</td>{route.priced ? <td data-numeric>{c.cost}</td> : null}</tr>
          {group.rows.map(({ entry, cost }) => {
            const info = items[entry.item], record = records[entry.item];
            const left = Math.max(0, entry.qty - (have[entry.item] ?? 0));
            return <tr key={entry.item} data-done={left === 0 || undefined}>
              <th scope="row">
                <span className={styles.itemLabel} style={qualityStyle(info?.quality)} data-hover-preview={libraryOpen ? record?.id : undefined} data-hover-icon={professionIconUrl(info?.icon) ?? undefined}>
                  <ProfessionIcon url={professionIconUrl(info?.icon)} size={24} />
                  <span><ItemName id={entry.item} name={info?.name[lang] ?? String(entry.item)} records={records} lang={lang} libraryOpen={libraryOpen} /> <span className={styles.crafts}>×{entry.qty.toLocaleString(lang)}</span> <ProfessionRank rank={info?.ranks && entry.buy && !entry.buy.vendor ? entry.buy.rank : null} lang={lang} /></span>
                </span>
                {cost && cost.short > 0 ? <span className={styles.short}>{c.short} {(entry.qty - cost.short).toLocaleString(lang)}</span> : null}
              </th>
              <td data-numeric><input className={styles.have} type="number" inputMode="numeric" min={0} value={have[entry.item] ?? ""} placeholder="0" aria-label={`${c.have}: ${info?.name[lang] ?? entry.item}`}
                onChange={(event) => { const value = Math.max(0, Math.floor(Number(event.target.value) || 0)); setHave((current) => ({ ...current, [entry.item]: value })); }} /></td>
              {route.priced ? <td data-numeric>{cost ? <AtlasMoney value={Math.round(cost.total)} locale={lang} /> : <span className={styles.note}>{c.noPrice}</span>}</td> : null}
            </tr>;
          })}
        </tbody>)}
        {route.priced && route.trainingCost > 0 ? <tbody><tr className={styles.training}><th scope="row" colSpan={2}>{c.training}</th><td data-numeric><AtlasMoney value={route.trainingCost} locale={lang} /></td></tr></tbody> : null}
      </table>
    </section> : null}

    {libraryOpen ? <LibraryHoverPreview rootId="profession-leveling" lang={lang} loadingLabel="…" /> : null}
  </div>;
}
