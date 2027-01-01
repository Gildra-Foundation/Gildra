import { DungeonQuests } from "../DungeonQuests";
import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RecordSearch } from "@/components/database/RecordSearch";
import { AtlasLinkButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasFillGrid } from "@gildra/atlas-ui/AtlasFillGrid";
import { AtlasPanel } from "@gildra/atlas-ui/AtlasPanel";
import { AtlasTable } from "@gildra/atlas-ui/AtlasTable";
import { AtlasSection } from "@/components/atlas";
import { CatalogGlyph } from "@/components/database/CatalogGlyph";
import detail from "@/components/database/entityDetail.module.css";
import { libraryCardCopy } from "@/components/library/libraryCardCopy";
import { ResilientImage } from "@/components/media/ResilientImage";
import { itemQualityColors } from "@/lib/atlas/dataPalette";
import { recordIcon } from "@/lib/forever/database/recordIcon";
import { FOREVER_TYPES, foreverRecordPath, isForeverType, type ForeverLocale, type ForeverRecord, type ForeverRelation, type ForeverSummary, type ForeverType } from "@/lib/forever/database/contract";
import { questRecipientMention } from "@/lib/forever/database/questRecipient";
import { withRussianEffects } from "@/lib/forever/database/effects";
import { foreverRecord, foreverSearch, foreverTotals, libraryNeighbors, questRowNotes, type ForeverQuery } from "@/lib/forever/database/server";
import { talentRanks } from "@/lib/forever/talents/data";
import { spellRank, spellSchool } from "@/lib/forever/database/spellFacts";
import { professionBySlug } from "@/lib/forever/guides/professions";
import { FOREVER_UI_TEXTURES } from "@/lib/games/wow/assets";
import { p } from "@/lib/i18n-paths";
import { formatNumber } from "@/lib/format";
import { ForeverFrame } from "../ForeverFrame";
import { instanceName } from "../instanceLocalization";
import { ForeverEmpty, ForeverFilters, ForeverHero, ForeverIcon, ForeverLevel, ForeverList, ForeverListRow, ForeverPager, ForeverSearch, ForeverSelect, ForeverStack, ForeverTabs, foreverLink, sharedCopy } from "../shared";
import { correctedLevelRange } from "./levelRange";
import { libraryCopy } from "./libraryCopy";
import { RecordTooltip, hasTooltip, typeSymbol } from "./RecordTooltip";
import { SpellRanks } from "./SpellRanks";
import { slotNames } from "./slotNames";
import styles from "./library.module.css";

const base = (lang: ForeverLocale) => p(lang, "/wow/forever/library");
const typeUrl = (lang: ForeverLocale, type: ForeverType) => `${base(lang)}?type=${type}`;
const shownName = (record: Pick<ForeverSummary, "name">, lang: ForeverLocale) => record.name[lang] || (lang === "ru" ? record.name.en + " · EN" : record.name.en);
const qualityColour = (quality?: number) => (quality !== undefined ? itemQualityColors[quality as keyof typeof itemQualityColors] : undefined);
/** The highest level a level filter of the type can ask for. */
const LEVEL_CAP: Record<ForeverType, number> = { item: 100, spell: 100, npc: 63, quest: 60, recipe: 60 };

/** The quiet line of a record: slot and requirement of an item, the level of a creature or a quest, the profession of a recipe. */
function recordLine(record: ForeverSummary, lang: ForeverLocale) {
  const t = libraryCopy[lang], card = libraryCardCopy[lang];
  // A fact stays whole when the line wraps: «Req. level 17» never parts from its number.
  const whole = (fact: string) => fact.replaceAll(" ", "\u00a0");
  const required = record.requiredLevel && record.requiredLevel > 1 ? whole(card.requiredLevel(record.requiredLevel)) : null;
  if (record.type === "item") return [record.slotId ? whole(slotNames[lang][record.slotId]) : null, required];
  if (record.type === "recipe") return [record.category ? t.professions[record.category as keyof typeof t.professions] ?? null : null];
  return [record.level ? whole(t.level(record.level)) : null, required];
}

/** The lists players open most, as filters of the library: qualities, level ranges, professions. */
function shortcuts(type: ForeverType, lang: ForeverLocale) {
  const t = libraryCopy[lang];
  const link = (label: string, filter: Record<string, string>) => ({ label, href: `${base(lang)}?${new URLSearchParams({ type, ...filter })}` });
  if (type === "item") return [2, 3, 4, 5].map(quality => link(t.qualities[quality], { quality: String(quality) }));
  if (type === "recipe") return Object.entries(t.professions).map(([category, label]) => link(label, { category }));
  return ["1–10", "11–20", "21–30", "31–40", "41–50", "51–60"].map(range => {
    const [minLevel, maxLevel] = range.split("–");
    return link(range, { minLevel, maxLevel });
  });
}

/** /wow/forever/library without a query: the search of the whole library and the way into its five record types. */
async function LibraryLanding({ lang }: { lang: ForeverLocale }) {
  const t = libraryCopy[lang];
  const totals = await foreverTotals();
  return <ForeverFrame lang={lang} page="library">
    <ForeverHero lang={lang} trail={[{ label: t.crumb }]} title={t.title} />
    <ForeverFilters lang={lang} action={base(lang)} search={<ForeverSearch name="q" label={t.search} placeholder={t.hints.all} />} />
    <AtlasFillGrid as="ul" min={340} max={3} label={t.type} className={styles.types}>
      {FOREVER_TYPES.map(type => <div key={type} className={styles.type}>
        <Image src={FOREVER_UI_TEXTURES.types[type]} alt="" width={40} height={40} unoptimized />
        <h2><Link href={typeUrl(lang, type)} prefetch={false}>{t.types[type]}</Link></h2>
        <span>{formatNumber(totals[type], lang)}</span>
        <p>{t.typeNotes[type]}</p>
        <ul aria-label={type === "item" ? t.quality : type === "recipe" ? t.profession : t.levels}>
          {shortcuts(type, lang).map(entry => <li key={entry.href}><Link href={entry.href} prefetch={false}>{entry.label}</Link></li>)}
        </ul>
      </div>)}
    </AtlasFillGrid>
  </ForeverFrame>;
}

export async function LibraryPage({ lang, query }: { lang: ForeverLocale; query: ForeverQuery }) {
  if (!Object.values(query).some(Boolean)) return <LibraryLanding lang={lang} />;
  const t = libraryCopy[lang];
  // A typed name is counted in every record type: the tabs show where it was found, and a search
  // from the first page (no type yet) opens the type that has the most of it.
  const name = query.q?.trim();
  const found = name ? Object.fromEntries(await Promise.all(FOREVER_TYPES.map(async entry => [entry, (await foreverSearch({ type: entry, q: name })).total] as const))) as Record<ForeverType, number> : undefined;
  const result = await foreverSearch({ ...query, type: isForeverType(query.type) ? query.type : found ? FOREVER_TYPES.reduce((best, entry) => (found[entry] > found[best] ? entry : best)) : undefined });
  const type = result.type;
  const notes = type === "quest" ? await questRowNotes(result.records, lang, t.edges.endsAt) : undefined;
  const tabUrl = (entry: ForeverType) => (name ? `${typeUrl(lang, entry)}&${new URLSearchParams({ q: name })}` : typeUrl(lang, entry));
  const pageUrl = (page: number) => {
    const params = new URLSearchParams({ type });
    for (const key of ["q", "quality", "category", "minLevel", "maxLevel", "related", "edge"] as const) if (query[key]) params.set(key, query[key]);
    if (page > 1) params.set("page", String(page));
    return `${base(lang)}?${params}`;
  };
  const filtered = [query.q, query.quality, query.category, query.minLevel, query.maxLevel, query.related].some(Boolean);
  // A list opened from a record («Show all»): the heading says whose relation it is.
  const [sourceType, sourceId] = (query.related ?? "").split(":");
  const source = isForeverType(sourceType) && /^[1-9]\d{0,9}$/.test(sourceId ?? "") ? await foreverRecord(sourceType, Number(sourceId)) : null;
  const edge = t.edges[query.edge as keyof typeof t.edges];
  const corrected = type === "recipe" ? undefined : correctedLevelRange({ ...query, type });
  const invalid = corrected ? { "aria-invalid": true, "aria-describedby": "level-range-error" } : undefined;
  // A swap reuses this page. Remount edited inputs so their values follow the applied bounds.
  const levels = type === "recipe" ? [] : [
    <ForeverLevel key={`min-${query.minLevel}`} name="minLevel" className={type === "item" ? styles.itemBound : undefined} label={type === "item" ? t.minItem : t.min} max={LEVEL_CAP[type]} defaultValue={query.minLevel} {...invalid} />,
    <ForeverLevel key={`max-${query.maxLevel}`} name="maxLevel" className={type === "item" ? styles.itemBound : undefined} label={type === "item" ? t.maxItem : t.max} max={LEVEL_CAP[type]} defaultValue={query.maxLevel} {...invalid} />,
  ];
  return <ForeverFrame lang={lang} page="library">
    <ForeverHero lang={lang} trail={[{ label: t.crumb, href: base(lang) }, { label: t.types[type] }]}
      title={t.types[type]} lede={source ? [shownName(source, lang), edge].filter(Boolean).join(" · ") : t.typeNotes[type]} />
    <ForeverTabs label={t.type} tabs={FOREVER_TYPES.map(entry => ({
      label: t.types[entry],
      current: entry === type,
      href: entry === type ? pageUrl(result.page) : tabUrl(entry),
      count: entry === type && filtered ? result.total : found?.[entry],
    }))} />
    <ForeverStack>
      {/* Reuse the form only while the applied filters stay the same. */}
      <ForeverFilters key={pageUrl(1)} lang={lang} inline action={base(lang)} hidden={{ type, related: query.related, edge: query.edge }} reset={filtered ? typeUrl(lang, type) : undefined}
        search={<ForeverSearch name="q" label={t.search} placeholder={t.hints[type]} defaultValue={query.q} />}>
        {type === "item" ? <ForeverSelect name="quality" label={t.quality} defaultValue={query.quality ?? ""} options={[{ value: "", label: t.all }, ...t.qualities.map((label, value) => ({ value, label }))]} /> : null}
        {type === "recipe" ? <ForeverSelect name="category" label={t.profession} defaultValue={query.category ?? ""}
          options={[{ value: "", label: t.all }, ...result.categories.map(category => ({ value: category, label: t.professions[category as keyof typeof t.professions] || category }))]} /> : null}
        {levels}
      </ForeverFilters>
      {/* The filter bar above already offers «Reset». */}
      {corrected ? <div role="alert" className={styles.rangeError}>
        <span id="level-range-error">{t.levelConflict}</span>
        <AtlasLinkButton prefetch={false} href={`${base(lang)}?${corrected}`}>{t.swapLevels}</AtlasLinkButton>
      </div> : result.records.length === 0 ? <ForeverEmpty lang={lang}>{filtered ? sharedCopy[lang].emptyText : undefined}</ForeverEmpty> : type === "item"
        ? <AtlasTable layout="rows" label={t.types.item} rows={result.records} rowKey={record => String(record.id)} className={styles.items} columns={[
          { key: "name", header: t.search, rowHeader: true, cell: record => <Link href={foreverRecordPath(record.type, record.id, lang)} prefetch={false} style={{ color: qualityColour(record.quality)?.text }}>
            <ResilientImage src={recordIcon(record)} alt="" width={36} height={36} loading="lazy" fallback={<CatalogGlyph symbol={typeSymbol(record.type)} />} />{shownName(record, lang)}</Link> },
          { key: "slot", header: t.slot, cell: record => record.slotId ? slotNames[lang][record.slotId] ?? "—" : "—" },
          { key: "quality", header: t.quality, className: styles.wide, cell: record => record.quality === undefined ? "—" : t.qualities[record.quality] },
          { key: "level", header: t.itemLevel, numeric: true, cell: record => record.level ?? "—" },
          { key: "required", header: t.required, numeric: true, cell: record => record.requiredLevel && record.requiredLevel > 1 ? record.requiredLevel : "—" },
        ]} />
        : <ForeverList label={t.types[type]} className={styles.records}>
          {result.records.map(record => <ForeverListRow key={record.id} href={foreverRecordPath(record.type, record.id, lang)} title={shownName(record, lang)}
            note={notes?.get(record.id)}
            icon={<ForeverIcon src={recordIcon(record)} size={36} />} values={type === "recipe" && query.category ? undefined : recordLine(record, lang).filter(Boolean).join(" · ") || undefined} />)}
        </ForeverList>}
      <ForeverPager lang={lang} label={t.types[type]} page={result.page} pages={result.pages}
        prev={result.page > 1 ? pageUrl(result.page - 1) : undefined} next={result.page < result.pages ? pageUrl(result.page + 1) : undefined} />
    </ForeverStack>
  </ForeverFrame>;
}

type RelatedGroup = { label: string; type: ForeverType; kinds: Set<string>; edges: ForeverRelation[] };

/** Relations of a record as lists: one list per heading, a record once in a list. */
function relatedGroups(record: ForeverRecord, lang: ForeverLocale) {
  const t = libraryCopy[lang];
  const groups = new Map<string, RelatedGroup>();
  for (const edge of record.relations) {
    const label = t.edges[edge.kind as keyof typeof t.edges] || t.types[edge.type];
    const key = `${label}|${edge.type}`;
    const group = groups.get(key) ?? { label, type: edge.type, kinds: new Set<string>(), edges: [] };
    group.kinds.add(edge.kind);
    if (!group.edges.some(entry => entry.id === edge.id)) group.edges.push(edge);
    groups.set(key, group);
  }
  return [...groups.values()];
}

const RELATED_SHOWN = 20;

/** One related record as a line: its icon, the name in the quality colour, where it is or what it asks, the amount. */
function RelatedRow({ target, edge, lang }: { target: ForeverRecord; edge: ForeverRelation; lang: ForeverLocale }) {
  const colour = qualityColour(target.quality);
  const note = target.type === "npc" && target.locations?.length ? [instanceName(target.locations[0], lang), target.level ? libraryCopy[lang].level(target.level) : null]
    : [target.type === "item" && target.level ? libraryCardCopy[lang].levelShort(target.level) : null, ...recordLine(target, lang)];
  const line = note.filter(Boolean).join(" · ");
  const amount = edge.quantityRange ? edge.quantityRange.join("–") : edge.quantity;
  return <ForeverListRow href={foreverRecordPath(target.type, target.id, lang)}
    icon={<ForeverIcon src={recordIcon(target)} size={36} />}
    title={colour ? <span style={{ color: colour.text }}>{shownName(target, lang)}</span> : shownName(target, lang)}
    note={line || undefined} values={amount ? <span>× {amount}</span> : undefined} />;
}

export async function LibraryRecordPage({ lang, type, id }: { lang: ForeverLocale; type: string; id: string }) {
  if (!isForeverType(type) || !/^[1-9]\d{0,9}$/.test(id)) notFound();
  const found = await foreverRecord(type, Number(id));
  if (!found) notFound();
  const record = lang === "ru" ? withRussianEffects(found) : found;
  const t = libraryCopy[lang];
  const name = shownName(record, lang);
  const groups = await Promise.all(relatedGroups(record, lang).map(async group => ({
    ...group,
    records: (await Promise.all(group.edges.slice(0, RELATED_SHOWN).map(async edge => ({ edge, target: await foreverRecord(edge.type, edge.id) })))).filter((row): row is { edge: ForeverRelation; target: ForeverRecord } => Boolean(row.target)),
  })));
  const shown = groups.filter(group => group.records.length > 0);
  const recipient = type === "quest" ? shown.flatMap(group => group.records).find(({ edge }) => edge.kind === "endsAt" && edge.type === "npc")?.target : undefined;
  const mention = recipient && questRecipientMention(record, recipient, lang);
  const ranks = record.type === "spell" && talentRanks(record.id)?.[lang];
  const rankText = ranks && <SpellRanks label={t.rank} descriptions={ranks} />;
  const questText = mention && <>{mention.before}<Link prefetch={false} href={mention.href}>{mention.name}</Link>{mention.after}</>;
  const dungeonQuest = record.type === "quest" && typeof record.facts.dungeonGuide === "string";
  const linked = shown.reduce((sum, group) => sum + group.records.length, 0);
  // Long spell descriptions need more room beside them. Keep pairs of links together.
  const capacity = (record.description?.[lang] || record.description?.en || "").length > 500 ? 20 : 12;
  const similar = dungeonQuest || linked >= capacity ? [] : await libraryNeighbors(record, lang, capacity - 2 * Math.floor(linked / 2));
  const heading = record.type === "item" && record.slotId && similar.every(row => row.slotId === record.slotId)
    ? t.similar : t.more[type];
  const colour = qualityColour(record.quality);
  const text = (key: string) => (record.facts[key] ? String(record.facts[key]) : undefined);
  // The label line: quality in its colour and the slot of an item, rank and school of a spell, the level, the profession.
  const label: ReactNode[] = [
    lang === "ru" && record.name.editorial ? <span key="translation">Перевод WowArcana · <span lang="en">{record.name.en}</span></span> : null,
    colour && record.quality !== undefined ? <span key="quality" className={detail.qualityValue} style={{ "--record-quality-text": colour.text } as CSSProperties}>{t.qualities[record.quality]}</span> : null,
    record.type === "item" && record.slotId ? slotNames[lang][record.slotId] : null,
    record.type === "spell" ? spellRank(text("rank"), lang) : null,
    record.type === "spell" ? spellSchool(text("school"), lang) : null,
    record.type === "npc" || record.type === "quest" ? (record.level ? t.level(record.level) : null) : null,
    record.type === "recipe" && record.category ? t.professions[record.category as keyof typeof t.professions] : null,
  ].filter(Boolean);
  // A recipe of the library is the same recipe on its profession's page.
  const craft = record.type === "recipe" && record.category && professionBySlug(record.category)?.recipes.some(recipe => recipe.id === record.id)
    ? p(lang, `/wow/forever/professions/${record.category}/${record.id}`) : undefined;
  const quality = colour ? { "--record-quality": colour.frame, "--record-quality-text": colour.text } as CSSProperties : undefined;
  const lookup = <RecordSearch lang={lang} action={base(lang)} type={type} section={t.types[type]} placeholder={t.hints[type]} />;
  return <ForeverFrame lang={lang} page="library">
    <div className={detail.detailGrid}>
      <div className={detail.summary}>
        <ForeverHero lang={lang}
          trail={[{ label: t.crumb, href: base(lang) }, { label: t.types[type], href: typeUrl(lang, type) }, { label: name }]}
          eyebrow={label.length ? <span className={detail.label}>{label.map((part, index) => <span key={index}>{part}</span>)}</span> : undefined}
          title={<span className={detail.heroTitle} style={quality}>
            {/* The record's own icon is its identity, so it stays on phones too. */}
            <ForeverIcon className={detail.heroIcon} size={56} loading="eager" src={recordIcon(record)} fallback={<CatalogGlyph symbol={typeSymbol(type)} className={detail.glyph} />} />
            <span className={detail.heroName} data-long={name.length > 34 || undefined}>{name}</span>
          </span>}
          aside={dungeonQuest ? lookup : undefined} />
        {dungeonQuest && typeof record.facts.dungeonGuide === "string"
          ? <DungeonQuests slug={record.facts.dungeonGuide} lang={lang} questId={record.id} />
          : rankText || hasTooltip(record, lang) ? <AtlasPanel data-answer className={detail.tooltipPlaque}><RecordTooltip record={record} lang={lang} descriptionOverride={rankText || questText} /></AtlasPanel> : null}
        {craft && <AtlasLinkButton prefetch={false} href={craft}>{t.openRecipe}</AtlasLinkButton>}
        {!dungeonQuest && lookup}
      </div>
      {shown.length + similar.length > 0 && <div className={styles.lists}>
        {shown.length > 0 && <AtlasSection id="related" title={t.related}>
          <div className={styles.related}>
            {shown.map(group => {
              const all = group.kinds.size === 1 && group.edges.length > RELATED_SHOWN
                ? `${base(lang)}?${new URLSearchParams({ type: group.type, related: `${type}:${id}`, edge: [...group.kinds][0] })}` : undefined;
              return <section key={`${group.label}|${group.type}`} data-wide={group.records.length >= 4 || shown.length === 1 || undefined}>
                <h3>{group.label}</h3>
                <ForeverList label={group.label}>{group.records.map(({ edge, target }) => <RelatedRow key={`${edge.kind}:${target.id}`} target={target} edge={edge} lang={lang} />)}</ForeverList>
                {all ? <a className={foreverLink} href={all}>{t.showAll} {group.edges.length}</a> : null}
              </section>;
            })}
          </div>
        </AtlasSection>}
      {similar.length > 0 && <AtlasSection id="similar" title={heading}>
        <ForeverList label={heading} className={styles.similar}>{similar.map(item => <ForeverListRow key={item.id} href={foreverRecordPath(item.type, item.id, lang)}
          icon={<ForeverIcon src={recordIcon(item)} size={36} />}
          title={<span style={{ color: qualityColour(item.quality)?.text }}>{shownName(item, lang)}</span>}
          note={[item.type === "item" && item.level ? libraryCardCopy[lang].levelShort(item.level) : null, ...recordLine(item, lang)].filter(Boolean).join(" · ")} />)}</ForeverList>
      </AtlasSection>}
      </div>}
    </div>
  </ForeverFrame>;
}
