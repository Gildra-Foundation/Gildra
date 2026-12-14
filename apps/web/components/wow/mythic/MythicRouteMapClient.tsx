"use client";
import {MoreRoutes} from "./MoreRoutes";

import dynamic from "next/dynamic";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AtlasBreadcrumbs } from "@gildra/atlas-ui/AtlasBreadcrumbs";
import { sourceName, type WowNameTable } from "@/lib/wow/wowNameTable";
import type { DungeonRoute, DungeonSelectorOption } from "@/lib/data/wow/mythic/dungeonRoutes";
import { dungeonArtDirections, dungeonBackdropSmall, dungeonBackdropMobile, dungeonAtmospheres } from "@/lib/wow/dungeonArtDirection";
import { dungeonBackdropSource } from "@/lib/wow/dungeonBackdropSource";
import { RubySanctuaryWeather } from "./RubySanctuaryWeather";
import { DungeonAtmosphere } from "./DungeonAtmosphere";
import { DungeonTalentCalculatorButton } from "./DungeonTalentCalculatorButton";
import { MythicRouteSelectors } from "./MythicRouteSelectors";
import { mythicRouteCopy, type RouteLocale } from "./mythicRouteCopy";
import type { DungeonCombatIntel } from "./dungeonCombatIntel.types";
import { RouteNamesContext, useRouteNameTable } from "./routeNames";
import { dungeonThemeClass } from "./dungeonTheme";
import { dungeonPullArtClass } from "./dungeonPullArt";
import styles from "./mythicRouteMap.module.css";
import { BarChart3, Route, Users } from "lucide-react";
import { trail } from "@/lib/routes/registry";
import { RelatedLinks } from "@/components/wow/shared/RelatedLinks";
import { relatedCopy } from "@/components/wow/shared/relatedLinksCopy";

const MdtPullMap = dynamic(() => import("./MdtPullMap"), { ssr: false, loading: () => <div className={styles.mdtLoading} aria-busy="true" role="status" aria-labelledby="route-title" /> });
const locations = { "ruby-life-pools": "Dragon Isles", "altar-of-fangs": "The Coiled Isle", "murder-row": "Silvermoon", "den-of-nalorakk": "Zul'Aman", "the-blinding-vale": "Harandar", "voidscar-arena": "Voidstorm", "kings-rest": "Zuldazar", "temple-of-sethraliss": "Vol'dun" };

/** `footer` is the site's footer, rendered on the server; it follows <main> (the page's contentinfo). */
export function MythicRouteMapClient({ locale, dungeon, dungeonOptions, combatIntel, names: pageNames, footer }: { locale: RouteLocale; dungeon: DungeonRoute; dungeonOptions: DungeonSelectorOption[]; combatIntel: DungeonCombatIntel; names: WowNameTable; footer?: ReactNode }) {
  const copy = mythicRouteCopy[locale], localePrefix = locale === "ru" ? "/ru" : "";
  const names = useRouteNameTable(locale, pageNames, dungeon.stops, dungeon.stops);
  const dungeonName = sourceName(names, dungeon.name, locale, dungeon.nameRu);
  const bossCount = dungeon.stops.filter(stop => stop.kind === "boss").length;
  const [keyLevel, setKeyLevel] = useState(12);
  const themeClassName = `${dungeonThemeClass(dungeon.slug)} ${dungeonPullArtClass(dungeon.slug)}`;
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`gildra:mythic:${dungeon.slug}:v3`) ?? "null");
      if (Number.isInteger(saved?.keyLevel) && saved.keyLevel >= 2 && saved.keyLevel <= 30) setKeyLevel(saved.keyLevel);
    } catch { /* A malformed old draft must never block the current map. */ }
    });
    return () => cancelAnimationFrame(frame);
  }, [dungeon.slug]);

  return (
    <RouteNamesContext.Provider value={names}>
    <main
      className={`${styles.page} ${themeClassName}`}
      data-dungeon={dungeon.slug}
      style={{ "--metal": "var(--atlas-accent-strong)", "--dungeon-crest": "var(--pull-marker-image)", "--material-line": "var(--atlas-line)", "--dungeon-shadow": "var(--atlas-surface)", "--dungeon-scene": `url(${dungeonBackdropSmall(dungeon.slug)})`, "--dungeon-accent": dungeonArtDirections[dungeon.slug].accent, "--dungeon-glow": dungeonArtDirections[dungeon.slug].glow } as CSSProperties}
    >
      <div className={styles.backdrop} data-testid="dungeon-backdrop" aria-hidden="true"><div className={styles.backdropScene}>
        <picture>
          <source media="(max-width: 720px)" srcSet={dungeonBackdropMobile(dungeon.slug)} />
          <img className={styles.backdropImage} src={dungeonBackdropSource(dungeon)} srcSet={`${dungeonBackdropSmall(dungeon.slug)} 768w, ${dungeonBackdropSource(dungeon)} 1448w`} sizes="100vw" alt="" width={1448} height={1086} fetchPriority="high" decoding="async" />
        </picture>
        {dungeon.slug === "ruby-life-pools" ? <RubySanctuaryWeather /> : <DungeonAtmosphere kind={dungeonAtmospheres[dungeon.slug]} />}
      </div></div>
      <div className={styles.column}>
        <div className={styles.crumbsRow}>
          <AtlasBreadcrumbs label={copy.breadcrumbsLabel} items={trail(locale, "mythicPlus", { label: dungeonName })} />
        </div>

        <section className={styles.intro} aria-labelledby="route-title">
          <div className={styles.introIdentity}>
            <p className={styles.eyebrow}>{locale === "ru" ? dungeon.location : locations[dungeon.slug]}</p>
            <div className={styles.titleRow}>
              <h1 id="route-title">{dungeonName}</h1>
              <span className={styles.keyTag} aria-label={`${copy.keyLevelLabel} +${keyLevel}`}>+{keyLevel}</span>
            </div>
            <p className={styles.description}><strong>{copy.goal}</strong> {copy.goalText(dungeon.description, bossCount)}</p>
          </div>
          <div className={styles.routeControls} role="group" aria-label={copy.controlsLabel}>
            <DungeonTalentCalculatorButton locale={locale} themeClassName={themeClassName} />
            <div className={styles.selectorRow}>
              <MythicRouteSelectors locale={locale} dungeonSlug={dungeon.slug} dungeonOptions={dungeonOptions} keyLevel={keyLevel} onKeyLevelChange={level=>{
                setKeyLevel(level);
                try {const key=`gildra:mythic:${dungeon.slug}:v3`;localStorage.setItem(key,JSON.stringify({...JSON.parse(localStorage.getItem(key)??"{}"),keyLevel:level}))}catch{/* Storage disabled */}
              }} />
            </div>

          </div>
        </section>

        <div className={styles.panel}><MdtPullMap name={dungeonName} keyLevel={keyLevel} key={dungeon.slug} slug={dungeon.slug} locale={locale} routeUrl={dungeon.mdtRouteUrl} data={combatIntel.mdt} stops={dungeon.stops} combatIntel={combatIntel} /></div>
        <MoreRoutes options={dungeonOptions} slug={dungeon.slug} locale={locale}/>
        <RelatedLinks label={relatedCopy[locale].label} links={[
          { href: `${localePrefix}/wow/mythic-plus/comps?dungeon=${dungeon.slug}`, label: relatedCopy[locale].comps, icon: <Users aria-hidden="true" /> },
          { href: `${localePrefix}/wow/mythic-plus/routes?dungeon=${dungeon.slug}`, label: relatedCopy[locale].runs, icon: <Route aria-hidden="true" /> },
          { href: `${localePrefix}/wow/mythic-plus/stats?dungeon=${dungeon.slug}`, label: relatedCopy[locale].stats, icon: <BarChart3 aria-hidden="true" /> },
        ]} />
      </div>

    </main>
    {footer}
    </RouteNamesContext.Provider>
  );
}
