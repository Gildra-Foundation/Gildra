import type { ReactNode } from "react";
import { AtlasPanel } from "@gildra/atlas-ui/AtlasPanel";
import type { Lang } from "@/lib/i18n-paths";
import { ForeverFrame } from "../ForeverFrame";
import { ForeverHero } from "./ForeverHero";
import { ForeverSkeleton } from "./ForeverStates";
import type { ForeverPageId } from "./foreverScenes";

/** The loading page of a Forever route (loading.tsx): the page's scene, its title as a stand-in and the panel with a skeleton. */
export function ForeverLoading({ lang, page, title, variant = "rows", count = 6 }: { lang: Lang; page: ForeverPageId; title: ReactNode; variant?: "lines" | "cards" | "rows"; count?: number }) {
  return <ForeverFrame lang={lang} page={page}>
    <ForeverHero lang={lang} title={title} placeholder />
    <AtlasPanel><ForeverSkeleton lang={lang} variant={variant} count={count} /></AtlasPanel>
  </ForeverFrame>;
}
