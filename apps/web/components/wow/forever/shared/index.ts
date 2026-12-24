/**
 * The shared parts of the Forever section — the contract is docs/forever/DESIGN.md.
 * Server components import from here. A client component imports a part from its own file
 * (`./shared/ForeverFilters`): through this index it would also bundle the rest.
 * The page frame is `ForeverFrame` (one level up); route states are `ForeverLoading` and
 * `ForeverError` in their own files (they bring the frame).
 */
export { ForeverHero } from "./ForeverHero";
export { ForeverFilters, ForeverSearch, ForeverLevel, ForeverSelect } from "./ForeverFilters";
export { ForeverTabs, ForeverChips } from "./ForeverTabs";
export { ForeverPager } from "./ForeverPager";
export { ForeverIcon } from "./ForeverIcon";
export { ForeverStack, foreverLink, ForeverRows, ForeverRow, ForeverCrests, ForeverCrest, ForeverList, ForeverListRow } from "./ForeverCards";
export { ForeverEmpty, ForeverSkeleton } from "./ForeverStates";
export { sharedCopy } from "./sharedCopy";
