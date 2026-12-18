import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { MapPin, Skull } from "lucide-react";
import { Card } from "@gildra/atlas-ui/valyro-ui/data-display/Card";
import { AtlasLinkButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasMorphPreload } from "@gildra/atlas-ui/AtlasMorphPreload";
import { morphArtProps } from "@gildra/atlas-ui/morph";
import bridge from "@gildra/atlas-ui/valyroAtlasBridge.module.css";
import { raidAtlasCopy } from "./raidAtlasCopy";
import { raidHubEntries, type RaidHubLocale } from "./raidHubData";
import { raidHubFrameArtwork, raidHubFrameLayout } from "./raidHubFrames";
import { raidCardThemes } from "./raidCardThemes";
import { RaidHubOrnaments } from "./RaidHubOrnaments";
import { raidHubControlLayout } from "./raidHubControls";
import styles from "./raidHubCards.module.css";

/** Valyro's composable Card retains real lists and independent boss links in every raid. */
export function RaidHubCards({ locale, section }: { locale: RaidHubLocale; section: "current" | "archive" }) {
  const copy = raidAtlasCopy[locale];
  const prefix = locale === "ru" ? "/ru" : "";
  return <div className={section === "current" ? styles.current : styles.archive}>
    {raidHubEntries.filter((raid) => raid.section === section).map((raid) => {
      const href = `${prefix}/wow/raids/${raid.slug}`;
      const name = raid.names[locale];
      const featured = section === "current";
      const theme = raidCardThemes[raid.material];
      const description = featured ? raid.descriptions?.[locale] : undefined;
      // Current-raid scenes are cropped to cover their window, so they need more than half the viewport.
      const sizes = featured ? "(max-width: 1100px) 100vw, 60vw" : "(max-width: 700px) 100vw, 50vw";
      return <Card
        key={raid.slug}
        padding="none"
        variant="outline"
        className={`${bridge.scope} ${styles.card} ${featured ? styles.featured : ""}`}
        style={{ ...raidHubFrameLayout(raid.material), ...raidHubControlLayout(raid.material), "--raid-card-accent": theme.accent,
          // The Quel'Danas source has a 64px transparent top and 2px bottom.
          // Crop the real painted area independently of hover/entrance motion.
          "--raid-scene-zoom": raid.slug === "march-on-queldanas" ? "1.10" : "1",
          "--raid-scene-offset": raid.slug === "march-on-queldanas" ? ".35%" : "0%",
        } as CSSProperties}
        data-hub-raid-card={raid.slug}
        data-defer-panel={featured ? undefined : "raid"}
        data-raid-card-theme={theme.atmosphere}
        data-testid={raid.slug === "sporefall" ? "sporefall-identity-card" : undefined}
      >
        <span className={styles.atmosphere} aria-hidden="true" data-raid-card-atmosphere />
        <article className={styles.content} aria-labelledby={`raid-hub-${raid.slug}`}>
          <Link prefetch={false} className={styles.artLink} href={href} tabIndex={-1} aria-hidden="true">
            <div className={styles.frameCanvas}>
              <div className={styles.artWindow} data-hub-raid-art>
                <div className={styles.sceneLayer} data-raid-card-scene>
                  <div className={styles.sceneCrop} data-raid-scene-crop>
                  <Image
                    src={raid.artwork}
                    alt=""
                    fill
                    sizes={sizes}
                    className={styles.sceneImage}
                    data-raid-card-image
                    {...(raid.sceneArt ? morphArtProps(href) : {})}
                  />
                  </div>
                </div>
                <span className={styles.artShade} aria-hidden="true" />
              </div>
              <Image src={raidHubFrameArtwork(raid.material)} alt="" fill sizes={sizes} className={styles.frameImage} aria-hidden="true" />
            </div>
          </Link>
          <div className={styles.body} data-raid-material-panel={raid.slug}>
            {raid.location ? <p className={styles.location}><MapPin aria-hidden="true" />{raid.location[locale]}</p> : null}
            <h3 className={styles.title} id={`raid-hub-${raid.slug}`}><Link prefetch={false} href={href}>{name}</Link></h3>
            <span className={styles.count}><Skull aria-hidden="true" />{copy.bossCount(raid.bosses.length)}</span>
            {description ? <p className={styles.description}>{description}</p> : null}
            <div className={styles.encounters}>
              <p className={styles.bossesLabel}>{copy.bossesLabel}</p>
              <ol className={styles.bosses} aria-label={copy.bossesLabel}>
                {raid.bosses.map((boss, index) => <li key={boss.slug}>
                  <Link prefetch={false} href={boss.anchor ? `${href}#${boss.anchor}` : `${href}#boss=${boss.slug}`} data-hub-boss-link={`${raid.slug}/${boss.slug}`}>
                    {boss.artwork
                      ? <Image src={boss.artwork} alt="" width={32} height={32} className={styles.portrait} />
                      : <span className={`${styles.portrait} ${styles.order}`} aria-hidden="true">{index + 1}</span>}
                    <span>{boss.names[locale]}</span>
                  </Link>
                </li>)}
              </ol>
            </div>
            <footer className={styles.footer}>
              <AtlasLinkButton prefetch={false} className={styles.openRaid} href={href}>
                {copy.openRaid}<span className={styles.srOnly}>: {name}</span>
              </AtlasLinkButton>
            </footer>
            <RaidHubOrnaments slug={raid.material} />
          </div>
          {raid.sceneArt ? <AtlasMorphPreload art={raid.sceneArt} /> : null}
        </article>
      </Card>;
    })}
  </div>;
}
