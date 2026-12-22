import { createAtlasIcon, tint } from "./AtlasIcon";

/** A solid mark (eye, dot, particle) in the line colour. */
const solid = { fill: "currentColor", stroke: "none" } as const;

/* ── Roles ─────────────────────────────────────────────────────────────── */

/** Tank: a heater shield with a centre rib. */
export const TankIcon = /*#__PURE__*/ createAtlasIcon("tank", <>
  <path d="M12 3C9.5 5 7 5.5 4 5V11.5C4 16 7 19.5 12 21Z" {...tint} stroke="none" />
  <path d="M12 3C9.5 5 7 5.5 4 5V11.5C4 16 7 19.5 12 21C17 19.5 20 16 20 11.5V5C17 5.5 14.5 5 12 3Z" />
  <path d="M12 3V21" />
</>);

/** Healer: a broad cross. */
export const HealerIcon = /*#__PURE__*/ createAtlasIcon("healer", (
  <path d="M9 4.5A1 1 0 0 1 10 3.5H14A1 1 0 0 1 15 4.5V9H19.5A1 1 0 0 1 20.5 10V14A1 1 0 0 1 19.5 15H15V19.5A1 1 0 0 1 14 20.5H10A1 1 0 0 1 9 19.5V15H4.5A1 1 0 0 1 3.5 14V10A1 1 0 0 1 4.5 9H9Z" {...tint} />
));

/** Damage dealer: two crossed swords. */
export const DamageIcon = /*#__PURE__*/ createAtlasIcon("damage", <>
  <path d="M2.5 2.5L6 3.5L17 14.5L14.5 17L3.5 6Z" {...solid} />
  <path d="M21.5 2.5L18 3.5L13 8.5L15.5 11L20.5 6ZM11 15.5L8.5 13L7 14.5L9.5 17Z" {...solid} />
  <path d="M18.5 13L13.5 18M16 16L20.5 20.5M5.5 13L10.5 18M8 16L3.5 20.5" />
</>);

/** Melee: one broad sword and the trace of its swing. */
export const MeleeIcon = /*#__PURE__*/ createAtlasIcon("melee", <>
  <path d="M20.5 3.5L16.5 4.5L7 14L10 17L19.5 7.5Z" {...tint} />
  <path d="M5 12L12 19M8.5 15.5L4 20" />
  <path d="M15.5 20C18.5 18.5 20.5 16 21 12.5" />
</>);

/** Ranged: a bow with an arrow. */
export const RangedIcon = /*#__PURE__*/ createAtlasIcon("ranged", <>
  <path d="M4 7.5L5.5 4.5C13 3.5 20.5 11 19.5 18.5L16.5 20" />
  <path d="M4 7.5L16.5 20" strokeWidth={1.25} />
  <path d="M3.5 20.5L20.5 3.5M16 3.5H20.5V8" />
</>);

/* ── Answers to a spell ────────────────────────────────────────────────── */

/** Interrupt: a half-filled cast bar broken by a bolt. */
export const InterruptIcon = /*#__PURE__*/ createAtlasIcon("interrupt", <>
  <path d="M8.5 13H4A2 2 0 0 0 2 15V18A2 2 0 0 0 4 20H8.5Z" {...solid} />
  <path d="M16 14H19.5A1.5 1.5 0 0 1 21 15.5V17.5A1.5 1.5 0 0 1 19.5 19H16Z" />
  <path d="M14.5 2.5L8 10.5H11.5L10.5 20L16.5 8.5H13Z" {...solid} />
</>);

/** Dispel: the ring around an ally's spark comes apart. */
export const DispelIcon = /*#__PURE__*/ createAtlasIcon("dispel", <>
  <path d="M12 6.5C12.5 10.5 13.5 11.5 17.5 12C13.5 12.5 12.5 13.5 12 17.5C11.5 13.5 10.5 12.5 6.5 12C10.5 11.5 11.5 10.5 12 6.5Z" {...tint} />
  <path d="M7.5 5A8.5 8.5 0 0 0 9.5 21M16.5 19A8.5 8.5 0 0 0 14.5 3" />
</>);

/** Purge: an enemy's magic cut in half. */
export const PurgeIcon = /*#__PURE__*/ createAtlasIcon("purge", <>
  <path d="M12.5 7.5C11.5 6.5 11 5 10.5 3C10 8 8 10 3 10.5C5 11 6.5 11.5 7.5 12.5" {...tint} />
  <path d="M11.5 16.5C12.5 17.5 13 19 13.5 21C14 16 16 14 21 13.5C19 13 17.5 12.5 16.5 11.5" {...tint} />
  <path d="M20 4L4 20" />
</>);

/** Enrage: a flame with angry eyes. */
export const EnrageIcon = /*#__PURE__*/ createAtlasIcon("enrage", <>
  <path d="M12.5 3C13 6 17 7.5 18.5 11C20.5 16 17 21 12 21C7 21 3.5 16.5 5.5 11.5C6 10 6.5 9 6.5 7.5C8 8 9 9 9.5 10C11.5 8 12.5 6 12.5 3Z" {...tint} />
  <path d="M8 13L10.5 15.5M16 13L13.5 15.5" />
</>);

/** Stop: a stunned head seeing stars. */
export const StopIcon = /*#__PURE__*/ createAtlasIcon("stop", <>
  <circle cx={12} cy={16} r={5} {...tint} />
  <path d="M9.5 16H10.5M13.5 16H14.5" />
  <path d="M12 2L13 4L15 5L13 6L12 8L11 6L9 5L11 4ZM5 5.5L6 7.5L8 8.5L6 9.5L5 11.5L4 9.5L2 8.5L4 7.5ZM19 5.5L20 7.5L22 8.5L20 9.5L19 11.5L18 9.5L16 8.5L18 7.5Z" {...solid} />
</>);

/** Dodge: a leap out of the danger on the ground. */
export const DodgeIcon = /*#__PURE__*/ createAtlasIcon("dodge", <>
  <path d="M3 17A6 4 0 1 0 15 17A6 4 0 1 0 3 17Z" {...tint} />
  <path d="M9 17C9 7.5 12 4 15 4C17.5 4 18 7 18 12.5M15 10L18 13L21 10" />
</>);

/** Defensive: a shield that holds against a hit. */
export const DefensiveIcon = /*#__PURE__*/ createAtlasIcon("defensive", <>
  <path d="M9 7C7 8.5 5 9 3 9V13.5C3 17.5 5.5 20 9 21C12.5 20 15 17.5 15 13.5V9C13 9 11 8.5 9 7Z" {...tint} />
  <path d="M13.5 5L14.5 3M17 7L20 4M19 10.5L21 9.5" />
</>);

/* ── Where to stand ────────────────────────────────────────────────────── */

/** Spread: three ways apart. */
export const SpreadIcon = /*#__PURE__*/ createAtlasIcon("spread", <>
  <circle cx={12} cy={13.5} r={2.5} {...solid} />
  <path d="M12 9V3M8.5 6.5L12 3L15.5 6.5" />
  <path d="M8.5 15.5L3.5 18.5M4.5 14L3.5 18.5L8 19.5" />
  <path d="M15.5 15.5L20.5 18.5M19.5 14L20.5 18.5L16 19.5" />
</>);

/** Stack: the group closes up. */
export const StackIcon = /*#__PURE__*/ createAtlasIcon("stack", <>
  <circle cx={12} cy={9} r={2.5} {...solid} />
  <circle cx={9.5} cy={14} r={2.5} {...solid} />
  <circle cx={14.5} cy={14} r={2.5} {...solid} />
  <path d="M3 6.5L5.5 12L3 17.5M21 6.5L18.5 12L21 17.5" />
</>);

/** Frontal: a cone in front of the enemy. */
export const FrontalIcon = /*#__PURE__*/ createAtlasIcon("frontal", <>
  <path d="M7.5 13L9 3C15.5 3.5 20.5 8.5 21 15L11 16.5" {...tint} />
  <circle cx={5.5} cy={18.5} r={2.75} {...solid} />
</>);

/* ── Enemies ───────────────────────────────────────────────────────────── */

/** Adds: one more small enemy. */
export const AddsIcon = /*#__PURE__*/ createAtlasIcon("adds", <>
  <path d="M3.5 7C3 10 4 11.5 5.5 12.5C5 17 7 21 10 21C13 21 15 17 14.5 12.5C16 11.5 17 10 16.5 7C15 9 13 9.5 10 9.5C7 9.5 5 9 3.5 7Z" {...tint} />
  <path d="M8 14.5L9 15M12 14.5L11 15M18.5 3V8M16 5.5H21" />
</>);

/** Bloodlust: blood and haste. */
export const BloodlustIcon = /*#__PURE__*/ createAtlasIcon("bloodlust", <>
  <path d="M8.5 4C10.5 8 14 11 14 15C14 18.5 11.5 21 8.5 21C5.5 21 3 18.5 3 15C3 11 6.5 8 8.5 4Z" {...tint} />
  <path d="M13.5 3L17 7L14.5 10M17.5 3L21 7L17.5 11" />
</>);

/** Boss: a great horned head. */
export const BossIcon = /*#__PURE__*/ createAtlasIcon("boss", <>
  <path d="M6.5 11C3.5 10.5 2 7 3.5 3C5 5.5 7.5 6.5 12 6.5C16.5 6.5 19 5.5 20.5 3C22 7 20.5 10.5 17.5 11" />
  <path d="M6 11L7 16.5L9.5 18V21H14.5V18L17 16.5L18 11C17 8 14.5 6.5 12 6.5C9.5 6.5 7 8 6 11Z" {...tint} />
  <path d="M9 11.5L11 13.5M15 11.5L13 13.5" />
</>);

/** Elite: a star over rank chevrons. */
export const EliteIcon = /*#__PURE__*/ createAtlasIcon("elite", <>
  <path d="M12 2L13.5 5.5L17.5 6L14.5 8.5L15.5 12L12 10L8.5 12L9.5 8.5L6.5 6L10.5 5.5Z" {...solid} />
  <path d="M4.5 12.5L12 16.5L19.5 12.5M4.5 17L12 21L19.5 17" />
</>);

/** Pull: a pack led away. */
export const PullIcon = /*#__PURE__*/ createAtlasIcon("pull", <>
  <circle cx={14} cy={5.5} r={2.5} {...solid} />
  <circle cx={14} cy={18.5} r={2.5} {...solid} />
  <circle cx={19.5} cy={12} r={2.5} {...solid} />
  <path d="M14 12H3M7.5 7.5L3 12L7.5 16.5" />
</>);

/* ── Mythic+ ───────────────────────────────────────────────────────────── */

/** Keystone: a key cut from a rune stone. */
export const KeystoneIcon = /*#__PURE__*/ createAtlasIcon("keystone", <>
  <path d="M8 3L13 5L14 10.5L10.5 14.5L5 13.5L3 8.5Z" {...tint} />
  <path d="M8 6.5L10 8.5L8 10.5L6 8.5Z" {...solid} />
  <path d="M12 12.5L20.5 21M20.5 15.5L17.5 18M17 12.5L14.5 15" />
</>);

/** Timer: a stopwatch with the time already gone. */
export const TimerIcon = /*#__PURE__*/ createAtlasIcon("timer", <>
  <path d="M12 13.5V6A7.5 7.5 0 0 1 18.5 17.25Z" {...tint} stroke="none" />
  <circle cx={12} cy={13.5} r={7.5} />
  <path d="M12 13.5V9.5M9.5 3H14.5M12 3V6M18.5 5.5L20 7" />
</>);

/** Affix: a rune on a diamond. */
export const AffixIcon = /*#__PURE__*/ createAtlasIcon("affix", <>
  <path d="M12 3L21 12L12 21L3 12Z" {...tint} />
  <path d="M8.5 10C8.5 12.5 10 13.5 12 13.5C14 13.5 15.5 12.5 15.5 10M12 8V17" />
</>);

/** Enemy forces: an enemy inside a filling ring. */
export const ForcesIcon = /*#__PURE__*/ createAtlasIcon("forces", <>
  <path d="M12 3A9 9 0 1 1 3 12" />
  <path d="M7.5 6.5C7 9 7.5 10.5 8.5 11.5C8.5 15 10 17 12 17C14 17 15.5 15 15.5 11.5C16.5 10.5 17 9 16.5 6.5C15.5 8 14 8.5 12 8.5C10 8.5 8.5 8 7.5 6.5Z" {...solid} />
</>);

/** Route: waypoints on the way to a map pin. */
export const RouteIcon = /*#__PURE__*/ createAtlasIcon("route", <>
  <path d="M5 19L9 11L15 16L17.5 11.5" />
  <circle cx={5} cy={19} r={2} {...solid} />
  <circle cx={9} cy={11} r={2} {...solid} />
  <circle cx={15} cy={16} r={2} {...solid} />
  <path d="M17.5 11.5C15.5 9 14 7.5 14 6.5A3.5 3.5 0 0 1 21 6.5C21 7.5 19.5 9 17.5 11.5Z" {...tint} />
</>);

/** Entrance: a dungeon gate and the way in. */
export const EntranceIcon = /*#__PURE__*/ createAtlasIcon("entrance", <>
  <path d="M7.5 20.5V11.5A4.5 4.5 0 0 1 16.5 11.5V20.5Z" {...tint} stroke="none" />
  <path d="M3.5 20.5V11.5A8.5 8.5 0 0 1 20.5 11.5V20.5" />
  <path d="M12 21V11M8.5 14L12 10.5L15.5 14" />
</>);

/** Loot: a treasure chest. */
export const LootIcon = /*#__PURE__*/ createAtlasIcon("loot", <>
  <path d="M3 11.5V9A4.5 4.5 0 0 1 7.5 4.5H16.5A4.5 4.5 0 0 1 21 9V11.5" />
  <path d="M3 11.5H21V19.5H3Z" {...tint} />
  <path d="M10 10H14V14.5H10Z" />
</>);

/** Death: a skull. */
export const DeathIcon = /*#__PURE__*/ createAtlasIcon("death", <>
  <path d="M8 17.5L4.5 15.5C3.5 14 3 12.5 3 11C3 6.5 7 3 12 3C17 3 21 6.5 21 11C21 12.5 20.5 14 19.5 15.5L16 17.5V21H8Z" {...tint} />
  <circle cx={8.5} cy={11.5} r={1.75} {...solid} />
  <circle cx={15.5} cy={11.5} r={1.75} {...solid} />
  <path d="M12 18.5V21" />
</>);
