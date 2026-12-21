/**
 * Scene registry of the atlas: which picture stands behind the heading of each
 * section and where its crop focuses. Pages pick a scene by name
 * (`<AtlasFrame scene="raids">`) and the link-preview cards (lib/og/routes.tsx)
 * read the same entries, so a section's art changes in one place. Pages whose
 * art is the entity itself (a raid, a boss, a lair portrait) pass `art` directly.
 */
export type AtlasScene = {
  /** Painting under public/assets. */
  art: string;
  /** CSS object-position of the page crop. */
  position: string;
  /** Focus of the 1200×630 link-preview crop, 0–1. */
  og: [number, number];
};

const L = "/assets/wow/loading";

export const atlasScenes = {
  forever: { art: `${L}/forever-old-road-20261111.webp`, position: "70% 38%", og: [0.7, 0.38] },
  foreverCrafts: { art: `${L}/forever-crafthall-20261111.webp`, position: "70% 40%", og: [0.7, 0.4] },
  // Forever pages each stand in a place of their own (components/wow/forever/shared/foreverScenes.ts).
  foreverDungeons: { art: "/images/wow/forever/scenes/dwarven-gate.webp", position: "79% 10%", og: [0.77, 0.32] },
  foreverRaids: { art: "/images/wow/forever/raids/teldrassil-harbor.webp", position: "66% 80%", og: [0.65, 0.3] },
  foreverClasses: { art: `${L}/talents-wow.webp`, position: "70% 40%", og: [0.6, 0.45] },
  foreverLibrary: { art: `${L}/archive.webp`, position: "70% 40%", og: [0.6, 0.45] },
  talents: { art: `${L}/talents-hall-20261106.webp`, position: "70% 40%", og: [0.7, 0.4] },
  wow: { art: `${L}/wow-azeroth-vista-20261106.webp`, position: "70% 40%", og: [0.7, 0.4] },
  raids: { art: "/assets/wow/raids/midnight/backgrounds/the-voidspire-scene.webp", position: "center 30%", og: [0.5, 0.35] },
  venomousAbyss: { art: "/assets/wow/mythic/backgrounds/altar.webp", position: "center 35%", og: [0.5, 0.4] },
  venomousBoss: { art: "/assets/wow/mythic/backgrounds/altar.webp", position: "center 45%", og: [0.5, 0.4] },
  sporefall: { art: `${L}/raid-wow-optimized.webp`, position: "center 40%", og: [0.5, 0.4] },
  mythicPlus: { art: "/assets/wow/mythic/ruby-depth-v3-light-fast.webp", position: "center 30%", og: [0.5, 0.4] },
  mythicSeasons: { art: "/assets/wow/mythic/backgrounds/nalorakk.webp", position: "center 40%", og: [0.5, 0.4] },
  dungeons: { art: "/assets/wow/mythic/backgrounds/nalorakk.webp", position: "center 40%", og: [0.5, 0.4] },
  lairs: { art: `${L}/lairs-grotto-20261106.webp`, position: "72% 40%", og: [0.7, 0.4] },
  classes: { art: `${L}/classes-heroes-20261106.webp`, position: "68% 62%", og: [0.5, 0.4] },
  delves: { art: `${L}/dungeon.webp`, position: "center 45%", og: [0.5, 0.45] },
  tierLists: { art: `${L}/tier-lists-war-room-20261106.webp`, position: "70% 45%", og: [0.68, 0.45] },
  archive: { art: `${L}/library-violet-citadel-20261106.webp`, position: "70% 40%", og: [0.7, 0.4] },
  archiveDeep: { art: `${L}/library-violet-citadel-20261106.webp`, position: "70% 40%", og: [0.7, 0.4] },
  library: { art: `${L}/library-violet-citadel-20261106.webp`, position: "70% 40%", og: [0.7, 0.4] },
  articles: { art: `${L}/whats-new-silvermoon-20261106.webp`, position: "72% 35%", og: [0.72, 0.35] },
  transmog: { art: `${L}/transmog-wardrobe-20261106.webp`, position: "72% 40%", og: [0.72, 0.4] },
  login: { art: "/assets/wow/character-book/intro/varok-home-background-v2.webp", position: "center 30%", og: [0.5, 0.3] },
  lost: { art: `${L}/lost-battlefield-20261106.webp`, position: "70% 40%", og: [0.7, 0.4] },
} as const satisfies Record<string, AtlasScene>;

export type AtlasSceneId = keyof typeof atlasScenes;
