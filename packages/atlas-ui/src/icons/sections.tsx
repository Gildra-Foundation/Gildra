import { createAtlasIcon, tint } from "./AtlasIcon";

/** A small solid part: a dot, a spark, a tooth. */
const solid = { fill: "currentColor", stroke: "none" } as const;

/* ---------- Sections and tools ---------- */

/** Sword and crystal staff. */
export const ClassesIcon = /*#__PURE__*/ createAtlasIcon("classes", <>
  <path d="M7.25 2.75L9.5 5.75V15H5V5.75z" {...tint} />
  <path d="M3.25 15h8M7.25 15v5.75M17.75 9.5v11.25M15.75 12h4" />
  <path d="M17.75 3l2.5 3-2.5 3.5-2.5-3.5z" fill="currentColor" />
</>);

/** Talent tree with the chosen path filled. */
export const TalentsIcon = /*#__PURE__*/ createAtlasIcon("talents", <>
  <path d="M10 7l-2.75 3M14 7l2.75 3M7.25 14L9.5 16.5M16.75 14l-2.25 2.5" />
  <circle cx="12" cy="5.25" r="2.5" fill="currentColor" />
  <circle cx="5.5" cy="12" r="2.5" fill="currentColor" />
  <circle cx="18.5" cy="12" r="2.5" />
  <rect x="9.5" y="16" width="5" height="5" rx="1" {...tint} />
</>);

/** Ability button inside a loop. */
export const RotationIcon = /*#__PURE__*/ createAtlasIcon("rotation", <>
  <path d="M20.75 11A8.75 8.75 0 0 0 4.5 7.5M3.25 13a8.75 8.75 0 0 0 16.25 3.5M4.5 3v4.5H9M19.5 21v-4.5H15" />
  <rect x="9.5" y="9.5" width="5" height="5" rx="1" fill="currentColor" />
</>);

/** Tier rows, the best one on top and the fullest. */
export const TierListIcon = /*#__PURE__*/ createAtlasIcon("tier-list", <>
  <rect x="2.5" y="3" width="6" height="4.5" rx="1.25" {...solid} />
  <rect x="2.5" y="9.75" width="6" height="4.5" rx="1.25" {...solid} opacity={0.6} />
  <rect x="2.5" y="16.5" width="6" height="4.5" rx="1.25" {...solid} opacity={0.3} />
  <path d="M12 5.25h9M12 12h6M12 18.75h3" />
</>);

/** Dungeon key and a plus. */
export const MythicPlusIcon = /*#__PURE__*/ createAtlasIcon("mythic-plus", <>
  <path d="M8 11.5l4.5 4.5L8 20.5 3.5 16z" {...tint} />
  <path d="M10.5 13.5l10-10M15.5 8.5l3 3M18.5 5.5l2.5 2.5M6 3v6M3 6h6" />
</>);

/** Citadel with two towers and a gate. */
export const RaidsIcon = /*#__PURE__*/ createAtlasIcon("raids", <>
  <path d="M3 20.5v-12l2.75-5 2.75 5v2h2v-2h3v2h2v-2l2.75-5 2.75 5v12z" />
  <path d="M9 20.5v-3a3 3 0 0 1 6 0v3" {...tint} />
</>);

/** Rocky den with eyes and fangs. */
export const LairsIcon = /*#__PURE__*/ createAtlasIcon("lairs", <>
  <path d="M3 20.5L4 11.5 6.5 9 8 5l4.5-2 3.5 2 1.5 3.5L20 11l1 9.5z" />
  <path d="M7.75 10.5l3.5 2v2.25c-2 0-3.5-1.5-3.5-4.25zM16.25 10.5l-3.5 2v2.25c2 0 3.5-1.5 3.5-4.25zM6.75 20.5L8.5 16.5l1.75 4zM13.75 20.5l1.75-4 1.75 4z" {...solid} />
</>);

/** Podium under a crown. */
export const LeaderboardIcon = /*#__PURE__*/ createAtlasIcon("leaderboard", <>
  <path d="M3 20.5V14h6v-3h6v5h6v4.5z" />
  <path d="M9 11h6v9.5H9z" {...tint} />
  <path d="M8.5 3l2 1.5L12 2.5l1.5 2 2-1.5-1 5h-5z" {...solid} />
</>);

/** Popularity curve with a star at its peak. */
export const MetaIcon = /*#__PURE__*/ createAtlasIcon("meta", <>
  <path d="M3.5 3.5v15a2 2 0 0 0 2 2h15" />
  <path d="M7.5 16l3.5-4.5 3 2.5 2.5-4" />
  <path d="M18 2.5l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z" {...solid} />
</>);

/** Party: a tank, a healer, three damage dealers. */
export const CompsIcon = /*#__PURE__*/ createAtlasIcon("comps", <>
  <path d="M7 3.5C8 4.5 9.25 5 11 5v2.5c0 2.5-1.5 4-4 5-2.5-1-4-2.5-4-5V5c1.75 0 3-.5 4-1.5z" {...tint} />
  <path d="M17.5 4.5v7M14 8h7" strokeWidth={2.5} />
  <circle cx="5" cy="18.5" r="2.25" {...solid} /><circle cx="12" cy="18.5" r="2.25" {...solid} /><circle cx="19" cy="18.5" r="2.25" {...solid} />
</>);

/** Auctioneer's gavel. */
export const AuctionIcon = /*#__PURE__*/ createAtlasIcon("auction", <>
  <path d="M10 8.5L14.5 4l5.5 5.5-4.5 4.5z" {...tint} />
  <path d="M9 9.5L15.5 3M14.5 15L21 8.5M12.5 11.5l-9 9M13 20.5h8" />
</>);

/** Anvil and sparks. */
export const ProfessionsIcon = /*#__PURE__*/ createAtlasIcon("professions", <>
  <path d="M8 9.5h13V12c-3 0-4.5 1.5-4.5 3.5 0 1 .5 2 1.5 2.5v2.5H8.5V18c1-.5 1.5-1.5 1.5-2.5 0-1.5-1-2.5-2-2.5-3 0-5-1.5-5-3.5z" {...tint} />
  <path d="M14.5 6V3M18.5 6L20 3.5M10.5 6L9 3.5" />
</>);

/** Hanger with a spark of a changed look. */
export const TransmogIcon = /*#__PURE__*/ createAtlasIcon("transmog", <>
  <path d="M12 10.5l8.5 6.5c1 1 .5 2.5-1 2.5h-15c-1.5 0-2-1.5-1-2.5z" {...tint} />
  <path d="M12 10.5V8.75A2.5 2.5 0 1 0 9.5 6" />
  <path d="M18.5 3l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z" {...solid} />
</>);

/** Hero in a helm and pauldrons. */
export const CharactersIcon = /*#__PURE__*/ createAtlasIcon("characters", <>
  <path d="M7 7.5a5 5 0 0 1 10 0v5l-3.75 2V10h2V8.25h-6.5V10h2v4.5L7 12.5z" {...solid} />
  <path d="M3 20.5V17c0-2 1-3 3-3.5L12 18l6-4.5c2 .5 3 1.5 3 3.5v3.5z" {...tint} />
</>);

/** Shield over a sword. */
export const GearIcon = /*#__PURE__*/ createAtlasIcon("gear", <>
  <path d="M13.5 7.5l6 2v4c0 3-2 5-6 6.5-4-1.5-6-3.5-6-6.5v-4z" {...tint} />
  <path d="M3.5 3.5L7.5 7.5M4.5 9.5l5-5M18.5 18.5L21 21" />
</>);

/** Map sheet with a route to the cross. */
export const WorldMapIcon = /*#__PURE__*/ createAtlasIcon("world-map", <>
  <path d="M3 5.5c3-2 6-2 9 0s6 2 9 0v13c-3 2-6 2-9 0s-6-2-9 0z" {...tint} />
  <path d="M14.5 11l3 3M17.5 11l-3 3M6.5 14.5L7 13M9.5 10.5h1.5" />
</>);

/** Tomes on a shelf. */
export const LibraryIcon = /*#__PURE__*/ createAtlasIcon("library", <>
  <path d="M3.5 4h4.5v16.5H3.5zM8 7h4.5v13.5H8z" {...tint} />
  <path d="M13 8.5l4-1.5 4 12.5-3.5 1zM3.5 16h9" />
</>);

/** Backpack. */
export const ItemsIcon = /*#__PURE__*/ createAtlasIcon("items", <>
  <path d="M4.5 11a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v7.5a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2z" {...tint} />
  <path d="M9 6V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1M4.5 13H10M14 13h5.5" />
  <rect x="10" y="11.5" width="4" height="4" rx="1" />
</>);

/** Fireball. */
export const SpellsIcon = /*#__PURE__*/ createAtlasIcon("spells", <>
  <path d="M5.5 11.5C8 9.5 10 7 10 3c2 1 2.5 2.5 2.5 4.5C15 6.5 18 5 21 3c-2 3-3.5 6-4.5 8.5 2 0 3.5.5 4.5 2.5-4 0-6 2-8.5 4.5a5 5 0 1 1-7-7z" {...tint} />
  <path d="M11.5 14.5A2.5 2.5 0 1 1 9 12" />
</>);

/** Quest scroll. */
export const QuestsIcon = /*#__PURE__*/ createAtlasIcon("quests", <>
  <path d="M6 5v14h12V5z" {...tint} />
  <path d="M4 4.25h16M4 19.75h16" strokeWidth={2.5} />
  <path d="M10.75 8h2.5l-.5 4.5h-1.5z" fill="currentColor" strokeWidth={1} />
  <circle cx="12" cy="15.25" r="1.25" {...solid} />
</>);

/** Someone with a quest for you. */
export const NpcsIcon = /*#__PURE__*/ createAtlasIcon("npcs", <>
  <circle cx="9.25" cy="9.25" r="3.5" />
  <path d="M3 20.5c0-3.5 2.5-5.25 6.25-5.25S15.5 17 15.5 20.5z" {...tint} />
  <path d="M18 3.25h2.5L20 9h-1.5z" fill="currentColor" strokeWidth={1} />
  <circle cx="19.25" cy="12" r="1.25" {...solid} />
</>);

/** Horse head. */
export const MountsIcon = /*#__PURE__*/ createAtlasIcon("mounts", <>
  <path d="M12 3l1.5 2.5c4.5 1 7 5 7 9.5v5.5H9.5c0-3.5 3-5 3-8.5-1.5 1-3 1.5-5 1.5l-2 2L3 13l1-3 4.5-4z" {...tint} />
  <circle cx="10" cy="9" r="1" {...solid} />
</>);

/** Paw print. */
export const PetsIcon = /*#__PURE__*/ createAtlasIcon("pets", <>
  <path d="M12 11.5c2.5 0 5 3 5 5.5 0 2-1.5 3.5-3 3.5-1 0-1-.5-2-.5s-1 .5-2 .5c-1.5 0-3-1.5-3-3.5 0-2.5 2.5-5.5 5-5.5z" {...tint} />
  <ellipse cx="4.75" cy="11" rx="1.5" ry="2" /><ellipse cx="9" cy="5.5" rx="1.5" ry="2" />
  <ellipse cx="15" cy="5.5" rx="1.5" ry="2" /><ellipse cx="19.25" cy="11" rx="1.5" ry="2" />
</>);

/** Medal. */
export const AchievementsIcon = /*#__PURE__*/ createAtlasIcon("achievements", <>
  <path d="M10 9L7 3h10l-3 6" />
  <circle cx="12" cy="15" r="6" {...tint} />
  <path d="M12 11l1.25 2.75L16 14l-2 2 .5 3-2.5-1.5L9.5 19l.5-3-2-2 2.75-.25z" {...solid} />
</>);

/** Place on the map with its mountains. */
export const ZonesIcon = /*#__PURE__*/ createAtlasIcon("zones", <>
  <path d="M12 21c4.5-4 7.5-7 7.5-10.75a7.5 7.5 0 0 0-15 0C4.5 14 7.5 17 12 21z" />
  <path d="M8 13l2.75-5 2 3 1-1.5L16 13z" fill="currentColor" strokeWidth={1} />
</>);

/** Formula sheet. */
export const RecipesIcon = /*#__PURE__*/ createAtlasIcon("recipes", <>
  <path d="M4.5 3.5H15L19.5 8v12.5h-15z" />
  <path d="M10.5 8v3.5L8 16.5h8l-2.5-5V8" {...tint} />
  <path d="M9.5 8h5" />
</>);

/** Quill and a line. */
export const ArticlesIcon = /*#__PURE__*/ createAtlasIcon("articles", <>
  <path d="M8 16C7 9.5 12 3.5 20.5 3.5c0 8-5 13-12.5 12.5z" {...tint} />
  <path d="M3.5 20.5L14 10M11.5 20.5h9" />
</>);

/** Crier's horn. */
export const NewsIcon = /*#__PURE__*/ createAtlasIcon("news", <>
  <path d="M3 9h4.5L16.5 4v15L7.5 14H3z" {...tint} />
  <path d="M6 14l1 6h3l-1-5M19.5 9c1.5 1.5 1.5 3.5 0 5" />
</>);

/** Endless. */
export const ForeverIcon = /*#__PURE__*/ createAtlasIcon("forever", <>
  <path d="M12 12c-1.5-3-3-4.25-4.75-4.25a4.25 4.25 0 0 0 0 8.5C9 16.25 10.5 15 12 12s3-4.25 4.75-4.25a4.25 4.25 0 0 1 0 8.5C15 16.25 13.5 15 12 12z" {...tint} />
</>);

/** Pagoda above the mists. */
export const MistsIcon = /*#__PURE__*/ createAtlasIcon("mists", <>
  <path d="M3.5 10c4-.5 7-2.5 8.5-6.5 1.5 4 4.5 6 8.5 6.5z" {...tint} />
  <path d="M7.5 10v4M16.5 10v4M3 17c1.5-1.5 3-1.5 4.5 0s3 1.5 4.5 0 3-1.5 4.5 0 3 1.5 4.5 0M7.5 20.5h9" />
</>);

/* ---------- Equipment slots ---------- */

export const HeadSlotIcon = /*#__PURE__*/ createAtlasIcon("slot-head", <>
  <path d="M5 10.5c0-4.5 3-7.5 7-7.5s7 3 7 7.5V18l-5 2.5V14l2.5-1v-2h-9v2l2.5 1v6.5L5 18z" {...tint} />
  <path d="M12 3v4.5" />
</>);

export const NeckSlotIcon = /*#__PURE__*/ createAtlasIcon("slot-neck", <>
  <path d="M4 3.5c0 5 2.5 8.5 8 9 5.5-.5 8-4 8-9" />
  <path d="M12 12.5l3.5 4.25L12 21l-3.5-4.25z" {...tint} />
</>);

export const ShoulderSlotIcon = /*#__PURE__*/ createAtlasIcon("slot-shoulder", <>
  <circle cx="12" cy="5.5" r="2.5" />
  <path d="M8.5 11C5 10 3 12.5 3 16.5l5 1c-.25-2.5 0-4.5.5-6.5zM15.5 11c3.5-1 5.5 1.5 5.5 5.5l-5 1c.25-2.5 0-4.5-.5-6.5z" fill="currentColor" />
  <path d="M8.5 11c2 1 5 1 7 0M8 17.5v3h8v-3" />
</>);

export const BackSlotIcon = /*#__PURE__*/ createAtlasIcon("slot-back", <>
  <path d="M8.5 7C7 8 5.5 10 5 13L3 20.5h18L19 13c-.5-3-2-5-3.5-6" {...tint} />
  <path d="M12 8.5l-3 12M12 8.5l3 12" />
  <path d="M12 8.5c-4-1-4.5-5.5 0-5.5s4 4.5 0 5.5z" />
</>);

export const ChestSlotIcon = /*#__PURE__*/ createAtlasIcon("slot-chest", <>
  <path d="M7 3.5h2.5c0 2 1 3 2.5 3s2.5-1 2.5-3H17c0 3.5 1 5.5 3.5 6 0 2-.5 3.5-2 4.5v5c-3.5 2-9.5 2-13 0v-5c-1.5-1-2-2.5-2-4.5C6 9 7 7 7 3.5z" {...tint} />
  <path d="M5.5 14l6.5 2 6.5-2M12 10v10.5" />
</>);

export const WristSlotIcon = /*#__PURE__*/ createAtlasIcon("slot-wrist", <>
  <path d="M9 8.5V6a1.5 1.5 0 0 1 3 0V4.5a1.5 1.5 0 0 1 3 0V6a1.5 1.5 0 0 1 3 0v3.5c0 1.25-.5 2-1.5 3h-6L6 9" />
  <path d="M8.5 14.5h9l1.25 6.5H7.25z" {...solid} />
</>);

export const HandsSlotIcon = /*#__PURE__*/ createAtlasIcon("slot-hands", <>
  <path d="M8 11V6.5a1.75 1.75 0 0 1 3.5 0V4.75a1.75 1.75 0 0 1 3.5 0V6.5a1.75 1.75 0 0 1 3.5 0V13c0 1.5-.5 2.5-1.5 3.5H9.5L4.5 12a1.6 1.6 0 0 1 2.25-2.25z" {...tint} />
  <path d="M11.5 6.5v4M15 6.5v4" />
  <path d="M8.5 16.5H18l1 4H7.5z" />
</>);

export const WaistSlotIcon = /*#__PURE__*/ createAtlasIcon("slot-waist", <>
  <path d="M7.5 9.5c-1.5 0-3-.5-4.5-1V15c1.5.5 3 1 4.5 1M16.5 9.5c1.5 0 3-.5 4.5-1V15c-1.5.5-3 1-4.5 1" />
  <rect x="7.5" y="7.5" width="9" height="10" rx="2" {...tint} />
  <path d="M12 9.5l2.25 3-2.25 3-2.25-3z" {...solid} />
</>);

export const LegsSlotIcon = /*#__PURE__*/ createAtlasIcon("slot-legs", <>
  <path d="M7 3h10l2 17.5h-5.5L12 10l-1.5 10.5H5z" {...tint} />
  <path d="M6.5 6.5h11M5.75 14h5.5M12.75 14h5.5" />
</>);

export const FeetSlotIcon = /*#__PURE__*/ createAtlasIcon("slot-feet", <>
  <path d="M6 3.5h9.5L15 11.5c.5 1.5 5.5 2 5.5 6v3h-16v-4c1.5-3 2-5.5 1.5-13z" {...tint} />
  <path d="M6.25 7.5h9M4.5 17.5h16" />
</>);

export const RingSlotIcon = /*#__PURE__*/ createAtlasIcon("slot-ring", <>
  <path d="M9 8.5a6.25 6.25 0 1 0 6 0" />
  <path d="M9.5 3h5L17 5.5 12 10 7 5.5z" {...tint} />
</>);

export const TrinketSlotIcon = /*#__PURE__*/ createAtlasIcon("slot-trinket", <>
  <circle cx="12" cy="14" r="7" {...tint} />
  <path d="M12 9.5c2 2.5 2 6.5 0 9-2-2.5-2-6.5 0-9z" {...solid} />
  <path d="M10 7V5a2 2 0 0 1 4 0v2" />
</>);

export const MainHandSlotIcon = /*#__PURE__*/ createAtlasIcon("slot-main-hand", <>
  <path d="M20.5 3.5l-1 4.5L10 17.5 6.5 14 16 4.5z" {...tint} />
  <path d="M4.5 12l7.5 7.5M7.5 16.5l-4 4" />
</>);

export const OffHandSlotIcon = /*#__PURE__*/ createAtlasIcon("slot-off-hand", <>
  <path d="M12 3c2.5 2 5 2.5 8 2.5v6h-8zM12 21c-5-2-8-5-8-9.5h8z" fill="currentColor" fillOpacity={0.35} stroke="none" />
  <path d="M12 3c2.5 2 5 2.5 8 2.5v6c0 4.5-3 7.5-8 9.5-5-2-8-5-8-9.5v-6c3 0 5.5-.5 8-2.5z" />
  <path d="M12 3v18M4 11.5h16" />
</>);
