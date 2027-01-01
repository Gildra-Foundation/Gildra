"use client";
import Image from "next/image";
import { formatNumber } from "@/lib/format";
import clsx from "clsx";
import { useId, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Check, ChevronDown, FlaskConical, GitBranch, GraduationCap, Info, ScrollText, Skull, Store } from "lucide-react";
import { MaterialPlaque } from "@/components/classic/material/MaterialPlaque";
import { LibraryHoverPreview } from "@/components/library/LibraryHoverPreview";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasHidden } from "@gildra/atlas-ui/AtlasHidden";
import { AtlasMoney } from "@gildra/atlas-ui/AtlasMoney";
import { libraryRecordPath } from "@/lib/library/recordPath";
import {
  buyCost, planRoute, professionIconUrl, ROUTE_SOURCES, shoppingList, skillBand, wayCommand,
  type RouteStep, type SpecializationUnlock,
} from "@/lib/wow/professions/leveling";
import type { ProfessionCurrency, ProfessionItem, ProfessionPlace, ProfessionPrices, ProfessionRecipe, RecipeCost, RecipePlace, RecipeSource } from "@/lib/wow/professions/types";
import { useLevelingSettings } from "./useLevelingSettings";
import { CopyCommand } from "./CopyCommand";
import { ProfessionIcon as FramedIcon } from "./hub/ProfessionParts";
import { PROFESSION_KIT, professionAccentStyle } from "./hub/professionKit";
import { ProfessionIcon, ProfessionRank, qualityStyle, tidy } from "./ProfessionParts";
import { professionsCopy } from "./professionsCopy";
import { THIN_PLAQUE } from "./thinPlaque";
import styles from "./professionLeveling.module.css";
import shared from "./professions.module.css";

type Lang = "en" | "ru";
type Items = Record<string, ProfessionItem>;
type Records = Record<string, { id: string; slug: string }>;
type Props = {
  lang: Lang; slug: string; recipes: ProfessionRecipe[]; items: Items; prices: ProfessionPrices; maxSkill: number;
  trainer: ProfessionPlace; unlocks: Record<number, SpecializationUnlock>; currencies: Record<string, ProfessionCurrency>;
  records: Records; libraryOpen: boolean;
  /** What stands under the road, beside the plaque. */
  children?: ReactNode;
};
type Copy = (typeof professionsCopy)[Lang];

const SOURCE_ICONS: Record<RecipeSource, typeof Store> = {
  start: Check, trainer: GraduationCap, research: FlaskConical, specialization: GitBranch, vendor: Store, quest: ScrollText, drop: Skull,
};

/** The game's colours of a recipe's difficulty: orange, a point every craft; yellow, often; green, rarely; grey, never. */
const DIFFICULTY_STYLE = { "--difficulty-orange": "#ff8040", "--difficulty-yellow": "#ffd940", "--difficulty-green": "#40bf40", "--difficulty-grey": "#8c8c8c" } as CSSProperties;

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
  const skill = learn?.skill && learn.skill > 1 ? <span className={shared.note}>{c.learnSkill(learn.skill)}</span> : null;
  let text: ReactNode, place: RecipePlace | ProfessionPlace | undefined, extra: ReactNode = null;
  switch (recipe.source) {
    case "start": text = null; break;
    case "trainer":
      text = trainer.name[lang]; place = trainer;
      extra = recipe.trainingCost ? <AtlasMoney value={recipe.trainingCost} locale={lang} /> : null;
      break;
    case "research":
      if (learn?.station) { text = c.learnStation(learn.station.name[lang], learn.station.zone?.[lang] ?? ""); place = learn.station; }
      else text = c.learnDiscovery;
      break;
    case "specialization": {
      const unlock = unlocks[recipe.spell];
      text = unlock ? <>{unlock.node[lang] === unlock.tree[lang] ? (lang === "ru" ? `«${unlock.node[lang]}»` : unlock.node[lang]) : c.learnSpec(unlock.node[lang], unlock.tree[lang])} <span className={shared.note}>· {c.learnSpecAt(unlock.at)}</span></> : c.sources.specialization;
      break;
    }
    case "vendor": {
      const [first, second] = learn?.vendors ?? [];
      place = first;
      text = first ? <>
        {c.learnVendor(first.name[lang], first.zone?.[lang] ?? "")}
        {second ? <span className={shared.note}> {c.learnOr} {c.learnVendor(second.name[lang], second.zone?.[lang] ?? "")}</span> : null}
      </> : c.sources.vendor;
      extra = <>
        {learn?.cost ? <Cost cost={learn.cost} currencies={currencies} lang={lang} /> : null}
        {learn?.renown ? <span className={shared.note}>{c.learnRenown(learn.renown.faction[lang], learn.renown.rank)}</span> : null}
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
    <span><span data-kind={text ? "" : undefined}>{c.sources[recipe.source]}{text ? ": " : null}</span>{text} {skill}{place ? <Way place={place} c={c} /> : null} {extra}</span>
  </span>;
}

/** The recipe's difficulty over the whole skill (orange, yellow, green, grey) with this step's levels marked on it. */
function Band({ recipe, from, to, max, c }: { recipe: ProfessionRecipe; from: number; to: number; max: number; c: Copy }) {
  const band = skillBand(recipe);
  const pct = (value: number) => `${(Math.min(max, Math.max(0, value)) / max) * 100}%`;
  const label = c.band(band.yellow, band.green, band.grey);
  return <span className={styles.band} role="img" aria-label={label} title={label}
    style={{ "--yellow": pct(band.yellow), "--green": pct(band.green), "--grey": pct(band.grey) } as CSSProperties}>
    <span className={styles.bandWindow} style={{ insetInlineStart: pct(from), insetInlineEnd: `calc(100% - ${pct(to)})` }} />
  </span>;
}

/** One stop on the road: which levels, what to craft, how hard it still is, what it takes and where it is learned. */
function Step({ step, index, props }: { step: RouteStep; index: number; props: Props }) {
  const { lang, items, records, libraryOpen, maxSkill } = props;
  const c = professionsCopy[lang], recipe = step.recipe;
  const output = recipe.output ? items[recipe.output.item] : undefined;
  const outputRecord = recipe.output ? records[recipe.output.item] : undefined;
  const preview = { "data-hover-preview": libraryOpen ? outputRecord?.id : undefined, "data-hover-icon": professionIconUrl(output?.icon) ?? undefined };
  return <li className={styles.step} id={`step-${index + 1}`}>
    <span className={styles.marker} aria-hidden="true">{index + 1}</span>
    <div className={styles.body}>
      <span className={styles.stepIcon} style={qualityStyle(output?.quality)} {...preview}><FramedIcon url={professionIconUrl(output?.icon)} size={48} /></span>
      <div className={styles.head}>
        <span className={styles.stepRange}>{step.from}–{step.to}</span>
        <h3 className={styles.stepName} style={qualityStyle(output?.quality)} {...preview}>
          <ItemName id={recipe.output?.item} name={recipe.name[lang]} records={records} lang={lang} libraryOpen={libraryOpen} /> <span className={styles.crafts}>×{step.crafts.toLocaleString(lang)}</span>
        </h3>
        <Band recipe={recipe} from={step.from} to={step.to} max={maxSkill} c={c} />
        {step.cost !== null ? <span className={styles.stepCost}><AtlasMoney value={tidy(step.cost)} locale={lang} /></span> : null}
      </div>
      <div className={styles.foot}>
        <ul className={styles.reagents} aria-label={c.reagents}>
          {recipe.reagents.map(([id, qty]) => {
            const item = items[id], record = records[id];
            return <li key={id} className={styles.reagent} style={qualityStyle(item?.quality)} data-hover-preview={libraryOpen ? record?.id : undefined} data-hover-icon={professionIconUrl(item?.icon) ?? undefined}>
              <ProfessionIcon url={professionIconUrl(item?.icon)} size={22} />
              <ItemName id={id} name={item?.name[lang] ?? String(id)} records={records} lang={lang} libraryOpen={libraryOpen} />
              <span className={styles.crafts}>×{(qty * step.crafts).toLocaleString(lang)}</span>
            </li>;
          })}
        </ul>
        <Learn recipe={recipe} trainer={props.trainer} unlocks={props.unlocks} currencies={props.currencies} lang={lang} />
      </div>
    </div>
  </li>;
}

/** Cheapest leveling route at current prices as a road of steps; beside it one plaque with the total, the controls and the shopping list; recomputed as the player changes the start, sources and stock. */
export function ProfessionLeveling(props: Props) {
  const { lang, recipes, items, prices, maxSkill, records, libraryOpen } = props;
  const c = professionsCopy[lang];
  const [draft, setDraft] = useState<string | null>(null);
  const skillId = useId();
  const validSkill = (raw: string) => /^\d+$/.test(raw) && Number(raw) >= 1 && Number(raw) <= maxSkill;
  const invalid = draft !== null && !validSkill(draft);
  const legendId = useId(), listId = useId();
  const available = useMemo(() => ROUTE_SOURCES.filter((source) => recipes.some((recipe) => recipe.source === source)), [recipes]);
  const { from, setFrom, sources, setSources, have, setHave } = useLevelingSettings(props.slug, maxSkill, available);
  const [legend, setLegend] = useState(false);
  const [stockError, setStockError] = useState<{ item: number; large: boolean } | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const route = useMemo(() => planRoute(recipes, items, prices, { from, to: maxSkill, sources }), [recipes, items, prices, from, maxSkill, sources]);
  const extension = useMemo(() => {
    if (route.reached >= maxSkill || sources.length === available.length) return null;
    const full = planRoute(recipes, items, prices, { from, to: maxSkill, sources: available });
    if (full.reached <= route.reached) return null;
    const extra = available.filter(source => !sources.includes(source) && full.steps.some(step => step.recipe.source === source));
    return { extra, reached: full.reached };
  }, [route, maxSkill, sources, available, recipes, items, prices, from]);
  const list = useMemo(() => shoppingList(route.steps, items, prices), [route, items, prices]);
  const costs = list.map((entry) => buyCost(entry, entry.qty - (have[entry.item] ?? 0), items, prices));
  const reagents = costs.reduce((sum, cost) => sum + (cost?.total ?? 0), 0);
  const total = reagents + route.trainingCost;
  const toggle = (source: RecipeSource) => setSources(sources.includes(source) ? sources.filter((s) => s !== source) : [...sources, source]);
  const groups = [
    { key: "auction", title: c.fromAuction, rows: list.map((entry, i) => ({ entry, cost: costs[i] })).filter(({ entry }) => !entry.buy?.vendor) },
    { key: "vendor", title: c.fromVendor, rows: list.map((entry, i) => ({ entry, cost: costs[i] })).filter(({ entry }) => entry.buy?.vendor) },
  ].filter((group) => group.rows.length);

  return <div className={styles.leveling} id="profession-leveling" style={{ ...DIFFICULTY_STYLE, ...professionAccentStyle(props.slug) }}>
    <MaterialPlaque kit={PROFESSION_KIT} as="aside" className={styles.summary} style={THIN_PLAQUE} data-answer aria-label={c.leveling}>
      <div className={styles.summaryHead}>
        <span className={styles.summaryRange} aria-live="polite">{from} → {route.reached}</span>
        {route.priced && route.steps.length ? <strong className={styles.total}><AtlasMoney value={tidy(total)} locale={lang} /></strong> : null}
      </div>
      {extension ? <>
        <span className={shared.note}>{c.addSources(extension.extra.map(source => c.sources[source]).join(", "))}</span>
        <AtlasButton type="button" onClick={() => setSources([...sources, ...extension.extra])}>{c.extendTo(extension.reached)}</AtlasButton>
      </> : null}
      <div className={styles.skill}>
        <label className={styles.label} htmlFor={skillId}>{c.from}<br />1–{maxSkill}</label>
        <input className={styles.range} type="range" min={1} max={maxSkill} value={from} aria-label={c.from}
          onChange={event => { setDraft(null); setFrom(Number(event.target.value)); }} />
        <input id={skillId} className={styles.number} type="number" inputMode="numeric" min={1} max={maxSkill} step={1} value={draft ?? from}
          aria-invalid={invalid} aria-describedby={invalid ? `${skillId}-error` : undefined}
          onChange={event => {
            const raw = event.target.value;
            setDraft(raw);
            if (validSkill(raw)) setFrom(Number(raw));
          }}
          onKeyDown={event => { if (event.key === "Escape" || (event.key === "Enter" && !invalid)) setDraft(null); }}
          onBlur={() => { if (!invalid) setDraft(null); }} />
      </div>
      {invalid ? <p id={`${skillId}-error`} className={shared.notice} role="status">{c.skillRange} {maxSkill}.</p> : null}
      <fieldset className={styles.sources}>
        <AtlasHidden as="legend">{c.recipesFrom}</AtlasHidden>
        {available.map((source) => {
          const Icon = SOURCE_ICONS[source];
          return <label key={source} className={styles.chip}>
            <input type="checkbox" checked={sources.includes(source)} onChange={() => toggle(source)} />
            <span><Icon size={14} aria-hidden="true" />{c.sources[source]}</span>
          </label>;
        })}
        <button type="button" className={styles.legendButton} aria-expanded={legend} aria-controls={legendId} aria-label={c.legend} title={c.legend} onClick={() => setLegend((open) => !open)}><Info size={18} aria-hidden="true" /></button>
      </fieldset>
      <dl className={styles.legend} id={legendId} hidden={!legend}>
        {available.map((source) => <div key={source}><dt>{c.sources[source]}</dt><dd>{c.sourceHelp[source]}</dd></div>)}
      </dl>
      {route.steps.length ? <section className={styles.shopping} aria-labelledby="shopping">
        <div className={styles.shoppingHead}>
          <h3 id="shopping">{c.shopping}</h3>
          <button type="button" className={styles.listToggle} aria-labelledby="shopping" aria-expanded={listOpen} aria-controls={listId} onClick={() => setListOpen((open) => !open)}><ChevronDown size={20} aria-hidden="true" /></button>
        </div>
        <div className={styles.shopScroll} id={listId} data-open={listOpen || undefined}>
          <table className={styles.shopTable}>
            <AtlasHidden as="thead"><tr><th scope="col">{c.item}</th><th scope="col" className={styles.needCell}>{c.need}</th><th scope="col">{c.have}</th>{route.priced ? <th scope="col">{c.cost}</th> : null}</tr></AtlasHidden>
            {groups.map((group, index) => <tbody key={group.key}>
              <tr className={styles.groupRow}><th scope="rowgroup">{group.title}</th><td data-numeric className={styles.needCell}>{index ? null : c.need}</td><td data-numeric>{index ? null : c.have}</td>{route.priced ? <td data-numeric>{index ? null : c.cost}</td> : null}</tr>
              {group.rows.map(({ entry, cost }) => {
                const info = items[entry.item], record = records[entry.item];
                const left = Math.max(0, entry.qty - (have[entry.item] ?? 0));
                return <tr key={entry.item} data-done={left === 0 || undefined}>
                  <th scope="row">
                    <span className={shared.itemLabel} style={qualityStyle(info?.quality)} data-hover-preview={libraryOpen ? record?.id : undefined} data-hover-icon={professionIconUrl(info?.icon) ?? undefined}>
                      <ProfessionIcon url={professionIconUrl(info?.icon)} size={24} />
                      <span><ItemName id={entry.item} name={info?.name[lang] ?? String(entry.item)} records={records} lang={lang} libraryOpen={libraryOpen} /><span className={styles.qty} aria-hidden="true"> ×{entry.qty.toLocaleString(lang)}</span>{"\u00a0"}<ProfessionRank rank={info?.ranks && entry.buy && !entry.buy.vendor ? entry.buy.rank : null} lang={lang} /></span>
                    </span>
                    {stockError?.item === entry.item ? <span id={`${listId}-stock-error`} className={styles.short} role="alert">{c.stockRejected(stockError.large, formatNumber(have[entry.item] ?? 0, lang))}</span> : null}
                    {cost && cost.short > 0 ? <span className={styles.short}>{c.short} {(entry.qty - cost.short).toLocaleString(lang)}</span> : null}
                  </th>
                  <td data-numeric className={clsx(styles.need, styles.needCell)}>{entry.qty.toLocaleString(lang)}</td>
                  <td data-numeric><input className={styles.have} type="number" inputMode="numeric" min={0} value={have[entry.item] ?? ""} placeholder="0" aria-label={`${c.have}: ${info?.name[lang] ?? entry.item}`}
                    aria-describedby={stockError?.item === entry.item ? `${listId}-stock-error` : undefined}
                    onChange={(event) => {
                      const field = event.currentTarget;
                      const value = field.value === "" ? 0 : field.valueAsNumber;
                      if (field.validity.badInput || !Number.isSafeInteger(value) || value < 0) {
                        setStockError({ item: entry.item, large: value > Number.MAX_SAFE_INTEGER });
                        return;
                      }
                      setStockError(null);
                      setHave(entry.item, value);
                    }} /></td>
                  {route.priced ? <td data-numeric>{cost ? <AtlasMoney value={tidy(cost.total)} locale={lang} /> : <span className={shared.note}>{c.noPrice}</span>}</td> : null}
                </tr>;
              })}
            </tbody>)}
            {route.priced && route.trainingCost > 0 ? <tbody><tr className={styles.training}><th scope="row">{c.training}</th><td className={styles.needCell} /><td /><td data-numeric><AtlasMoney value={route.trainingCost} locale={lang} /></td></tr></tbody> : null}
          </table>
        </div>
      </section> : null}
    </MaterialPlaque>

    <div className={styles.route}>
      {from < maxSkill && !route.priced ? <p className={shared.notice} role="status">{c.noPrices}</p> : null}
      {route.steps.length === 0 ? <p className={shared.notice} role="status">{from === maxSkill ? c.complete : c.noRoute}</p> : <ol className={styles.steps} aria-label={c.stepsLabel}>
        {route.steps.map((step, i) => <Step key={`${step.from}-${step.recipe.id}`} step={step} index={i} props={props} />)}
      </ol>}
      {route.steps.length > 0 && route.reached < maxSkill && !extension ? <p className={shared.notice} role="status">{c.reachedOnly(route.reached)}</p> : null}
      {props.children}
    </div>

    {libraryOpen ? <LibraryHoverPreview rootId="profession-leveling" lang={lang} loadingLabel="…" /> : null}
  </div>;
}
