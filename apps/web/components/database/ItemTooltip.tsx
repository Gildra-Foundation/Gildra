import { recipeSkills } from "@/lib/library/skillLines";
import { libraryRecordPath } from "@/lib/library/recordPath";
import { formatNumber } from "@/lib/format";
import type { Lang } from "@/lib/i18n";
import { itemStatNames, statName } from "./itemStats";
import { tooltipContentCopy } from "./tooltipContentCopy";
import { specializationName } from "./tooltipNames";
import { formatDuration, formatMoney, itemClassNames, itemRaceRequirement, rows, type Block } from "./tooltipText";
import { chargeCount } from "./tooltipValues";

export function ItemRegistry({ block, lang }: { block: Block; lang: Lang }) {
  // Class, subclass, inventory type and FileDataID are internal client codes; the
  // readable slot and armour type come from their own blocks, the raw codes stay in the JSON section.
  if (!block.registry_only) return null;
  return <div className="db-tooltip-item-context db-tooltip-muted">{tooltipContentCopy[lang].theItemExistsIn}</div>;
}

export function RecipeInfo({ block, lang, product }: { block: Block; lang: Lang; product: string }) {
  const copy = tooltipContentCopy[lang];
  const { skills, activity } = recipeSkills(rows(block.professions), product);
  const reagents = rows(block.reagents);
  const currencies = rows(block.currencies);
  const outputs = rows(block.outputs);
  return <div className="db-tooltip-recipe-info">
    {activity ? <div><b>{copy.activity}:</b> {activity}</div> : null}
    {skills.length ? <div><b>{copy.profession}:</b> {skills.map(({ name, rank, alchemyResearch }) =>
      `${alchemyResearch ? `${copy.alchemy} · ` : ""}${name}${rank ? ` (${rank})` : ""}`).join(", ")}</div> : null}
    {outputs.length ? <div className="db-tooltip-related"><b>{copy.creates}:</b>{outputs.map((entry) => <span key={String(entry.external_id)}>{String(entry.name || `Item #${entry.external_id}`)}</span>)}</div> : null}
    {reagents.length ? <div className="db-tooltip-related"><b>{copy.reagents}:</b>{reagents.map((entry, index) => <span key={`${String(entry.external_id)}-${index}`}>{String(entry.name || `Item #${entry.external_id}`)} ×{String(entry.quantity ?? 0)}{Number(entry.recraft_quantity ?? 0) > 0 ? ` (${copy.recraft}: ${String(entry.recraft_quantity)})` : ""}</span>)}</div> : null}
    {currencies.length ? <div className="db-tooltip-related"><b>{copy.currency}:</b>{currencies.map((entry) => <span key={String(entry.external_id)}>
      {entry.entity_id && entry.name
        ? <a className="db-tooltip-inline-ability" href={libraryRecordPath(lang, "currency", String(entry.entity_id), String(entry.slug || entry.external_id), product)}>{String(entry.name)}</a>
        : String(entry.name || copy.unknownCurrency)} ×{String(entry.quantity ?? 0)}
    </span>)}</div> : null}
  </div>;
}

// Required ability, reputation faction and holiday arrive as bare game ids (no names): an id is not a fact for a player.
export function ItemRequirements({ block, lang }: { block: Block; lang: Lang }) {
  const copy = tooltipContentCopy[lang];
  const classNames = itemClassNames(block, lang);
  const races = itemRaceRequirement(block, lang);
  if (!classNames.length && !races) return null;
  return <div className="db-tooltip-requirements">
    {classNames.length ? <div>{copy.classes}: {classNames.join(", ")}</div> : null}
    {races ? <div>{races}</div> : null}
  </div>;
}

export function ItemEffectMetadata({ entries, lang }: { entries: Block[]; lang: Lang }) {
  const copy = tooltipContentCopy[lang];
  // An effect with no charges, cooldown or specialization to name (a single-use potion) leaves no line.
  const visible = entries.map((effect) => ({ effect, charges: chargeCount(effect.charges) }))
    .filter(({ effect, charges }) => charges > 0 || Number(effect.cooldown_ms ?? 0) > 0 || Number(effect.specialization_id ?? 0) > 0);
  if (!visible.length) return null;
  return <div className="db-tooltip-effect-meta">{visible.map(({ effect, charges }, index) => <div key={`${String(effect.spell_id)}-${index}`}>
    {charges > 0 ? <span>{copy.charges}: {charges} </span> : null}
    {Number(effect.cooldown_ms ?? 0) > 0 ? <span>{copy.cooldown} {formatDuration(Number(effect.cooldown_ms), lang)} </span> : null}
    {Number(effect.specialization_id ?? 0) > 0 ? <span>{copy.specialization}: {specializationName(Number(effect.specialization_id), lang) || String(effect.specialization_id)}</span> : null}
  </div>)}</div>;
}

/**
 * Stats of the item's variants. Only variants with stats are shown; a single
 * one goes without its "Base version" heading, several are named disclosures.
 * Effects are bare spell ids here (the readable effect lines come from their own blocks).
 */
export function ItemVariants({ entries, lang }: { entries: Block[]; lang: Lang }) {
  const copy = tooltipContentCopy[lang];
  const statsOf = (variant: Block) => rows(variant.stats)
    .filter((stat) => stat.value !== null && stat.value !== undefined && String(stat.label || stat.key || stat.type || ""));
  const visible = entries.map((variant) => ({ variant, stats: statsOf(variant) })).filter(({ stats }) => stats.length);
  if (!visible.length) {
    // The stat budget of the build arrives without values (types and allocations only): the names still tell
    // a player which stats the piece carries ("Agility / Intellect, Stamina, Haste, Mastery").
    const names = itemStatNames(entries, lang);
    return names.length ? <div className="db-tooltip-stat-names">{copy.statsLine}: {names.join(", ")}. {copy.statsUnavailable}</div> : null;
  }
  const list = (stats: Block[]) => <div className="db-tooltip-related">{stats.map((stat, index) => <span key={`${String(stat.index)}-${index}`}>{String(stat.label || (typeof stat.type === "number" ? statName(stat.type, lang) : stat.key))}: {String(stat.value)}</span>)}</div>;
  if (visible.length === 1) return <div className="db-tooltip-variants">{list(visible[0].stats)}</div>;
  return <div className="db-tooltip-variants">
    <b>{copy.itemVariants}</b>
    {visible.map(({ variant, stats }, variantIndex) => <details key={`${String(variant.key)}-${variantIndex}`}>
      <summary>{!variant.key || String(variant.key) === "base" ? copy.baseVersion : String(variant.key)}{Number(variant.item_level ?? 0) > 0 ? ` · ${copy.level} ${String(variant.item_level)}` : ""}</summary>
      {list(stats)}
    </details>)}
  </div>;
}

export function TooltipPrice({ buy, sell, lang }: { buy: number; sell: number; lang: Lang }) {
  const copy = tooltipContentCopy[lang];
  return <div className="db-tooltip-price">
    {buy > 0 ? <span>{copy.buyPrice}: {formatMoney(buy, lang)}</span> : null}
    {sell > 0 ? <span>{copy.sellPrice}: {formatMoney(sell, lang)}</span> : null}
  </div>;
}

/** "27 – 52 Damage · Speed 3.00" and the damage per second under it, as the game prints a weapon. */
export function WeaponDamage({ block, lang }: { block: Block; lang: Lang }) {
  const copy = tooltipContentCopy[lang];
  const number = (value: unknown, digits: number) => formatNumber(Number(value), lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const range = `${number(block.min, 0)} – ${number(block.max, 0)}`;
  return <div className="db-tooltip-stats">
    <div><span>{lang === "ru" ? `${copy.damage}: ${range}` : `${range} ${copy.damage}`}</span><span>{copy.weaponSpeed} {number(block.speed, 2)}</span></div>
    {Number(block.dps) > 0 ? <div><span>({number(block.dps, 1)} {copy.damagePerSecond})</span></div> : null}
  </div>;
}

export function TooltipStats({ entries, lang }: { entries: Block[]; lang: Lang }) {
  const visible = entries.filter((entry) => Number(entry.id ?? entry.stat_type ?? -1) >= 0 && entry.value != null && Number.isFinite(Number(entry.value)));
  if (!visible.length) return null;
  return <div className="db-tooltip-stats">{visible.map((entry, index) => {
    const statID = Number(entry.id ?? entry.stat_type);
    return <div key={`${statID}-${index}`}><span>+{String(entry.value)} {statName(statID, lang)}</span></div>;
  })}</div>;
}
