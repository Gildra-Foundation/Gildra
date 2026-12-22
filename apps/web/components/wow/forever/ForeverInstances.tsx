import { AtlasSection } from "@/components/atlas";
import type { Lang } from "@/lib/i18n-paths";
import { dungeonCatalogue } from "./dungeonCatalogue.server";
import { ForeverDungeonCatalog } from "./ForeverDungeonCatalog";
import { ForeverFrame } from "./ForeverFrame";
import { instanceCopy } from "./instanceCopy";
import { RaidCatalog } from "./raids/RaidCatalog";
import { ForeverHero } from "./shared";

export function ForeverInstances({ lang, kind }: { lang: Lang; kind: "raids" | "dungeons" }) {
  const t = instanceCopy[lang];
  if (kind === "raids") return <RaidCatalog lang={lang} />;
  return <ForeverFrame lang={lang} page={kind}>
    <ForeverHero lang={lang} trail={[{ label: t[kind] }]} title={t[kind]} lede={t.dungeonLede} />
    <AtlasSection><ForeverDungeonCatalog lang={lang} dungeons={dungeonCatalogue(lang)} /></AtlasSection>
  </ForeverFrame>;
}
