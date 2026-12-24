import { getCatalogEntity, type CatalogRecord, type GameEntity } from "@/lib/api/client";
import { catalogLocaleView } from "@/lib/catalogLocale";
import { midnightManifest } from "@/lib/midnightManifest";
import { talentCalculatorDataCopy } from "./talentCalculatorDataCopy";
import type { PvPTalent, TalentCalculatorData, TalentChoice, TalentKind, TalentLang, TalentTree } from "./talentCalculatorTypes";
import { catalogLocale, getAllTalentSummaries, getCatalogTypesWithRecords, getPvpTalentSummaries, getTalentTreeEntity } from "./talentCatalog";
import { cleanTalentDescription, talentTextSpec } from "./talentDescriptionText";
import { resolveTalentIcon } from "./talentIcons";
import { defaultTalentSpecTheme } from "./talentSpecThemes";
import { asNumber, asNumberArray, asRecord, asTalentType, inHeroPath, loadoutNodes, placeTrees, rawNodes, type NodeChoices, type RecordValue, type Topology } from "./talentTopology";

/** Fury warrior with the Slayer path: the one tree the site's own catalog publishes with its shape. */
export const FURY_SPEC_ID = 72;
export const SLAYER_SUBTREE_ID = 60;

type TalentEntityRecord = CatalogRecord | GameEntity;

const furyText = (value: unknown, lang: TalentLang) => cleanTalentDescription(value, lang, talentTextSpec(defaultTalentSpecTheme));

const tooltipBlock = (entity: GameEntity | null, type: string): RecordValue | undefined =>
  (entity?.tooltip?.blocks ?? []).find((block) => String(block.type ?? "") === type);

function readTopology(entity: GameEntity | null, lang: TalentLang): Topology | null {
  const block = tooltipBlock(entity, "talent_tree_topology");
  if (!block) return null;
  const subtreeRoot = rawNodes(block.subTreeNodes)[0];
  const subtreeEntries = subtreeRoot?.entries ?? [];
  const provenance = tooltipBlock(entity, "provenance");
  return {
    specId: asNumber(block.specId),
    nodes: { class: rawNodes(block.classNodes), hero: rawNodes(block.heroNodes), spec: rawNodes(block.specNodes) },
    heroSubtreeId: SLAYER_SUBTREE_ID,
    heroSelectionNodeId: subtreeRoot?.id ?? 0,
    heroSelectionEntryIndex: Math.max(0, subtreeEntries.findIndex((entry) => asNumber(entry.traitSubTreeId) === SLAYER_SUBTREE_ID)),
    fullNodeOrder: asNumberArray(block.fullNodeOrder),
    heroName: talentCalculatorDataCopy[lang].slayer,
    buildId: asNumber(entity?.buildId, 1),
    buildVersion: String(provenance?.build ?? ""),
    buildNumber: asNumber(provenance?.build_number),
  };
}

const entityFromSnapshot = (summary: TalentEntityRecord) =>
  "tooltip" in summary && summary.tooltip ? summary as GameEntity : null;

const isOfBuild = (summary: TalentEntityRecord, topology: Topology, lang: TalentLang) =>
  (!summary.product || summary.product === "wow")
  && (!summary.locale || summary.locale === catalogLocale(lang))
  && (!summary.buildId || summary.buildId === topology.buildId);

/** The Fury part of a full record; nothing when the record belongs to another build or specialization. */
function furyFacts(entity: GameEntity, topology: Topology, treeKinds?: string[]) {
  if (entity.product !== "wow" || entity.buildId !== topology.buildId) return null;
  const provenance = tooltipBlock(entity, "provenance");
  if (!provenance || !Object.hasOwn(provenance, "build_number") || asNumber(provenance.build_number) !== topology.buildNumber) return null;
  const info = tooltipBlock(entity, "talent_info");
  const appearance = (Array.isArray(info?.appearances) ? info.appearances : []).map(asRecord)
    .find((item) => item && asNumber(item.spec_id) === FURY_SPEC_ID && (!treeKinds || treeKinds.includes(String(item.tree_kind))));
  return info && appearance ? { info, appearance, provenance, description: tooltipBlock(entity, "description")?.text } : null;
}

type PlacedTalent = { treeKind: TalentKind; nodeId: number; choice: TalentChoice };

/** A list record without its tooltip: the place and the numbers come from the tree. */
function talentFromSummary(summary: TalentEntityRecord, topology: Topology, lang: TalentLang): PlacedTalent | null {
  if (!summary.description && !summary.name) return null;
  for (const treeKind of ["class", "hero", "spec"] as const) {
    const node = topology.nodes[treeKind].find((item) => item.entries.some((entry) => entry.id === summary.externalId));
    const entry = node?.entries.find((item) => item.id === summary.externalId);
    if (!node || !entry) continue;
    if (treeKind === "hero" && !inHeroPath(node, topology.heroSubtreeId)) return null;
    const iconName = summary.iconName || entry.icon;
    return {
      treeKind,
      nodeId: node.id,
      choice: {
        externalId: summary.externalId,
        spellId: entry.spellId,
        definitionId: entry.definitionId,
        entryIndex: entry.index,
        name: summary.name,
        description: furyText(summary.description, lang),
        ...resolveTalentIcon(iconName, [summary.iconUrl], entry.icon),
        iconName,
        maxRanks: entry.maxRanks,
        talentType: asTalentType(entry.type),
      },
    };
  }
  return null;
}

function placeTalent(summary: TalentEntityRecord, topology: Topology, lang: TalentLang): PlacedTalent | null {
  if (!isOfBuild(summary, topology, lang)) return null;
  const entity = entityFromSnapshot(summary);
  if (!entity) return talentFromSummary(summary, topology, lang);
  const facts = furyFacts(entity, topology, ["class", "hero", "spec"]);
  if (!facts) return null;
  const { info, appearance } = facts;
  const treeKind = String(appearance.tree_kind) as TalentKind;
  const nodeId = asNumber(appearance.node_id);
  const node = topology.nodes[treeKind].find((item) => item.id === nodeId);
  if (!node || (treeKind === "hero" && !inHeroPath(node, topology.heroSubtreeId))) return null;
  const entry = node.entries.find((item) => item.id === summary.externalId);
  const iconName = entity.iconName || summary.iconName || entry?.icon;
  return {
    treeKind,
    nodeId,
    choice: {
      externalId: summary.externalId,
      spellId: asNumber(info.spell_id) || entry?.spellId,
      definitionId: entry?.definitionId,
      entryIndex: entry?.index,
      name: entity.name || summary.name,
      description: furyText(facts.description || entity.description || summary.description, lang),
      ...resolveTalentIcon(iconName, [entity.iconUrl, summary.iconUrl], entry?.icon),
      iconName,
      maxRanks: Math.max(1, asNumber(info.max_ranks, entry?.maxRanks ?? 1)),
      talentType: asTalentType(info.talent_type),
    },
  };
}

async function pvpTalent(summary: TalentEntityRecord, topology: Topology, lang: TalentLang): Promise<PvPTalent | null> {
  if (!isOfBuild(summary, topology, lang)) return null;
  const entity = entityFromSnapshot(summary)
    ?? await getCatalogEntity(summary.id, catalogLocale(lang), "", false).then((entry) => entry ? catalogLocaleView(entry, lang) : null).catch(() => null);
  if (!entity) {
    return {
      externalId: summary.externalId, name: summary.name, description: furyText(summary.description, lang),
      ...resolveTalentIcon(summary.iconName, [summary.iconUrl]), iconName: summary.iconName,
      specId: FURY_SPEC_ID, buildId: asNumber(summary.buildId, topology.buildId), buildVersion: topology.buildVersion, sourceUrl: "",
    };
  }
  const facts = furyFacts(entity, topology);
  if (!facts) return null;
  const { info, provenance } = facts;
  const iconName = entity.iconName || summary.iconName;
  return {
    externalId: summary.externalId,
    spellId: asNumber(info.spell_id),
    name: entity.name || summary.name,
    description: furyText(facts.description || entity.description || summary.description, lang),
    ...resolveTalentIcon(iconName, [entity.iconUrl, summary.iconUrl]),
    iconName,
    specId: FURY_SPEC_ID,
    levelRequired: asNumber(info.level_required) || undefined,
    playerConditionId: asNumber(info.player_condition_id) || undefined,
    buildId: asNumber(entity.buildId, topology.buildId),
    buildVersion: String(provenance.build ?? topology.buildVersion),
    sourceUrl: String(provenance.source_url ?? ""),
  };
}

async function mapWithConcurrency<T, R>(items: T[], concurrency: number, worker: (item: T) => Promise<R>) {
  const output = new Array<R>(items.length);
  let cursor = 0;
  const run = async () => {
    while (cursor < items.length) {
      const index = cursor++;
      output[index] = await worker(items[index]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, run));
  return output;
}

function groupByNode(talents: Array<PlacedTalent | null>): NodeChoices {
  const choices: NodeChoices = { class: new Map(), hero: new Map(), spec: new Map() };
  for (const talent of talents) {
    if (!talent) continue;
    const { treeKind, nodeId, choice } = talent;
    const known = choices[treeKind].get(nodeId) ?? [];
    if (!known.some((item) => item.externalId === choice.externalId)) choices[treeKind].set(nodeId, [...known, choice]);
  }
  return choices;
}

/** The catalog is used only when it holds the whole tree; otherwise the caller falls back to the public snapshot. */
function assertWholeTree(trees: Record<TalentKind, TalentTree>, pvpTalents: PvPTalent[]) {
  const nodes = Object.values(trees).flatMap((tree) => tree.nodes);
  const entries = nodes.flatMap((node) => node.choices);
  const tiered = nodes.filter((node) => node.nodeType === "tiered");
  if (trees.class.nodes.length !== 40 || trees.hero.nodes.length !== 14 || trees.spec.nodes.length !== 38
    || entries.length !== 105 || new Set(entries.map((choice) => choice.externalId)).size !== entries.length
    || nodes.filter((node) => node.nodeType === "choice").length !== 11 || tiered.length !== 1 || tiered[0].maxRanks !== 4) {
    throw new Error("The active catalog does not match the verified Midnight Fury talent contract");
  }
  if (pvpTalents.length !== midnightManifest.furyPvpTalentIds.length || new Set(pvpTalents.map((item) => item.externalId)).size !== pvpTalents.length) {
    throw new Error("The active catalog does not match the verified Midnight Fury PvP talent contract");
  }
  for (const tree of Object.values(trees)) {
    const nodeIds = new Set(tree.nodes.map((node) => node.nodeId));
    if (nodeIds.size !== tree.nodes.length || tree.nodes.some((node) => node.nextNodeIds.some((id) => !nodeIds.has(id)))) {
      throw new Error(`Invalid ${tree.kind} talent topology: duplicate or dangling node link`);
    }
  }
}

export async function loadFuryCatalogData(lang: TalentLang): Promise<TalentCalculatorData> {
  const types = await getCatalogTypesWithRecords(lang);
  if (!types.has("talent") || !types.has("talent_tree")) {
    throw new Error("The active catalog does not publish talent summaries and topology");
  }
  const [summaries, treeEntity, pvpSummaries] = await Promise.all([
    getAllTalentSummaries(lang, "classes/warrior/fury"), getTalentTreeEntity(lang, FURY_SPEC_ID), getPvpTalentSummaries(FURY_SPEC_ID, lang),
  ]);
  // The catalog decides which build is current: the tree, its talents and PvP
  // talents only have to agree with each other (see isOfBuild and furyFacts).
  const topology = readTopology(treeEntity, lang);
  if (!topology || topology.specId !== FURY_SPEC_ID) throw new Error("The active catalog does not contain the verified Midnight Fury topology");
  const trees = placeTrees(topology, groupByNode(summaries.map((summary) => placeTalent(summary, topology, lang))));
  const pvpTalents = (await mapWithConcurrency(pvpSummaries, 3, (summary) => pvpTalent(summary, topology, lang)))
    .filter((item) => item !== null).sort((a, b) => a.externalId - b.externalId);
  assertWholeTree(trees, pvpTalents);
  const copy = talentCalculatorDataCopy[lang];
  return {
    specId: topology.specId,
    buildId: topology.buildId, buildVersion: topology.buildVersion, buildNumber: topology.buildNumber,
    className: copy.warrior, specName: copy.fury, heroName: topology.heroName, heroSubtreeId: topology.heroSubtreeId,
    heroSelectionNodeId: topology.heroSelectionNodeId,
    heroSelectionEntryIndex: topology.heroSelectionEntryIndex,
    fullNodeOrder: topology.fullNodeOrder,
    loadoutNodes: loadoutNodes(topology),
    heroIconUrl: "https://render.worldofwarcraft.com/us/icons/56/inv_ability_slayerwarrior_slayersdominance.jpg", trees,
    pvpTalents,
    source: {
      kind: "official_catalog",
      label: copy.gildraBlizzardBackedCatalog,
      url: "https://api.wowarcana.com/v1/game/entity-summaries",
      observedAt: new Date().toISOString(),
    },
  };
}
