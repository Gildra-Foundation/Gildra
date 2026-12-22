import { connection } from "next/server";
import { AtlasFrame, AtlasHero } from "@/components/atlas";
import { trail, trailLabel } from "@/lib/routes/registry";
import { runtimeFlags } from "@/lib/flags";
import { RaidCompositionPlanner } from "./RaidCompositionPlanner";
import { raidCompositionCopy } from "./raidCompositionCopy";

/** /wow/raids/composition: a tool page — the specs in a rail, the groups and the coverage beside it. */
export async function RaidCompositionPage({ lang }: { lang: "ru" | "en" }) {
  // Spell names link to library records only while the library is open (a runtime switch).
  await connection();
  const c = raidCompositionCopy[lang];
  return (
    <AtlasFrame lang={lang} scene="raids" dataAttributes={{ "data-raid-composition": true }}>
      <AtlasHero title={c.title} lede={c.lede} breadcrumbs={trail(lang, "raidComposition")} breadcrumbsLabel={trailLabel(lang)} />
      <div style={{ marginTop: "var(--atlas-space-4)" }}>
        <RaidCompositionPlanner lang={lang} libraryOpen={runtimeFlags().catalogPublic} />
      </div>
    </AtlasFrame>
  );
}
