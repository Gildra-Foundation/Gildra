import type { TalentCalculatorData, TalentChoice, TalentKind, TalentNode, TalentNodeType, TalentTree } from "./talentCalculatorTypes";

/** Reads the raw trees of the game (the catalog and Raidbots send the same shape) and places them on the page's grid. */
export type RecordValue = Record<string, unknown>;
export type RawNode = RecordValue & { id: number; type: TalentNodeType; entries: RawEntry[]; posX: number; posY: number };
export type RawEntry = RecordValue & { id: number; name: string; type: string; maxRanks: number; index: number; spellId?: number; definitionId?: number; icon?: string };
export type Topology = {
  specId: number;
  nodes: Record<TalentKind, RawNode[]>;
  heroSubtreeId: number;
  heroSelectionNodeId: number;
  heroSelectionEntryIndex: number;
  fullNodeOrder: number[];
  heroName: string;
  buildId: number;
  buildVersion: string;
  buildNumber: number;
};

export function asRecord(value: unknown): RecordValue | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as RecordValue : null;
}

export function asNumber(value: unknown, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function asNumberArray(value: unknown) {
  if (Array.isArray(value)) return value.map((item) => asNumber(item)).filter((item) => item > 0);
  const single = asNumber(value);
  return single > 0 ? [single] : [];
}

export function asTalentType(value: unknown): TalentChoice["talentType"] {
  if (value === "active" || value === "choice") return value;
  return "passive";
}

function parseRawEntry(value: unknown): RawEntry | null {
  const item = asRecord(value);
  const id = asNumber(item?.id);
  if (!item || !id) return null;
  return {
    ...item,
    id, name: String(item.name ?? ""), type: String(item.type ?? "passive"),
    maxRanks: Math.max(1, asNumber(item.maxRanks, 1)), index: asNumber(item.index),
    spellId: asNumber(item.spellId) || undefined, definitionId: asNumber(item.definitionId) || undefined,
    icon: typeof item.icon === "string" ? item.icon : undefined,
  };
}

function parseRawNode(value: unknown): RawNode | null {
  const raw = asRecord(value);
  const id = asNumber(raw?.id);
  if (!raw || !id) return null;
  const entries = Array.isArray(raw.entries) ? raw.entries.map(parseRawEntry).filter((entry): entry is RawEntry => entry !== null) : [];
  const nodeType = raw.type === "choice" || raw.type === "tiered" || raw.type === "subtree" ? raw.type : "single";
  return {
    ...raw,
    id,
    type: nodeType,
    entries,
    posX: asNumber(raw.posX),
    posY: asNumber(raw.posY),
  };
}

export function rawNodes(value: unknown) {
  return Array.isArray(value) ? value.map(parseRawNode).filter((node): node is RawNode => node !== null) : [];
}

/** Talents by the node they belong to, per tree. */
export type NodeChoices = Record<TalentKind, Map<number, TalentChoice[]>>;

export const inHeroPath = (node: RawNode, heroSubtreeId: number) => asNumber(node.subTreeId) === heroSubtreeId;

export function placeTrees(topology: Topology, choices: NodeChoices): Record<TalentKind, TalentTree> {
  const heroNodes = topology.nodes.hero.filter((node) => inHeroPath(node, topology.heroSubtreeId));
  // Hero trees are shared. Some requirements apply to the other specialization
  // only (e.g. Lunar Beam on Elune's Chosen belongs to Guardian, not Balance).
  // The class-wide serialization order identifies these foreign nodes. Keep
  // unknown requirements and every node the current specialization provides.
  const otherSpec = new Set(topology.fullNodeOrder);
  for (const tree of Object.values(topology.nodes)) for (const node of tree) otherSpec.delete(node.id);
  return {
    class: placeNodes("class", topology.nodes.class, choices.class),
    hero: placeNodes("hero", heroNodes, choices.hero, otherSpec),
    spec: placeNodes("spec", topology.nodes.spec, choices.spec),
  };
}

function placeNodes(kind: TalentKind, rawNodes: RawNode[], grouped: Map<number, TalentChoice[]>, otherSpec?: Set<number>) {
  // Unplaced nodes (no grid position) or nodes without a talent are not part of the drawn tree.
  const visibleNodes = rawNodes.filter((raw) => (grouped.get(raw.id)?.length ?? 0) > 0 && raw.posX > 0 && raw.posY > 0).sort((a, b) => a.posY - b.posY || a.posX - b.posX || a.id - b.id);
  const xs = visibleNodes.map((node) => node.posX).filter((value) => value > 0);
  const ys = visibleNodes.map((node) => node.posY).filter((value) => value > 0);
  const minX = xs.length ? Math.min(...xs) : 0; const maxX = xs.length ? Math.max(...xs) : 1;
  const minY = ys.length ? Math.min(...ys) : 0; const maxY = ys.length ? Math.max(...ys) : 1;
  const yValues = [...new Set(visibleNodes.map((node) => node.posY))].sort((a, b) => a - b);
  const rowByY = new Map(yValues.map((value, index) => [value, index]));
  const columnByNode = new Map<RawNode, number>();
  const nextColumnByY = new Map<number, number>();
  for (let index = 0; index < visibleNodes.length;) {
    const first = visibleNodes[index];
    let end = index + 1;
    while (end < visibleNodes.length
      && visibleNodes[end].posY === first.posY
      && visibleNodes[end].posX === first.posX) end += 1;
    const column = nextColumnByY.get(first.posY) ?? 0;
    for (let groupedIndex = index; groupedIndex < end; groupedIndex += 1) {
      columnByNode.set(visibleNodes[groupedIndex], column);
    }
    nextColumnByY.set(first.posY, column + end - index);
    index = end;
  }
  const sourceIds = new Set(visibleNodes.map((node) => node.id));
  const nodes = visibleNodes.map((raw) => {
    const choices = [...(grouped.get(raw.id) ?? [])].sort((a, b) => (a.entryIndex ?? 0) - (b.entryIndex ?? 0) || a.externalId - b.externalId);
    const x = maxX === minX ? 50 : 9 + ((raw.posX - minX) / (maxX - minX)) * 82;
    const y = maxY === minY ? 50 : 4 + ((raw.posY - minY) / (maxY - minY)) * 92;
    const rankLevels = Array.isArray(raw.rankLevels) ? raw.rankLevels.map((level) => { const item = asRecord(level); return item ? { level: asNumber(item.level), maxRanks: Math.max(1, asNumber(item.maxRanks, 1)) } : null; }).filter((item): item is { level: number; maxRanks: number } => item !== null) : undefined;
    const requires = asNumberArray(raw.requiresNode).filter((id) => !otherSpec?.has(id));
    return {
      id: `${kind}-${raw.id}`, nodeId: raw.id, x, y, row: rowByY.get(raw.posY) ?? 0, column: columnByNode.get(raw) ?? 0,
      maxRanks: Math.max(1, asNumber(raw.maxRanks, Math.max(...choices.map((choice) => choice.maxRanks), 1))),
      talentType: raw.type === "choice" ? "choice" : choices[0]?.talentType ?? "passive",
      nodeType: raw.type,
      prevNodeIds: asNumberArray(raw.prev).filter((id) => sourceIds.has(id)), nextNodeIds: asNumberArray(raw.next).filter((id) => sourceIds.has(id)), requiresNodeIds: requires,
      requiredPoints: asNumber(raw.reqPoints) > 0 ? asNumber(raw.reqPoints) : undefined,
      entryNode: Boolean(raw.entryNode), freeNode: Boolean(raw.freeNode), freeLevel: asNumber(raw.freeLevel) || undefined, rankLevels, choices,
    } satisfies TalentNode;
  });
  return { kind, nodes, totalRanks: nodes.reduce((sum, node) => sum + node.maxRanks, 0), sourceNodeCount: visibleNodes.length, sourceEdgeCount: nodes.reduce((sum, node) => sum + node.nextNodeIds.length, 0) } satisfies TalentTree;
}

export function loadoutNodes(topology: Topology): TalentCalculatorData["loadoutNodes"] {
  return Object.values(topology.nodes).flat().map((node) => ({
    nodeId: node.id,
    ...(asNumber(node.subTreeId) ? { heroSubtreeId: asNumber(node.subTreeId) } : {}),
    maxRanks: Math.max(1, asNumber(node.maxRanks, 1)),
    nodeType: node.type,
    freeNode: Boolean(node.freeNode),
    choiceEntryIds: node.entries.map((entry) => entry.id),
  }));
}
