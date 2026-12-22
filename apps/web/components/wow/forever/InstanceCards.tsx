import Link from "next/link";
import { AtlasFillGrid } from "@gildra/atlas-ui/AtlasFillGrid";
import { BossIcon } from "@gildra/atlas-ui/icons/game";
import { MapPin } from "lucide-react";
import { p, type Lang } from "@/lib/i18n-paths";
import { InstanceCard } from "../shared/instanceCard/InstanceCard";
import { bossCount, instanceCopy } from "./instanceCopy";
import { instanceArt } from "./instanceArt";
import { dungeonAccent } from "./dungeonThemes";
import { newDungeons, returningDungeonDetails } from "./instanceData";
import { dungeonFacts } from "./instanceFacts";
import styles from "./foreverInstances.module.css";

/** Picture and accent of an instance for the site's shared card. */
export const instanceLook = (slug: string) => ({ image: instanceArt(slug)!.src, imagePosition: instanceArt(slug)!.position, accent: dungeonAccent(slug) });

/** The nine new dungeons on the hub. */
export function ForeverNewDungeonCards({ lang }: { lang: Lang }) {
  const t = instanceCopy[lang];
  return <AtlasFillGrid as="ul" min={300} max={3} label={t.newDungeons}>
    {newDungeons.map(dungeon => dungeonFacts(dungeon, lang)).map((d, index) => <InstanceCard key={d.slug} {...instanceLook(d.slug)}
      href={p(lang, `/wow/forever/dungeons/${d.slug}`)} title={d.name} sizes="(max-width: 640px) 112px, (max-width: 1100px) 50vw, 400px" priority={index === 0}
      meta={<><strong className={styles.level}>{t.level} {d.min}–{d.max}</strong><span><BossIcon size={15} />{bossCount(d.bosses, lang)}</span><span><MapPin aria-hidden="true" />{d.location}</span></>} />)}
  </AtlasFillGrid>;
}

/** The returning dungeons of the hub: a name and its level range. */
export function ReturningDungeonLinks({ lang, label }: { lang: Lang; label: string }) {
  return <ul className={styles.names} aria-label={label}>
    {returningDungeonDetails.map(dungeon => dungeonFacts(dungeon, lang)).map(d => <li key={d.slug}>
      <Link href={p(lang, `/wow/forever/dungeons/${d.slug}`)} prefetch={false}>{d.name}<span>{d.min}–{d.max}</span></Link>
    </li>)}
  </ul>;
}
