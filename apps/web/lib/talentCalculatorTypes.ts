/** What a talent page and its calculator work with: one specialization's trees, talents and in-game string data. */
export type TalentLang = "ru" | "en";
export type TalentKind = "class" | "hero" | "spec";
export type TalentNodeType = "single" | "choice" | "tiered" | "subtree";

export type TalentChoice = {
  externalId: number;
  spellId?: number;
  definitionId?: number;
  entryIndex?: number;
  name: string;
  description: string;
  iconUrl?: string;
  iconName?: string;
  iconSource: "blizzard-render" | "wowhead" | "fallback";
  iconFallback?: boolean;
  maxRanks: number;
  talentType: "active" | "passive" | "choice";
};

export type PvPTalent = {
  externalId: number;
  spellId?: number;
  name: string;
  description: string;
  iconUrl?: string;
  iconName?: string;
  iconSource: "blizzard-render" | "wowhead" | "fallback";
  iconFallback?: boolean;
  specId: number;
  levelRequired?: number;
  playerConditionId?: number;
  buildId: number;
  buildVersion: string;
  sourceUrl: string;
};

export type TalentNode = {
  id: string;
  nodeId: number;
  x: number;
  y: number;
  row: number;
  column: number;
  maxRanks: number;
  talentType: TalentChoice["talentType"];
  nodeType: TalentNodeType;
  prevNodeIds: number[];
  nextNodeIds: number[];
  requiresNodeIds: number[];
  requiredPoints?: number;
  entryNode: boolean;
  freeNode: boolean;
  freeLevel?: number;
  rankLevels?: Array<{ level: number; maxRanks: number }>;
  choices: TalentChoice[];
};

export type TalentTree = {
  kind: TalentKind;
  nodes: TalentNode[];
  totalRanks: number;
  sourceNodeCount: number;
  sourceEdgeCount: number;
};

export type TalentCalculatorData = {
  specId: number;
  buildId: number;
  buildVersion: string;
  buildNumber: number;
  className: string;
  specName: string;
  heroName: string;
  heroSubtreeId: number;
  heroSelectionNodeId: number;
  heroSelectionEntryIndex: number;
  /** WoW tree version from the game snapshot, when published. */
  treeHash?: string;
  fullNodeOrder: number[];
  loadoutNodes: Array<{ nodeId: number; heroSubtreeId?: number; maxRanks: number; nodeType: TalentNodeType; freeNode: boolean; choiceEntryIds: number[] }>;
  heroIconUrl: string;
  /** Both hero paths of the specialization: icon of the path's first talent and its index in the in-game string. */
  heroPaths?: Array<{ id: number; iconUrl?: string; entryIndex: number }>;
  trees: Record<TalentKind, TalentTree>;
  pvpTalents: PvPTalent[];
  source: {
    kind: "official_catalog" | "community_snapshot";
    label: string;
    url: string;
    observedAt: string;
    contentHash?: string;
  };
};
