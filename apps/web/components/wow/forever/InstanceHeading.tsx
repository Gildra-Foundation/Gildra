import { StartRun } from "./RunControls";
import { MapPin } from "lucide-react";
import { AtlasLinkButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasStats } from "@/components/atlas";
import { p, type Lang } from "@/lib/i18n-paths";
import { ForeverHero } from "./shared";
import { hallGuideCopy } from "./hallGuideCopy";
import type { ForeverDungeon } from "./instanceData";
import { dungeonFacts } from "./instanceFacts";
import entries from "./dungeonEntry.json";
import styles from "./dungeonGuide.module.css";

export function InstanceHeading({ lang, dungeon, floors }: { floors: number[]; lang: Lang; dungeon: ForeverDungeon }) {
  const t = hallGuideCopy[lang];
  const facts = dungeonFacts(dungeon, lang);
  const entry = entries[dungeon.slug as keyof typeof entries];
  const ru = lang === "ru";
  return <ForeverHero lang={lang} className={styles.heading} title={facts.name} eyebrow={facts.location || undefined}
    lede={entry.intro[lang]}
    trail={[{ label: t.dungeons, href: p(lang, "/wow/forever/dungeons") }, { label: facts.name }]}
    actions={<div className={styles.departure}>
      <AtlasStats className={styles.headingFacts} items={[
        { value: `${dungeon.min}–${dungeon.max}`, label: t.level },
        { value: String(facts.bosses), label: t.encounters },
        { value: ["blackrock-spire", "kroldok-stronghold"].includes(dungeon.slug) ? "5–10" : "5", label: t.players },
      ]} />
      <div className={styles.links}>
        <StartRun floors={floors} slug={dungeon.slug} ru={ru} />
        <AtlasLinkButton external icon={<MapPin />} href={entry.url}>{ru ? "Вход на карте" : "View entrance"} · {entry.x}, {entry.y}</AtlasLinkButton>
      </div>
    </div>} />;
}
