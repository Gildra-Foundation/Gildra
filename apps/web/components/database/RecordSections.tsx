import { isReputationActivity, relevantSkillLink } from "@/lib/library/skillLines";
import { professionName } from "@/lib/library/professionNames";
import { recipeItemNames } from "@/lib/library/crafting";
import "server-only";
import { isKeystoneGuide } from "@/lib/library/journalGuide";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { AtlasDisclosure } from "@/components/atlas";
import { TYPE_SYMBOLS } from "@/components/database/typeSymbols";
import { CatalogRecordList, CatalogRecordRow, RecordIcon } from "@/components/database/CatalogRecordRow";
import { recordFacts } from "@/components/database/recordFacts";
import { entityDetailCopy, relationTitle, relationshipAttributes } from "@/components/database/entityDetailCopy";
import {
  bossNeighbours, encounterInstance, instanceBosses, itemLevelCell, lootLookups, lootRows, mapLimit, mountAchievementName, relationGroups, sameName,
  type LootFacts, type LootRow, type RelatedRecord, type Relationship,
} from "@/components/database/recordSections";
import { LibraryHoverPreview } from "@/components/library/LibraryHoverPreview";
import { libraryCardCopy } from "@/components/library/libraryCardCopy";
import { RecordTable } from "@/components/library/RecordTable";
import { libraryRecordViews, mergeLibraryRows, type LibraryRecordView } from "@/components/library/libraryRecordView";
import { getCatalogCategories, getCatalogEntity, getCatalogPage, getCatalogRelationships, type GameEntity } from "@/lib/api/client";
import { catalogLocaleView } from "@/lib/catalogLocale";
import { withCatalogIcon } from "@/lib/games/wow/assets";
import { encountersNamed } from "@/lib/library/encounterNames";
import { withVariantQuality } from "@/lib/library/recordQuality";
import { inventoryTypeName } from "@/components/database/inventoryTypes";
import { libraryRecordPath } from "@/lib/library/recordPath";
import { entityTypeLabel } from "@/lib/platform/catalog/entityTypeLabel";
import type { Lang } from "@/lib/i18n";
import sections from "./recordSections.module.css";

type Props = { entity: GameEntity; relationships: Relationship[]; lang: Lang; mountSource?: string;
  /** The record's dataset: its neighbouring records close the page. */
  dataset?: { slug: string; name: string; href: string } };

const ROOT_ID = "record-related";
const PROFESSION_SAMPLE = 12;
/** Rows of a group shown at once; the rest open under them (they are in the HTML all the same). */
const GROUP_ROWS = 12;
const NEIGHBOURS = 12;
const locale = (lang: Lang) => (lang === "ru" ? "ru_RU" as const : "en_US" as const);
const shownName = (lang: Lang, record: RelatedRecord) => catalogLocaleView({ ...record, name: record.name ?? "" }, lang).name || record.name || `${entityTypeLabel(record.type, lang)} #${record.externalId}`;

/** Rows a player cannot tell apart (one name, one line of facts) stand once: a set or an item stored per season. */
function distinctBy<T>(rows: T[], look: (row: T) => string) {
  const seen = new Set<string>();
  return rows.filter((row) => !seen.has(look(row)) && Boolean(seen.add(look(row))));
}

/** Relationships of another record (cached like the page); a failed read is an empty list. */
async function relationsOf(id: string, lang: Lang): Promise<Relationship[]> {
  return getCatalogRelationships(id, locale(lang), 100).then((rows) => rows as Relationship[]).catch(() => []);
}

/**
 * Facts of the loot items: item level, quality and slot from one summary read
 * of all items, then the full record of each row that still lacks quality or
 * slot (bounded, a few at a time, short timeout — a slow read leaves the cell empty).
 */
async function lootFacts(relationships: Relationship[], lang: Lang, product: string) {
  const items = relationships.filter((entry) => entry.direction === "incoming" && entry.relation === "obtained_from" && entry.entity.type === "item");
  const facts = new Map<string, LootFacts>();
  if (!items.length) return facts;
  const externalIds = Array.from(new Set(items.map((entry) => entry.entity.externalId))).slice(0, 100);
  const summaries = await getCatalogPage({ externalIds, type: "item", product, locale: locale(lang), limit: 100, timeoutMs: 4000 }).then((page) => page.data).catch(() => []);
  for (const summary of summaries) {
    const slot = summary.highlights?.find((entry) => entry.key === "inventory_type")?.value ?? inventoryTypeName((summary as { inventoryType?: string }).inventoryType, lang);
    facts.set(summary.id, { ...(summary.itemLevel ? { itemLevel: summary.itemLevel } : {}), ...(typeof summary.quality === "number" ? { quality: summary.quality } : {}), ...(slot ? { slot } : {}) });
  }
  const draft = lootRows(items, facts);
  const records = await mapLimit(lootLookups(draft), 8, (id) => getCatalogEntity(id, locale(lang), "", false, AbortSignal.timeout(4000)));
  for (const record of records) {
    if (!record) continue;
    const view = withVariantQuality(catalogLocaleView(record, lang));
    const fact = (key: string) => recordFacts(view, lang).find((entry) => entry.key === key)?.value;
    const slotCode = Number(view.tooltip?.blocks.find((block) => String(block.type ?? "") === "slot")?.code);
    const level = Number(fact("itemLevel"));
    facts.set(record.id, {
      ...facts.get(record.id),
      ...(typeof view.quality === "number" ? { quality: view.quality } : {}),
      ...(level > 0 ? { itemLevel: level } : {}),
      ...(slotCode > 0 ? { slotCode, slot: fact("slot") } : {}),
      ...(fact("subclass") ? { kind: fact("subclass") } : {}),
    });
  }
  return facts;
}

/** Where a related boss stands: its instance's name, read from the boss's own relationships. */
async function bossInstances(bosses: RelatedRecord[], lang: Lang) {
  const instances = await mapLimit(bosses.slice(0, 4), 4, async (boss) => encounterInstance(await relationsOf(boss.id, lang)));
  return new Map(bosses.slice(0, 4).map((boss, index) => [boss.id, instances[index]] as const));
}

/** Boss encounters that carry the creature's exact name (the NPC "Ragnaros" and the boss "Ragnaros"). */
async function namesakeBosses(entity: GameEntity, lang: Lang): Promise<RelatedRecord[]> {
  if (!entity.name) return [];
  return (await encountersNamed(entity.name, locale(lang), entity.product)).slice(0, 4).map((record) => withCatalogIcon(record, entity.product)) as RelatedRecord[];
}

/**
 * Records the game numbered next to this one: things added together (the items of one set, the quests of
 * one chain, the mounts of one patch) carry neighbouring ids. For sparse ID ranges, complete the list from the open dataset.
 */
async function neighbourRecords(entity: GameEntity, lang: Lang, known: Set<string>, dataset: string) {
  const distance = (id: number) => Math.abs(id - entity.externalId);
  const externalIds = Array.from({ length: 81 }, (_, index) => entity.externalId - 40 + index).filter((id) => id > 0 && id !== entity.externalId);
  const page = await getCatalogPage({ externalIds, type: entity.type, product: entity.product, locale: locale(lang), limit: 100, timeoutMs: 4000 }).catch(() => null);
  const eligible = (record: RelatedRecord) => !isReputationActivity(record) && record.id !== entity.id && !known.has(record.id) && record.name !== entity.name
    && isKeystoneGuide(record) === isKeystoneGuide(entity);
  const near = (page?.data ?? []).filter(eligible)
    .sort((left, right) => distance(left.externalId) - distance(right.externalId));
  const distinct = (rows: LibraryRecordView[]) => distinctBy(rows, (view) => JSON.stringify([view.name, view.slot, view.itemLevel, view.quality, view.type === "item" ? "" : view.description]));
  const views = distinct(libraryRecordViews(near, lang, entity.product));
  if (!page || isKeystoneGuide(entity) || views.length >= NEIGHBOURS || known.size >= NEIGHBOURS) return views.slice(0, NEIGHBOURS);
  const extra = await getCatalogPage({ dataset, product: entity.product, locale: locale(lang), limit: 24, timeoutMs: 2000 }).catch(() => null);
  const other = (extra?.data ?? []).filter(eligible);
  return distinct(mergeLibraryRows(views, libraryRecordViews(other, lang, entity.product))).slice(0, NEIGHBOURS);
}

/** /library/recipes filtered by the profession, when the recipe list has that profession as a filter. */
async function professionRecipesHref(entity: GameEntity, lang: Lang) {
  const categories = await getCatalogCategories(locale(lang), "recipe", entity.product).catch(() => []);
  const category = categories.find((entry) => entry.facet === "profession" && entry.count > 0 && sameName(professionName(entry.name), entity.name));
  if (!category) return undefined;
  const query = new URLSearchParams({ facet: category.path });
  if (entity.product !== "wow") query.set("product", entity.product);
  return `${lang === "ru" ? "/ru" : ""}/library/recipes?${query}`;
}

/**
 * Related records of a library record page, laid out by what the record is:
 * a boss gets its loot table (icons, quality colours, slot, type, item levels)
 * and the bosses before and after it; an instance its bosses in order; an item
 * its source with the boss's instance; an NPC the boss of the same name; a
 * profession a link to all its recipes. The rest are the related groups and,
 * last, the records numbered next to this one. Rendered inside a Suspense boundary: the hero paints before these reads end.
 */
export async function RecordSections({ entity, relationships: related, lang, dataset, mountSource = "" }: Props) {
  // Related records carry no edition of their own: they stand in the edition of the page's record.
  const href = (record: RelatedRecord) => libraryRecordPath(lang, record.type, record.id, record.slug || record.externalId, entity.product);
  const activity = isReputationActivity(entity);
  const relationships = related.filter(entry => relevantSkillLink(entity, entry.entity)).map((entry) => ({ ...entry, entity: withCatalogIcon(entry.entity, entity.product) }));
  const copy = entityDetailCopy[lang];
  const short = lang === "ru" ? "ru" : "en";
  let groups = relationGroups(relationships);

  const guide = isKeystoneGuide(entity);
  const instance = entity.type === "encounter" && !guide ? encounterInstance(relationships) : undefined;
  const achievement = mountAchievementName(mountSource);
  const [loot, instanceRelations, sourceInstances, namesakes, recipesHref, sourceRecord, neighbours] = await Promise.all([
    entity.type === "encounter" && !guide ? lootFacts(relationships, lang, entity.product).then((facts) => lootRows(relationships, facts)) : Promise.resolve([] as LootRow[]),
    instance ? relationsOf(instance.id, lang) : Promise.resolve([] as Relationship[]),
    entity.type === "item"
      ? bossInstances(groups.find((group) => group.key === "outgoing:obtained_from")?.entries.map((entry) => entry.entity).filter((record) => record.type === "encounter") ?? [], lang)
      : Promise.resolve(new Map<string, RelatedRecord | undefined>()),
    entity.type === "creature" ? namesakeBosses(entity, lang) : Promise.resolve([] as RelatedRecord[]),
    entity.type === "profession" && !activity ? professionRecipesHref(entity, lang) : Promise.resolve(undefined),
    achievement ? getCatalogPage({ locale: locale(lang), product: entity.product, dataset: "achievements", query: achievement, limit: 8, timeoutMs: 3000 })
      .then(page => page.data.find(record => sameName(record.name, achievement))).catch(() => undefined) : undefined,
    // Keep instance navigation for bosses. An encounter with no steps still needs a way back into the catalog.
    dataset && !activity && !["class", "specialization"].includes(entity.type) && (entity.type !== "encounter" || relationships.length < 3)
      ? neighbourRecords(entity, lang, new Set(relationships.map((entry) => entry.entity.id)), dataset.slug)
      : Promise.resolve([]),
  ]);
  const namesakeInstances = namesakes.length ? await bossInstances(namesakes, lang) : new Map<string, RelatedRecord | undefined>();

  const steps = bossNeighbours(instanceRelations, entity.id);
  const bosses = entity.type === "instance" ? instanceBosses(relationships) : [];
  // What the dedicated sections show is not repeated as a group.
  if (loot.length) groups = groups.filter((group) => group.key !== "incoming:obtained_from");
  if (instance) groups = groups.filter((group) => group.key !== "outgoing:belongs_to");
  if (bosses.length) groups = groups.filter((group) => group.key !== "incoming:belongs_to");

  const materials = recipeItemNames(entity.tooltip?.blocks);
  const row = (record: RelatedRecord, options: { mixed?: boolean; meta?: string[]; typeLabel?: string } = {}) => (
    <CatalogRecordRow
      key={record.id}
      href={href(record)}
      name={materials.get(record.id) ?? shownName(lang, record)}
      typeLabel={options.typeLabel ?? (options.mixed ? entityTypeLabel(record.type, lang) : undefined)}
      iconUrl={record.iconUrl}
      iconSymbol={TYPE_SYMBOLS[record.type]}
      quality={record.quality}
      meta={options.meta}
      previewId={record.id}
    />
  );

  const bossNav = instance ? (
    <nav className={sections.bossNav} aria-label={copy.bossNav}>
      {steps.previous ? (
        <Link className={sections.bossStep} href={href(steps.previous)} prefetch={false} rel="prev">
          <ArrowLeft aria-hidden="true" /><span><small>{copy.previousBoss}</small>{shownName(lang, steps.previous)}</span>
        </Link>
      ) : null}
      <Link className={sections.bossHome} href={href(instance)} prefetch={false}>
        <RecordIcon url={instance.iconUrl} symbol={TYPE_SYMBOLS.instance} size={32} />{shownName(lang, instance)}
      </Link>
      {steps.next ? (
        <Link className={`${sections.bossStep} ${sections.bossNext}`} href={href(steps.next)} prefetch={false} rel="next">
          <span><small>{copy.nextBoss}</small>{shownName(lang, steps.next)}</span><ArrowRight aria-hidden="true" />
        </Link>
      ) : null}
    </nav>
  ) : null;

  const lootColumns = (["slot", "kind", "itemLevel"] as const).filter((column) => loot.some((entry) => (column === "itemLevel" ? entry.itemLevels.length : entry[column])));
  const lootTable = loot.length ? (
    <Section id="record-loot" title={copy.loot}>
      <RecordTable nameLabel={copy.columns.item} columns={lootColumns.map((key) => ({ key, label: copy.columns[key], numeric: key === "itemLevel" }))} iconSymbol={TYPE_SYMBOLS.item}
        rows={loot.map((entry) => ({ id: entry.id, href: href(entry), name: shownName(lang, entry), iconUrl: entry.iconUrl, quality: entry.quality,
          facts: { slot: entry.slot, kind: entry.kind, itemLevel: itemLevelCell(entry.itemLevels) } }))} />
    </Section>
  ) : null;

  const bossList = bosses.length ? (
    <Section id="record-bosses" title={copy.bosses}>
      <ol className={sections.bossList}>
        {bosses.map(({ entity: boss }) => (
          <li key={boss.id} data-hover-preview={boss.id} data-hover-icon={boss.iconUrl || undefined}>
            <Link href={href(boss)} prefetch={false}><RecordIcon url={boss.iconUrl} symbol={TYPE_SYMBOLS.encounter} />{shownName(lang, boss)}</Link>
          </li>
        ))}
      </ol>
    </Section>
  ) : null;

  const namesakeList = namesakes.length ? (
    <Section id="record-boss" title={namesakes.length > 1 ? copy.bosses : copy.bossEncounter}>
      <CatalogRecordList>
        {namesakes.map((boss) => {
          const home = namesakeInstances.get(boss.id);
          return row(boss, { meta: home ? [shownName(lang, home)] : undefined });
        })}
      </CatalogRecordList>
    </Section>
  ) : null;

  const relationLists = groups.map(({ key, direction, relation, entries: all }) => {
    // A profession teaches hundreds of recipes: a short sample, and the link opens the filtered list of all of them.
    const activityTitle = activity ? copy.activityActions : all.every(entry => isReputationActivity(entry.entity)) ? copy.activity : undefined;
    const sampled = recipesHref !== undefined && key === "outgoing:teaches";
    const entries = sampled ? all.slice(0, PROFESSION_SAMPLE) : all;
    // One type in the whole group (ten items of a boss): the type would repeat on every row.
    const mixed = entity.type === "mount" || entries.some((entry) => entry.entity.type !== entries[0].entity.type);
    const rows = distinctBy(entries.map(({ entity: related, attributes }) => {
      const home = sourceInstances.get(related.id);
      return { related, meta: [...(home ? [shownName(lang, home)] : []), ...relationshipAttributes(attributes, short, copy)] };
    }), ({ related, meta }) => JSON.stringify([related.type, shownName(lang, related), related.quality, meta]))
      .map(({ related, meta }) => row(related, { mixed, meta }));
    // One or two rows over the limit are not worth a button.
    const folded = rows.length > GROUP_ROWS + 2 ? rows.slice(GROUP_ROWS) : [];
    return (
      <Section key={key} id={`record-${key.replace(/\W/g, "-")}`} title={activityTitle ?? (entries.every(entry => isKeystoneGuide(entry.entity)) ? copy.keystoneGuide : relationTitle(direction, relation, short))}
        more={sampled && recipesHref ? { href: recipesHref, label: copy.allRecipes(shownName(lang, entity as RelatedRecord)) } : undefined}>
        {key === "outgoing:obtained_from" && mountSource ? (
          sourceRecord ? <Link className={sections.mountSource} prefetch={false} href={href(sourceRecord)}>{mountSource}</Link>
            : <p className={sections.mountSource}>{mountSource}</p>
        ) : null}
        <CatalogRecordList>{folded.length ? rows.slice(0, GROUP_ROWS) : rows}</CatalogRecordList>
        {folded.length ? <AtlasDisclosure className={sections.rest} summary={copy.showAll(folded.length)}><CatalogRecordList>{folded}</CatalogRecordList></AtlasDisclosure> : null}
      </Section>
    );
  });

  const neighbourList = neighbours.length && dataset ? (
    <Section id="record-more" title={<Link href={guide ? `${dataset.href}#keystone-guide` : dataset.href} prefetch={false}>{guide ? copy.keystoneGuide : copy.more(dataset.name)}<ArrowRight aria-hidden="true" /></Link>}>
      <CatalogRecordList>
        {neighbours.map((view) => (
          <CatalogRecordRow key={view.id} href={view.href} name={view.name} iconUrl={view.iconUrl} iconSymbol={TYPE_SYMBOLS[view.type]} quality={view.quality}
            meta={[view.slot, view.itemLevel && view.itemLevel > 1 ? libraryCardCopy[short].levelShort(view.itemLevel) : undefined]} description={view.type === "item" ? undefined : view.description} previewId={view.id} />
        ))}
      </CatalogRecordList>
    </Section>
  ) : null;

  if (!bossNav && !lootTable && !bossList && !namesakeList && !relationLists.length && !neighbourList) return null;
  return (
    <div id={ROOT_ID} className={sections.sections}>
      {bossNav}
      {steps.versions.length > 1 && <div className={sections.bossNav}>
        {steps.versions.map(version => version.id === entity.id
          ? <span key={version.id} className={sections.bossStep} aria-current="page">{copy.encounterVersion(version.externalId)}</span>
          : <Link key={version.id} className={sections.bossStep} href={href(version)} prefetch={false}>{copy.encounterVersion(version.externalId)}</Link>)}
      </div>}
      {lootTable}
      {bossList}
      {namesakeList}
      {relationLists}
      {neighbourList}
      <LibraryHoverPreview rootId={ROOT_ID} lang={short} loadingLabel={libraryCardCopy[short].hoverLoading} />
    </div>
  );
}

function Section({ id, title, more, children }: { id: string; title: ReactNode; more?: { href: string; label: string }; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <div className={sections.head}>
        <h2 id={id}>{title}</h2>
        {more ? <Link href={more.href} prefetch={false}>{more.label}<ArrowRight aria-hidden="true" /></Link> : null}
      </div>
      {children}
    </section>
  );
}

/** Placeholder of the related records while they load: the heading and a few empty rows, no text. */
export function RecordSectionsSkeleton() {
  return (
    <div className={sections.skeleton} aria-hidden="true">
      <span className={sections.skeletonTitle} />
      {Array.from({ length: 4 }, (_, index) => <span key={index} className={sections.skeletonRow} />)}
    </div>
  );
}
