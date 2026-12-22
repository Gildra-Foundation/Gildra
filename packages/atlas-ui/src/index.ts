/**
 * @gildra/atlas-ui — the Gildra atlas kit: building blocks of every inner page
 * (roadmap item 82). Server components with client islands, styled only through
 * the --atlas-* tokens (app/styles/atlas-theme.css). Catalogue and rules:
 * packages/atlas-ui/README.md. No app imports (ESLint): the app adapts the kit
 * in components/atlas (AtlasFrame with scenes and the legal line).
 */
export { AtlasFrameFooter, AtlasFrameShell, type AtlasFrameShellProps } from "./AtlasFrameShell";
export { AtlasHero } from "./AtlasHero";
export { AtlasStats, type AtlasStat } from "./AtlasStats";
export { AtlasSection } from "./AtlasSection";
export { AtlasPanel } from "./AtlasPanel";
export { AtlasCard, type AtlasCardImage, type AtlasCardMeta } from "./AtlasCard";
export { AtlasBadge, type AtlasBadgeTone } from "./AtlasBadge";
export { AtlasButton, AtlasLinkButton } from "./AtlasButton";
export { AtlasBreadcrumbs, type AtlasCrumb } from "./AtlasBreadcrumbs";
export { AtlasEmblem } from "./AtlasEmblem";
export { AtlasNotice } from "./AtlasNotice";
export { AtlasMetaList, type AtlasMetaItem } from "./AtlasMetaList";
export { AtlasGrid } from "./AtlasGrid";
export { AtlasAnchorNav, type AtlasAnchor } from "./AtlasAnchorNav";
export { formatAtlasDate, formatSeason, pluralRu, type AtlasLocale } from "./format";
export { AtlasTile } from "./AtlasTile";
export { AtlasInstanceCard, AtlasInstanceLinks, type AtlasInstanceLink } from "./AtlasInstanceCard";
export { AtlasFrameRail, AtlasPictureFrame, type AtlasFrameKit } from "./AtlasPictureFrame";
export { AtlasFillGrid } from "./AtlasFillGrid";
export { AtlasSplit } from "./AtlasSplit";
export { AtlasWorkbench } from "./AtlasWorkbench";
export { AtlasTimeline } from "./AtlasTimeline";
export { AtlasMoney } from "./AtlasMoney";
export { AtlasRelatedLinks, type AtlasRelatedLink } from "./AtlasRelatedLinks";
export { AtlasDisclosure } from "./AtlasDisclosure";
export { AtlasTable, type AtlasColumn } from "./AtlasTable";
export { AtlasTabs, type AtlasTab } from "./AtlasTabs";
export { AtlasField, AtlasInput, AtlasSelect, AtlasCheckbox, AtlasRange } from "./AtlasField";
export { AtlasTooltip } from "./AtlasTooltip";
export { AtlasSwitch } from "./AtlasSwitch";
export { AtlasSegmented } from "./AtlasSegmented";
export { AtlasEmpty, AtlasError, AtlasSkeleton } from "./AtlasState";
export { AtlasDialog } from "./AtlasDialog";
export { notify } from "./toast";
export { AtlasShareButton } from "./AtlasShareButton";
export { AtlasPagination } from "./AtlasPagination";
export { AtlasChart, type AtlasChartDatum } from "./AtlasChart";
export { artPlaceholder, configureArtPlaceholders } from "./placeholders";
export { AtlasSwap } from "./AtlasSwap";
export { AtlasGlide, useGlide } from "./AtlasGlide";
export { glide, motionAllowed, settle, stepBetween } from "./motion";
export { lessMotion, motionPreferenceScript, setSiteMotionReduced, siteMotionReduced, subscribeSiteMotion, MOTION_STORAGE_KEY } from "./motionPreference";
