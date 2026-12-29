import type { CatalogRecord } from "@/lib/api/client";
import { getLocalizedTalentSpells } from "@/lib/wow/localizedTalentSpells";
import { talentCalculatorDataCopy } from "./talentCalculatorDataCopy";
import type { PvPTalent, TalentCalculatorData, TalentChoice, TalentLang } from "./talentCalculatorTypes";
import { getPvpTalentSummaries, getTalentSummariesIfAvailable } from "./talentCatalog";
import { cleanTalentDescription, talentTextSpec } from "./talentDescriptionText";
import { resolveTalentIcon, UNVERIFIED_ICON } from "./talentIcons";
import { getRaidbotsTalentSnapshot } from "./talentRaidbotsSnapshot";
import type { TalentSpecTheme } from "./talentSpecThemes";
import type { TalentTextSpec } from "./talentText";
import { asNumber, asNumberArray, asRecord, asTalentType, inHeroPath, loadoutNodes, placeTrees, rawNodes, type NodeChoices, type RawEntry, type RawNode, type Topology } from "./talentTopology";

const hasRussian = (text: string) => /[А-Яа-яЁё]/.test(text);

function talentChoice(entry: RawEntry, lang: TalentLang, textSpec: TalentTextSpec, localized?: Pick<CatalogRecord, "name" | "description" | "iconUrl">): TalentChoice {
  const source = localized && hasRussian(localized.name) === (lang === "ru") ? localized : undefined;
  return {
    externalId: entry.id,
    spellId: entry.spellId,
    definitionId: entry.definitionId,
    entryIndex: entry.index,
    name: source?.name || (lang === "en" ? entry.name : "") || `${talentCalculatorDataCopy[lang].talent} #${entry.spellId ?? entry.id}`,
    description: cleanTalentDescription(source?.description, lang, textSpec),
    ...resolveTalentIcon(entry.icon, [localized?.iconUrl], entry.icon),
    iconName: entry.icon,
    maxRanks: entry.maxRanks,
    talentType: asTalentType(entry.type),
  };
}

function pvpTalent(summary: CatalogRecord, topology: Topology, lang: TalentLang, textSpec: TalentTextSpec): PvPTalent {
  return {
    externalId: summary.externalId,
    name: summary.name,
    description: cleanTalentDescription(summary.description, lang, textSpec),
    ...resolveTalentIcon(summary.iconName, [summary.iconUrl], summary.iconName),
    iconName: summary.iconName,
    specId: topology.specId,
    buildId: topology.buildId,
    buildVersion: topology.buildVersion,
    sourceUrl: "",
  };
}

/** The icon of a hero path is the one of its first talent. */
function heroPathIcon(heroNodes: RawNode[], heroSubtreeId: number) {
  const first = heroNodes.filter((node) => inHeroPath(node, heroSubtreeId))
    .sort((a, b) => Number(Boolean(b.entryNode)) - Number(Boolean(a.entryNode)) || a.posY - b.posY)[0]?.entries[0];
  return first?.icon ? resolveTalentIcon(first.icon, [], first.icon).iconUrl : undefined;
}

export async function loadRaidbotsTalentData(theme: TalentSpecTheme, heroPathId: number, lang: TalentLang): Promise<TalentCalculatorData> {
  const textSpec = talentTextSpec(theme);
  const requestedHero = theme.heroPaths.find((hero) => hero.id === heroPathId) ?? theme.heroPaths[0];
  const facetName = (name: string) => name.toLowerCase().replaceAll(" ", "-");
  const [snapshot, pvpSummaries, talentSummaries] = await Promise.all([
    getRaidbotsTalentSnapshot(),
    getPvpTalentSummaries(theme.specId, lang).catch(() => [] as CatalogRecord[]),
    getTalentSummariesIfAvailable(lang, `classes/${facetName(theme.className)}/${facetName(theme.specName)}`),
  ]);
  const record = snapshot.records.map(asRecord).find((item) => asNumber(item?.specId) === theme.specId);
  if (!record) throw new Error(`Raidbots talent tree ${theme.specId} is unavailable`);
  const nodes = { class: rawNodes(record.classNodes), hero: rawNodes(record.heroNodes), spec: rawNodes(record.specNodes) };
  const selector = rawNodes(record.subTreeNodes)[0];
  const selectorEntries = selector?.entries ?? [];
  const heroEntry = selectorEntries.find((entry) => asNumber(entry.traitSubTreeId) === requestedHero.id) ?? selectorEntries[0];
  const heroSubtreeId = asNumber(heroEntry?.traitSubTreeId, requestedHero.id);
  const hero = theme.heroPaths.find((path) => path.id === heroSubtreeId) ?? requestedHero;
  const buildNumber = Number(snapshot.buildVersion.split(".").at(-1)) || 1;
  const topology: Topology = {
    specId: theme.specId, nodes, heroSubtreeId,
    heroSelectionNodeId: selector?.id ?? 0,
    heroSelectionEntryIndex: Math.max(0, selectorEntries.findIndex((entry) => entry.id === heroEntry?.id)),
    fullNodeOrder: asNumberArray(record.fullNodeOrder),
    heroName: lang === "ru" ? hero.nameRu : hero.name,
    buildId: buildNumber, buildVersion: snapshot.buildVersion, buildNumber,
  };
  const shownNodes = { ...nodes, hero: nodes.hero.filter((node) => inHeroPath(node, heroSubtreeId)) };
  const localizedTalents = new Map(talentSummaries.map((entry) => [entry.externalId, entry]));
  const missingSpellIds = lang === "ru" ? Object.values(shownNodes).flat().flatMap((node) => node.entries
    .filter((entry) => !hasRussian(localizedTalents.get(entry.id)?.name ?? "")).map((entry) => entry.spellId ?? 0)) : [];
  const localizedSpells = await getLocalizedTalentSpells(missingSpellIds, lang);
  const choicesOf = (tree: RawNode[]) => new Map(tree.map((node) => [node.id, node.entries.map((entry) =>
    talentChoice(entry, lang, textSpec, localizedSpells.get(entry.spellId ?? 0) ?? localizedTalents.get(entry.id)))]));
  const choices: NodeChoices = { class: choicesOf(shownNodes.class), hero: choicesOf(shownNodes.hero), spec: choicesOf(shownNodes.spec) };
  const trees = placeTrees(topology, choices);
  if (!topology.fullNodeOrder.length || !trees.class.nodes.length || !trees.hero.nodes.length || !trees.spec.nodes.length) {
    throw new Error(`Raidbots ${theme.specName} talent snapshot has an unexpected shape`);
  }
  const heroPaths = selectorEntries.map((entry, entryIndex) => {
    const id = asNumber(entry.traitSubTreeId);
    return { id, entryIndex, iconUrl: heroPathIcon(nodes.hero, id) };
  }).filter((path) => path.id > 0);
  return {
    specId: theme.specId, buildId: topology.buildId, buildVersion: topology.buildVersion, buildNumber,
    className: lang === "ru" ? theme.classNameRu : theme.className, specName: lang === "ru" ? theme.specNameRu : theme.specName,
    heroName: topology.heroName, heroSubtreeId,
    heroSelectionNodeId: topology.heroSelectionNodeId, heroSelectionEntryIndex: topology.heroSelectionEntryIndex,
    treeHash: typeof record.treeHash === "string" ? record.treeHash.toLowerCase() : undefined,
    fullNodeOrder: topology.fullNodeOrder, loadoutNodes: loadoutNodes(topology),
    heroIconUrl: heroPaths.find((path) => path.id === heroSubtreeId)?.iconUrl ?? UNVERIFIED_ICON,
    heroPaths, trees,
    pvpTalents: pvpSummaries.map((summary) => pvpTalent(summary, topology, lang, textSpec)).sort((a, b) => a.externalId - b.externalId),
    source: {
      kind: "community_snapshot",
      label: lang === "ru" ? `Актуальный снимок талантов Raidbots${localizedSpells.size ? " · названия и описания Wowhead" : ""}` : "Raidbots live talent snapshot",
      url: "https://www.raidbots.com/static/data/live/talents.json",
      observedAt: snapshot.generatedAt,
      contentHash: snapshot.contentHash,
    },
  };
}
