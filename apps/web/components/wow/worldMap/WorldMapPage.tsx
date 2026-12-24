import { AtlasLegalFooter } from "@/components/atlas";
import { routeSections } from "@/lib/routes/registry";
import { mapPagePath, type AtlasMap, type Lang } from "@/lib/wow/worldMap/bundle";
import { worldMapBundle, worldMapChain, worldMapChildren, worldMapHome, worldMapVersion } from "@/lib/wow/worldMap/data.server";
import { pictureTiles } from "@gildra/farsight/tiles";
import type { StageCrumb, StagePlace } from "./stage";
import { WorldMapFooterLinks, WorldMapStage } from "./WorldMapStage";
import { mapLine } from "./worldMapModel";
import { worldMapCopy } from "./worldMapCopy";
import styles from "./worldMap.module.css";

const prefix = (lang: Lang) => (lang === "ru" ? "/ru" : "");

export function WorldMapPage({ lang, map: requested }: { lang: Lang; map?: AtlasMap | null }) {
  const copy = worldMapCopy[lang];
  const bundle = worldMapBundle(lang);
  const home = worldMapHome(lang);
  const map = requested ?? home;
  const p = prefix(lang);
  const chain = map ? worldMapChain(map, lang) : [];
  const crumbs: StageCrumb[] = [
    { label: "World of Warcraft", href: p || "/" },
    ...chain.map((entry) => ({ label: entry.id === home?.id ? copy.title : entry.name, href: entry.id === home?.id ? `${p}${routeSections.worldMap.path}` : entry.page ? `${p}${mapPagePath(entry)}` : undefined, mapId: entry.id })),
  ];
  const placesOf = (parent: AtlasMap, deeper: boolean): StagePlace[] => worldMapChildren(parent, lang).filter((child) => child.page)
    .sort((a, b) => a.name.localeCompare(b.name, lang)).map((child) => ({ id: child.id, name: child.name, href: `${p}${mapPagePath(child)}`, ...(deeper ? { places: placesOf(child, false) } : {}) }));
  // A place with nothing under it lists its neighbours: the other zones of the same continent.
  const parent = map ? chain[chain.length - 2] : undefined;
  const own = map ? placesOf(map, map.type === "cosmic") : [];
  const listed = !own.length && parent && parent.type !== "cosmic" ? parent : map;
  const places = listed && listed !== map ? placesOf(listed, false) : own;
  const heading = !map || map.id === home?.id ? copy.title : map.name;
  const line = map ? mapLine(lang, map, bundle, true) : "";
  const description = map ? mapLine(lang, map, bundle) : "";
  const placesTitle = listed ? copy.children[listed.type === "zone" && chain[chain.indexOf(listed) - 1]?.type === "zone" ? "city" : listed.type] : copy.places;

  // The trail as search engines read it (the stage draws the same trail).
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem", position: index + 1, name: crumb.label,
      ...(crumb.href && index < crumbs.length - 1 ? { item: `https://wowarcana.com${crumb.href}` } : {}),
    })),
  };

  // The stage pins inside <main>; the site footer follows it in the document flow.
  return (<>
    <main className={styles.page} lang={lang}>
      <script id="world-map-trail" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <WorldMapStage
        lang={lang}
        mapId={map?.id ?? null}
        homeId={home?.id ?? null}
        title={heading}
        line={line}
        description={description}
        crumbs={crumbs}
        places={places}
        placesTitle={placesTitle}
        // The first picture is about 1500 px wide: the same tiles the viewer starts with.
        poster={map?.art ? { aspect: map.art.width / map.art.height, tiles: pictureTiles(map.art, map.id, 1400) } : null}
        bundleUrl={`${routeSections.worldMap.path}/atlas/${lang}?v=${worldMapVersion()}`}
      />
    </main>
    <AtlasLegalFooter lang={lang} links={<WorldMapFooterLinks lang={lang} />} />
  </>);
}
