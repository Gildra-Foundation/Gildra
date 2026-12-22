import { MapPin } from "lucide-react";
import { AtlasFillGrid } from "@gildra/atlas-ui/AtlasFillGrid";
import { AtlasSection } from "@/components/atlas";
import { p, type Lang } from "@/lib/i18n-paths";
import { dungeonCopy } from "../shared/dungeons/dungeonCopy";
import { RunProgress } from "../shared/dungeons/RunControls";
import { AtlasInstanceCard } from "@gildra/atlas-ui/AtlasInstanceCard";
import { instanceLook } from "./InstanceCards";
import { instanceCopy } from "./instanceCopy";
import { allDungeons, dungeonFacts } from "./instanceFacts";
import styles from "./foreverInstances.module.css";

/** The next level range and the closest dungeons to this one. */
export function DungeonNext({ slug, total, lang }: { slug: string; total: number; lang: Lang }) {
  const here = allDungeons.find(d => d.slug === slug)!;
  const next = allDungeons.find(d => d.min > here.min);
  const distance = (d: typeof here) => Math.abs(d.min - here.min) + Math.abs(d.max - here.max);
  const peers = allDungeons.filter(d => d !== here && d !== next).sort((a, b) => distance(a) - distance(b));
  const picks = next ? [next, ...peers.slice(0, 2)] : peers.slice(0, 3);
  const title = dungeonCopy[lang].whereToGoNext;
  return <AtlasSection id="next" title={title}>
    <RunProgress slug={slug} ru={lang === "ru"} total={total} />
    <AtlasFillGrid as="ul" min={300} max={3} label={title}>
      {picks.map(dungeon => dungeonFacts(dungeon, lang)).map(d => <AtlasInstanceCard key={d.slug} {...instanceLook(d.slug)}
        href={p(lang, `/wow/forever/dungeons/${d.slug}`)} title={d.name}
        meta={<><strong className={styles.level}>{instanceCopy[lang].level} {d.min}–{d.max}</strong><span><MapPin aria-hidden="true" />{d.location}</span></>} />)}
    </AtlasFillGrid>
  </AtlasSection>;
}
