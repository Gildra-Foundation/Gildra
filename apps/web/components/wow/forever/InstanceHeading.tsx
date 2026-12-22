import { dungeonAccess } from "./dungeonAccess";
import { StartRun } from "../shared/dungeons/RunControls";
import { EntranceMap } from "./EntranceMap";
import { dungeonText } from "../shared/dungeons/dungeonCopy";
import { p, type Lang } from "@/lib/i18n-paths";
import { ForeverHero } from "./shared";
import { hallGuideCopy } from "./hallGuideCopy";
import type { ForeverDungeon } from "./instanceData";
import { dungeonFacts, partySize } from "./instanceFacts";
import entries from "./dungeonEntry.json";
import styles from "./dungeonGuide.module.css";

export function InstanceHeading({ lang, dungeon, floors }: { floors: number[]; lang: Lang; dungeon: ForeverDungeon }) {
  const t = hallGuideCopy[lang];
  const facts = dungeonFacts(dungeon, lang);
  const entry = entries[dungeon.slug as keyof typeof entries];
  const access = dungeonAccess(dungeon.slug, lang);
  return <ForeverHero lang={lang} title={facts.name} eyebrow={facts.location || undefined}
    lede={access ? access[1] + " " + entry.intro[lang] : entry.intro[lang]}
    trail={[{ label: t.dungeons, href: p(lang, "/wow/forever/dungeons") }, { label: facts.name }]}
    stats={[
      { value: `${dungeon.min}–${dungeon.max}`, label: t.level },
      { value: facts.bosses, label: t.encounters },
      { value: partySize(dungeon.slug), label: t.players },
      ...(entry.time ? [{ value: `${entry.time} ${dungeonText(lang === "ru").minutesSuffix}`, label: t.time }] : []),
    ]}
    actions={<div className={styles.actions}>
      <StartRun floors={floors} slug={dungeon.slug} ru={lang === "ru"} />
      <EntranceMap slug={dungeon.slug} lang={lang} />
    </div>} />;
}
