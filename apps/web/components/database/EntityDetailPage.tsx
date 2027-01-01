import { isNpcEquipment } from "@/lib/library/internalName";
import { isReputationActivity } from "@/lib/library/skillLines";
import { gameIdLabel } from "@/lib/library/gameId";
import { libraryEditions } from "@/lib/library/product";
import { LocaleQuerySignal } from "@/components/platform/locale/useLocaleQuery";
import { isKeystoneGuide } from "@/lib/library/journalGuide";
import { recordName } from "./CatalogRecordRow";
import { RecordSearch } from "./RecordSearch";
import { catalogLocaleView } from "@/lib/catalogLocale";
import { Suspense, type CSSProperties, type ReactNode } from "react";
import { RecordMap } from "./RecordMap";
import { pictureTiles } from "@gildra/farsight/tiles";
import { PictureTiles } from "@/components/wow/worldMap/ui/PictureTiles";
import { recordMaps } from "@/lib/library/recordMaps";
import { worldMapPages, worldMapRecords } from "@/lib/wow/worldMap/data.server";
import { AtlasFrame, AtlasHero, AtlasLinkButton, AtlasWorkbench } from "@/components/atlas";
import { PageShell } from "@/components/layout/PageShell";
import { ResilientImage } from "@/components/media/ResilientImage";
import { CatalogGlyph } from "@/components/database/CatalogGlyph";
import { RecordIcon } from "@/components/database/CatalogRecordRow";
import { RecordSections, RecordSectionsSkeleton } from "@/components/database/RecordSections";
import { cleanWowText, safeTooltipText } from "./tooltipText";
import { relationGroups } from "./recordSections";
import { recordFacts } from "@/components/database/recordFacts";
import { TooltipBody, tooltipClassName } from "@/components/database/TooltipContent";
import { itemQualityColors } from "@/lib/atlas/dataPalette";
import { withVariantQuality } from "@/lib/library/recordQuality";
import { entityTypeLabel } from "@/lib/platform/catalog/entityTypeLabel";
import { entityDetailCopy } from "@/components/database/entityDetailCopy";
import { withCatalogIcon } from "@/lib/games/wow/assets";
import { getCatalogPage, type CatalogEntityType, type CatalogRelationship, type GameEntity } from "@/lib/api/client";
import { UNRESOLVED_TEMPLATE } from "./tooltipValues";
import { cleanGameText } from "@/components/database/gameMarkup";
import type { Lang } from "@/lib/i18n";
import styles from "./entityDetail.module.css";
import { AtlasShareButton } from "@gildra/atlas-ui/AtlasShareButton";

type Props = { entity: GameEntity; entityType?: CatalogEntityType; relationships: CatalogRelationship[]; lang: Lang;
  /** The record's library dataset; without it the record is one of the types that have no dataset ("records"). */
  libraryDataset?: { slug: string; name: string };
  /** 3D model of the record (library mounts and transmog sets). */
  model?: ReactNode;
  /** Canonical address of the record (the hero trail carries the BreadcrumbList). */
  canonicalPath?: string };

/**
 * The record endpoint names the icon but carries no media URL; the summary of
 * the same record has it. One indexed ID lookup (cached like the page) fills
 * the hero and tooltip icon; without a cached copy the game's own file of that
 * name stands in, and a record that names no icon keeps the type glyph.
 */
async function withSummaryIcon(entity: GameEntity, lang: Lang): Promise<GameEntity> {
  // Instances name no icon on the record, but their summary carries the Adventure Guide button.
  if (entity.iconUrl || (!entity.iconName && entity.type !== "instance")) return entity;
  try {
    const page = await getCatalogPage({ externalIds: [entity.externalId], type: entity.type, product: entity.product, locale: lang === "ru" ? "ru_RU" : "en_US", limit: 100, timeoutMs: 4000 });
    const iconUrl = page.data.find((record) => record.id === entity.id)?.iconUrl;
    return iconUrl ? { ...entity, iconUrl } : withCatalogIcon(entity);
  } catch {
    return withCatalogIcon(entity);
  }
}

/** A picture of the record: the instance's scene, the creature's portrait. */
function recordArt(entity: GameEntity): { kind: "tile" | "zoom"; url: string } | undefined {
  const kinds: Record<string, "tile" | "zoom"> = { instance: "tile", creature: "zoom" };
  const kind = kinds[entity.type];
  const media = kind ? entity.media?.find((entry) => entry.kind === kind && entry.url && entry.cacheStatus !== "blocked" && entry.cacheStatus !== "failed") : undefined;
  return media && kind ? { kind, url: media.url } : undefined;
}

/** Quality of an item: the record's own, or that of its base variant. */
function itemQuality(entity: GameEntity) {
  const variants = (entity.tooltip?.blocks ?? []).find((entry) => String(entry.type ?? "") === "item_variants")?.entries;
  const base = Array.isArray(variants) ? (variants as Record<string, unknown>[]).find((variant) => variant.key === "base") ?? (variants[0] as Record<string, unknown> | undefined) : undefined;
  const quality = typeof entity.quality === "number" ? entity.quality : typeof base?.quality === "number" ? base.quality : undefined;
  return quality !== undefined && quality in itemQualityColors ? quality as keyof typeof itemQualityColors : undefined;
}

/**
 * Library record page: one label line (quality in its colour · slot · type), the icon and the name;
 * then what the record is — its picture, the in-game tooltip or, without one, the facts — in the rail,
 * and everything around it (3D model, loot, bosses, sources, uses, neighbouring records) beside it.
 * Build, completeness and the raw record are not shown. Server-only: no tooltip code ships to the browser.
 */
export async function EntityDetailPage({ entity: sourceEntity, entityType, relationships, lang, libraryDataset, model }: Props) {
  // An English-only record keeps its English name on the Russian page (game names stay English) instead of "Spell #id".
  const englishName = sourceEntity.name;
  const entity = await withSummaryIcon(catalogLocaleView(sourceEntity, lang), lang);
  const copy = entityDetailCopy[lang];
  const prefix = lang === "ru" ? "/ru" : "";
  const rawDescription = cleanGameText(entity.description, lang);
  const unresolvedDescription = UNRESOLVED_TEMPLATE.test(rawDescription);
  // Blizzard placeholders such as $s1 or $@spelldesc never reach the public UI.
  const description = unresolvedDescription ? "" : rawDescription;
  const guide = isKeystoneGuide(entity);
  const typeLabel = isReputationActivity(entity) ? copy.activity : guide ? copy.keystoneGuide : entityTypeLabel(entity.type, lang, entityType?.label);
  const displayName = entity.name || englishName || `${typeLabel} #${entity.externalId}`;
  const productQuery = entity.product === "wow" ? "" : `?product=${encodeURIComponent(entity.product)}`;
  const iconSymbol = entityType?.iconSymbol ?? "#ic-gem";
  const breadcrumbs = [
    { label: copy.library, href: `${prefix}/library${productQuery}` },
    guide ? { label: copy.keystoneGuide, href: `${prefix}/library/encounters#keystone-guide` } :
    libraryDataset ? { label: libraryDataset.name, href: `${prefix}/library/${encodeURIComponent(libraryDataset.slug)}${productQuery}` } : { label: entityType?.label ?? typeLabel },
    { label: displayName },
  ];
  const quality = itemQuality(entity);
  const qualityColour = quality !== undefined ? itemQualityColors[quality] : undefined;
  const heroStyle = qualityColour ? { "--record-quality": qualityColour.frame, "--record-quality-text": qualityColour.text } as CSSProperties : undefined;
  const facts = recordFacts(entity, lang);
  const fact = (key: string) => facts.find((entry) => entry.key === key)?.value;
  // A tooltip with nothing but the name (item sets, some NPCs) adds nothing to the hero: the page goes without it.
  const isMap = entity.type === "map";
  const world = entity.tooltip?.blocks?.find(block => block.type === "world_info");
  const maps = isMap && entity.product === "wow" && world ? recordMaps(world.ui_map_ids, worldMapRecords(), worldMapPages(), lang) : [];
  const tooltipBlocks = (entity.tooltip?.blocks ?? []).filter((block) => !["name", "provenance"].includes(String(block.type ?? "")) && !((isMap || entity.type === "faction") && block.type === "world_info"));
  // Art of the record (an instance's Adventure Guide scene, a creature's portrait) opens the rail when there
  // is no 3D model. A tooltip that would only repeat the description or the creature type then goes:
  // the description is on the page, the type stands in the label line.
  const art = model ? undefined : recordArt(entity);
  const plainTooltip = tooltipBlocks.every((block) => String(block.type ?? "") === "description"
    || (String(block.type ?? "") === "creature_info" && ![block.roles, block.locations, block.loot_tables].some((list) => Array.isArray(list) && list.length) && !block.creature_family));
  // Move the acquisition line next to the mount's source item on the detail page only.
  const source = entity.type === "mount" && relationGroups(relationships).some(group => group.key === "outgoing:obtained_from")
    ? tooltipBlocks.find(block => block.type === "collection_info")?.source_text : undefined;
  const mountSource = typeof source === "string" ? safeTooltipText(cleanWowText(source, lang), lang) : "";
  const tooltip = mountSource && entity.tooltip
    ? { ...entity.tooltip, blocks: entity.tooltip.blocks.filter(block => block.type !== "effect" || block.text !== source) }
    : entity.tooltip;
  const tooltipEntity = tooltip && tooltipBlocks.length && !(art && plainTooltip) ? withVariantQuality({ ...entity, tooltip, name: displayName }) : null;
  const heroDescription = description || (art && plainTooltip ? cleanGameText(String(tooltipBlocks.find((block) => String(block.type ?? "") === "description")?.text ?? ""), lang) : "");
  // The label line: quality in its colour, slot and armour/weapon type; without a slot the record's type closes it.
  const creature = (entity.tooltip?.blocks ?? []).find((block) => String(block.type ?? "") === "creature_info");
  // A creature's type ("Elemental") joins it when no tooltip on the page says it.
  const creatureType = !tooltipEntity && typeof creature?.creature_type === "string" && creature.creature_type.trim() ? creature.creature_type.trim() : undefined;
  const englishFallback = lang === "ru" && entity.type === "achievement" && entity.localeFallback && entity.resolvedLocale === "en_US";
  const gameId = ["spell", "creature", "item"].includes(entity.type) ? gameIdLabel(entity.externalId) : undefined;
  const npcEquipment = entity.type === "item" && isNpcEquipment(displayName);
  const labelParts = [npcEquipment ? copy.npcEquipment : undefined, englishFallback ? copy.englishOriginal : undefined, fact("slot"), fact("subclass"), fact("slot") ? undefined : typeLabel, creatureType, gameId].filter(Boolean) as string[];
  const label = (
    <span className={styles.label}>
      {libraryEditions[entity.product] ? <span>{libraryEditions[entity.product]}</span> : null}
      {qualityColour && quality !== undefined ? <span className={styles.qualityValue} style={heroStyle}>{copy.qualityNames[quality]}</span> : null}
      {labelParts.map((part) => <span key={part}>{part}</span>)}
    </span>
  );
  // Every fact is read from the tooltip's own blocks: with the tooltip on the page the list would only repeat it.
  // Without one the list keeps what the label line does not say (slot and type stand there).
  const listed = tooltipEntity ? [] : facts.filter((entry) => entry.key !== "slot" && entry.key !== "subclass");
  // The tooltip already carries the description; the page repeats it only when there is no tooltip.
  const text = !tooltipEntity && !UNRESOLVED_TEMPLATE.test(heroDescription) ? heroDescription.trim() : "";
  const long = text.length > 180;

  const rail = art || tooltipEntity || listed.length || isMap ? <>
    {isMap && !maps.length ? <p className={styles.text}>{copy.mapMissing}</p> : null}
    {maps.map(({ id, name, art, href }, index) => (
      <figure key={id} className={styles.art} data-answer>
        <RecordMap id={id} name={name} art={art} lang={lang}>
          <PictureTiles tiles={pictureTiles(art, id, 480)} loading={index ? "lazy" : "eager"} />
        </RecordMap>
        {href ? <figcaption><AtlasLinkButton href={href} prefetch={false}>{copy.mapOpen}</AtlasLinkButton></figcaption> : null}
      </figure>
    ))}
    {art ? (
      // A picture that fails to load keeps its stage (the record's glyph on the sunken ground), never a collapsed frame.
      <figure className={styles.art} data-art={art.kind} aria-label={copy.artLabel(displayName)}>
        <ResilientImage src={art.url} alt="" width={art.kind === "tile" ? 600 : 480} height={art.kind === "tile" ? 300 : 480} fetchPriority="high"
          fallback={<span className={styles.artStage}><CatalogGlyph symbol={iconSymbol} className={styles.glyph} /></span>} />
      </figure>
    ) : null}
    {tooltipEntity ? (
      <div data-answer className={styles.tooltipPlaque} style={heroStyle}>
        <div data-atlas-scope className={tooltipClassName(tooltipEntity, "page")} role="region" aria-labelledby={`tooltip-name-${entity.id}`}>
          <TooltipBody entity={tooltipEntity} lang={lang} iconSymbol={iconSymbol} />
        </div>
      </div>
    ) : null}
    {listed.length ? (
      <dl className={styles.facts} aria-label={copy.factsLabel}>
        {listed.map((entry) => <div key={entry.key}><dt>{entry.label}</dt><dd>{entry.value}</dd></div>)}
      </dl>
    ) : null}
  </> : null;

  const main = <>
    {unresolvedDescription && !tooltipEntity ? <p className={styles.warning} role="status">{copy.unresolved}</p> : null}
    {long ? <p lang={englishFallback ? "en" : undefined} className={styles.text}>{text}</p> : null}
    {model ? <figure className={styles.model} aria-label={copy.modelLabel(displayName)}>{model}</figure> : null}
    {/* Loot tables, boss lists and sources read more records: they stream in after the hero. */}
    <Suspense fallback={<RecordSectionsSkeleton />}>
      <RecordSections entity={entity} relationships={relationships} lang={lang} mountSource={mountSource}
        dataset={libraryDataset ? { ...libraryDataset, href: `${prefix}/library/${encodeURIComponent(libraryDataset.slug)}${productQuery}` } : undefined} />
    </Suspense>
  </>;

  const heading = (
    <AtlasHero
      breadcrumbs={breadcrumbs}
      breadcrumbsLabel={copy.breadcrumbsLabel}
      className={styles.hero}
      toolbar={<span className={styles.share}><AtlasShareButton title={displayName} locale={lang === "ru" ? "ru" : "en"} /></span>}
      eyebrow={label}
      title={(
        <span className={styles.heroTitle} style={heroStyle} data-quality={qualityColour ? quality : undefined}>
          <RecordIcon url={entity.iconUrl} symbol={iconSymbol} size={56} />
          <span className={styles.heroName} data-long={displayName.length > 34 || undefined}>{recordName(displayName)}</span>
        </span>
      )}
      lede={text && !long ? (englishFallback ? <span lang="en">{text}</span> : text) : undefined}
    />
  );

  return (
    <PageShell lang={lang} frame>
      <AtlasFrame lang={lang} scene="archiveDeep" dataAttributes={{ "data-database-entity": true }}>
        <LocaleQuerySignal key={entity.product} />
        {libraryDataset ? (
          <div className={styles.detailGrid}>
            <div className={styles.summary}>
              {heading}
              {rail}
              <RecordSearch lang={lang} section={guide ? copy.keystoneGuide : libraryDataset.name}
                placeholder={libraryDataset.slug === "transmog-sets" ? copy.setSearch : undefined}
                action={`${prefix}/library/${encodeURIComponent(libraryDataset.slug)}`} product={entity.product} />
            </div>
            <div className={styles.content}>{main}</div>
          </div>
        ) : <>
          {heading}
          {rail ? <AtlasWorkbench className={styles.record} width={380} rail={rail}>{main}</AtlasWorkbench> : <div className={styles.record}>{main}</div>}
        </>}
      </AtlasFrame>
    </PageShell>
  );
}
