import styles from "./dungeonGuide.module.css";
import { dungeonText } from "../shared/dungeons/dungeonCopy";
import { chapter } from "./ChapterTitle";
import { AtlasSection } from "@/components/atlas";
import { p, type Lang } from "@/lib/i18n-paths";
import { ForeverArtCard, ForeverArtGrid } from "./shared";
import { instanceArt, instanceDoorPosition } from "./instanceArt";
import { allDungeons, dungeonFacts } from "./instanceFacts";
import { RunProgress } from "../shared/dungeons/RunControls";

export function DungeonNext({ slug, total, lang }: { slug: string; total: number; lang: Lang }) {
  const here = allDungeons.find(d => d.slug === slug)!;
  const next = allDungeons.find(d => d.min > here.min);
  const distance = (d: typeof here) => Math.abs(d.min - here.min) + Math.abs(d.max - here.max);
  const peers = allDungeons.filter(d => d !== here && d !== next).sort((a, b) => distance(a) - distance(b));
  const picks = next ? [next, ...peers.slice(0, 2)] : peers.slice(0, 3);
  const ru = lang === "ru";
  const title = dungeonText(ru).whereToGoNext;
  return <AtlasSection id="next" title={chapter("next", title)}>
    <RunProgress slug={slug} ru={ru} total={total} />
    <ForeverArtGrid className={styles.recommendations} label={title} min={240} fit>
      {picks.map(dungeon => {
        const d = dungeonFacts(dungeon, lang);
        return <ForeverArtCard key={d.slug} href={p(lang, `/wow/forever/dungeons/${d.slug}`)}
          instance={d.slug} art={instanceArt(d.slug)!.src} artPosition={instanceDoorPosition(d.slug)}
          title={d.name} note={dungeon === next ? (dungeonText(ru).nextLevelRange) : d.location}
          badge={`${d.min}–${d.max}`} ratio="16 / 9" sizes="(max-width: 700px) 90vw, 420px" />;
      })}
    </ForeverArtGrid>
  </AtlasSection>;
}
