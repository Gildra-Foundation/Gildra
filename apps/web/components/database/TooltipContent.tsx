import { recordMapCopy } from "@/lib/library/recordMapCopy";
import mapStyles from "./recordMap.module.css";
import { toyBlocks } from "./toyText";
import { battlePetBlocks } from "./petAbilityText";
import { ResilientImage } from "@/components/media/ResilientImage";
import type { CatalogRecord } from "@/lib/api/client";
import { formatNumber } from "@/lib/format";
import { isWowProduct } from "@/lib/games/wow/assets";
import type { Lang } from "@/lib/i18n";
import { LIBRARY_INTERNAL_NAME } from "@/lib/library/internalName";
import { AchievementTooltip } from "./AchievementTooltip";
import { CatalogGlyph } from "./CatalogGlyph";
import { CreatureInfo } from "./CreatureTooltip";
import { ItemEffectMetadata, ItemRegistry, ItemRequirements, ItemVariants, RecipeInfo, TooltipPrice, TooltipStats, WeaponDamage } from "./ItemTooltip";
import { QuestInfo, QuestRewardPackage } from "./QuestTooltip";
import { SpellEffects, SpellTalents, TalentInfo, TalentSpells } from "./SpellTooltip";
import { RichDescription, TooltipOwners } from "./TooltipRelations";
import { tooltipContentCopy } from "./tooltipContentCopy";
import { bindingLabel, effectPrefix, inventoryTypeLabel, requiredSkillLabel, subclassLabel } from "./tooltipNames";
import { acquisitionLabel, cleanWowText, formatCastTime, formatDuration, formatPower, rows, safeTooltipText, type Block } from "./tooltipText";
import { spellDescriptionText } from "./tooltipValues";
import "./catalogTooltip.css";

/**
 * In-game tooltip markup shared by the catalog preview dialog (client,
 * DatabaseEntityTooltip) and the entity page (server). No hooks here, so the
 * entity page renders it without shipping this module to the browser.
 */
export function tooltipClassName(entity: CatalogRecord, variant: "dialog" | "page") {
  return `db-wow-tooltip quality-${entity.quality ?? 0} ${variant === "dialog" ? "is-expanded" : "is-detail-page"}`;
}

export function TooltipBody({ entity, lang, iconSymbol = "#ic-gem" }: { entity: CatalogRecord & { resolvedDescription?: string | null }; lang: Lang; iconSymbol?: string }) {
  const tooltip = entity.tooltip;
  if (!tooltip) return null;
  const seenAcquisition = new Set<string>();
  const descriptionMentions = tooltip.blocks.find((block) => String(block.type ?? "") === "description_mentions")?.entries;
  const mentions = rows(descriptionMentions);
  // The same words often come twice (item subtitle and quoted description, "Season 14 Elite"): the first one stays.
  const seenText = new Set<string>();
  const hasStatAmounts = tooltip.blocks.some((block) => String(block.type ?? "") === "stats" && rows(block.entries).some((stat) => stat.value != null && Number.isFinite(Number(stat.value))));
  const source = entity.type === "battle_pet" ? battlePetBlocks(tooltip.blocks, lang)
    : entity.type === "toy" ? toyBlocks(tooltip.blocks, lang) : tooltip.blocks;
  const blocks = source.filter((block) => {
    if (["description", "name_description", "subtext"].includes(String(block.type ?? "")) && typeof block.text === "string" && block.text.trim()) {
      const key = block.text.trim().toLocaleLowerCase();
      if (seenText.has(key)) return false;
      seenText.add(key);
    }
    if (String(block.type ?? "") === "description") {
      const text = String(block.text ?? "");
      if ((entity.type === "spell" || entity.type === "talent") && !text.trim()) return false;
    }
    // The stat amounts are already printed: the names-only line of the variants would repeat them.
    if (String(block.type ?? "") === "item_variants" && hasStatAmounts) return false;
    if (String(block.type ?? "") !== "acquisition") return true;
    // "Crafted with: TK34[DNT]": a source that is a client placeholder is no source for a player.
    if (LIBRARY_INTERNAL_NAME.test(String(block.name ?? ""))) return false;
    const key = `${String(block.source_type ?? "")}:${String(block.name ?? "")}:${String(block.location ?? "")}`;
    if (seenAcquisition.has(key)) return false;
    seenAcquisition.add(key);
    return true;
  });
  // A spell's description is the record's resolved text (numbers of the build) when the catalog has one.
  const described = blocks.findIndex((block) => String(block.type ?? "") === "description" && typeof block.text === "string");
  const shown = described < 0 ? blocks : blocks.map((block, index) => index === described ? { ...block, text: spellDescriptionText(entity, String(block.text)) } : block);
  return (
    <>
      <span className="db-tooltip-icon" aria-hidden="true">
        <ResilientImage src={entity.iconUrl} alt="" fallback={<CatalogGlyph symbol={iconSymbol} className="i" />} />
      </span>
      <div className="db-tooltip-panel">
        <div className="db-tooltip-name" id={`tooltip-name-${entity.id}`}>{entity.name || `${entity.type.replaceAll("_", " ")} #${entity.externalId}`}</div>
        {shown.map((block, index) => (
          <TooltipBlock key={`${String(block.type)}-${index}`} block={block} entityType={entity.type} product={entity.product ?? "wow"} lang={lang} mentions={mentions} />
        ))}
      </div>
    </>
  );
}

function TooltipBlock({ block, entityType, product, lang, mentions }: { block: Block; entityType: string; product: string; lang: Lang; mentions: Block[] }) {
  const wow = isWowProduct(product);
  const copy = tooltipContentCopy[lang];
  const type = String(block.type ?? "");
  if (type === "name") return null;
  if (type === "world_info" && entityType === "map") {
    const captions = recordMapCopy[lang];
    return rows(block.map_pictures).map((picture, index) => {
      const id = Number(picture.ui_map_id);
      const url = String(picture.image_url ?? "");
      if (!url.startsWith("/maps/tiles/")) return null;
      return <figure className={mapStyles.thumbnail} key={id}>
        <img src={url} alt="" loading="lazy" />
        <figcaption>{captions.plans[id] ?? captions.preview(index + 1)}</figcaption>
      </figure>;
    });
  }
  if (type === "achievement_info") return <AchievementTooltip product={product} block={block} lang={lang} />;
  if (type === "item_level") return <div className="db-tooltip-level">
    {copy.itemLevel} {String(block.value ?? "")}
    {Number(block.base_level) > 0 ? <div className="db-tooltip-muted">{copy.baseLevel} {String(block.base_level)}</div> : null}
  </div>;
  if (type === "slot") return <div>{inventoryTypeLabel(Number(block.code), lang)}</div>;
  if (type === "subclass") return <div className="db-tooltip-muted">{subclassLabel(Number(block.class_id), Number(block.subclass_id), lang)}</div>;
  if (type === "binding") return <div>{bindingLabel(Number(block.code), lang)}</div>;
  if (type === "required_level") return <div>{copy.requiresLevel} {String(block.value ?? "")}</div>;
  if (type === "required_skill") return <div>{requiredSkillLabel(Number(block.skill_id), Number(block.rank), lang)}</div>;
  if (type === "required_reputation" && typeof block.name === "string" && copy.reputationRanks[Number(block.rank)]) return <div>{copy.requiresReputation}: {block.name} — {copy.reputationRanks[Number(block.rank)]}</div>;
  if (type === "weapon_speed" && Number(block.seconds) > 0) return <div>{copy.weaponSpeed} {formatNumber(Number(block.seconds), lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>;
  if (type === "weapon_damage" && Number(block.max) > 0) return <WeaponDamage block={block} lang={lang} />;
  if (type === "armor" && Number(block.value) > 0) return <div>{lang === "ru" ? `${tooltipContentCopy.ru.armor}: ${String(block.value)}` : `${String(block.value)} ${tooltipContentCopy.en.armor}`}</div>;
  if (type === "unique" && Number(block.quantity) > 0) return <div>{copy.unique}{Number(block.quantity) > 1 ? ` (${String(block.quantity)})` : ""}</div>;
  if (type === "stack_limit") return <div>{copy.maximumStack}: {String(block.value ?? "")}</div>;
  if (type === "container_slots") return <div>{copy.bagSlots}: {String(block.value ?? "")}</div>;
  if (type === "price") return <TooltipPrice buy={Number(block.buy ?? 0)} sell={Number(block.sell ?? 0)} lang={lang} />;
  if (type === "name_description") { const text = safeTooltipText(block.text, lang); return text ? <div className="db-tooltip-muted">{text}</div> : null; }
  if (type === "item_set") return <div className="db-tooltip-set">{copy.set}: {String(block.name ?? "")}</div>;
  if (type === "limit_category") return <div>{String(block.name ?? "")}{Number(block.quantity ?? 0) > 0 ? ` (${String(block.quantity)})` : ""}</div>;
  if (type === "stats" && Array.isArray(block.entries)) return <TooltipStats entries={block.entries as Block[]} lang={lang} />;
  if (type === "subtext" && typeof block.text === "string") { const text = safeTooltipText(block.text, lang); return text ? <div className="db-tooltip-subtext">{text}</div> : null; }
  if (type === "cast_time") return <div className="db-tooltip-mechanic">{formatCastTime(Number(block.milliseconds), lang)}</div>;
  if (type === "range") return <div className="db-tooltip-mechanic">{String(block.yards ?? "")} {copy.ydRange}</div>;
  if (type === "cooldown") return <div className="db-tooltip-mechanic">{copy.cooldown} {formatDuration(Number(block.milliseconds), lang)}</div>;
  if (type === "duration") return <div className="db-tooltip-mechanic">{copy.duration}: {formatDuration(Number(block.milliseconds), lang)}</div>;
  if (type === "power") return <div className="db-tooltip-mechanic">{formatPower(block, lang)}</div>;
  if (type === "sockets") return <div className="db-tooltip-socket">◇ {copy.hasSocket}</div>;
  if (type === "profession") return <div className="db-tooltip-crafted">{copy.craftedByAProfession}</div>;
  if (type === "acquisition") {
    const label = acquisitionLabel(block, lang);
    return label ? <div className="db-tooltip-acquisition">{label}</div> : null;
  }
  if (type === "spell_owners" && Array.isArray(block.entries)) return <TooltipOwners entries={block.entries as Block[]} lang={lang} />;
  if (type === "spell_talents" && Array.isArray(block.entries)) return <SpellTalents entries={block.entries as Block[]} lang={lang} />;
  if (type === "talent_spells" && Array.isArray(block.entries)) return <TalentSpells product={product} entries={block.entries as Block[]} lang={lang} />;
  if (type === "talent_info") return <TalentInfo block={block} lang={lang} />;
  // Skill line ids, catalogue counts and the first recipes in alphabetical order are no facts for a player:
  // the profession page links to its recipes instead.
  if (type === "profession_info") return null;
  if (type === "recipe_info") return <RecipeInfo block={block} lang={lang} product={product} />;
  if (type === "item_requirements") return <ItemRequirements block={block} lang={lang} />;
  if (type === "item_registry") return <ItemRegistry block={block} lang={lang} />;
  if (type === "item_effect_metadata" && Array.isArray(block.entries)) return <ItemEffectMetadata entries={block.entries as Block[]} lang={lang} />;
  if (type === "item_variants" && Array.isArray(block.entries)) return <ItemVariants entries={block.entries as Block[]} lang={lang} />;
  if (type === "quest_info") return <QuestInfo product={product} block={block} wow={wow} lang={lang} />;
  if (type === "quest_reward_package") return <QuestRewardPackage product={product} block={block} wow={wow} lang={lang} />;
  if (type === "creature_info") return <CreatureInfo product={product} block={block} lang={lang} />;
  if (type === "spell_effects" && Array.isArray(block.entries)) return <SpellEffects entries={block.entries as Block[]} product={product} lang={lang} />;
  if (type === "unique_equipped") return <div>{copy.uniqueEquipped}</div>;
  if (type === "use" || type === "equip") { const text = safeTooltipText(block.text, lang); return text ? <div className="db-tooltip-effect">{text}</div> : null; }
  if (type === "pet_ability") return <div className="db-tooltip-pet-ability">
    <div><strong>{String(block.name)}</strong> · <span className="db-tooltip-muted">{copy.petUnlock(Number(block.level))}</span></div>
    {safeTooltipText(block.text, lang)}
  </div>;
  if (type === "effect") { const text = safeTooltipText(cleanWowText(String(block.text ?? ""), lang), lang); return text ? <div className="db-tooltip-effect">{effectPrefix(Number(block.trigger), lang)}{text}</div> : null; }
  if (type === "description" && typeof block.text === "string") {
    const text = safeTooltipText(block.text, lang);
    if (!text) return null;
    return (entityType === "recipe" && mentions.length > 0) || entityType === "spell" || entityType === "talent" || entityType === "pvp_talent"
      ? <RichDescription product={product} text={text} mentions={mentions} lang={lang} />
      : <div className="db-tooltip-description">“{text}”</div>;
  }
  return null;
}
