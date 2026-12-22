import Image from "next/image";
import Link from "next/link";
import { dungeonRoutes, type DungeonSlug } from "@/lib/data/wow/mythic/dungeonRoutes";
import { dungeonBackdropSmall } from "@/lib/wow/dungeonArtDirection";
import styles from "./wowHome.module.css";

/** The season's dungeons: the scene, the name and the key's timer. */
export function HomeDungeons({ locale, season, slugs, alt }: { locale: "en" | "ru"; season: string; slugs: readonly DungeonSlug[]; alt: string }) {
  const prefix = locale === "ru" ? "/ru" : "";
  return <ul className={styles.dungeons}>{slugs.map(slug => {
    const route = dungeonRoutes[slug];
    const name = locale === "ru" ? route.nameRu : route.name;
    return <li key={slug}><Link href={`${prefix}/wow/mythic-plus/${season}/${slug}`} prefetch={false}>
      <Image src={dungeonBackdropSmall(slug)} alt={`${alt}: ${name}`} width={768} height={576} sizes="(max-width: 700px) 45vw, (max-width: 1100px) 24vw, 150px" quality={50} loading="lazy" decoding="async" />
      <strong>{name}</strong>
      <span>{Math.floor(route.timerSeconds / 60)}:00</span>
    </Link></li>;
  })}</ul>;
}
