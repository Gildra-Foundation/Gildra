import { RaidComposition } from "./RaidComposition";
import { accessCopy } from "./accessCopy";
import { RaidAccess } from "./RaidAccess";
import { RaidReset } from "./RaidReset";
import { AtlasAnchorNav, AtlasSection } from "@/components/atlas";
import { p, type Lang } from "@/lib/i18n-paths";
import { dungeonPreview } from "@/lib/seo/foreverDungeonMetadata";
import { pairedAlternates } from "@/lib/seo/metadata";
import { ForeverFrame } from "../ForeverFrame";
import { ForeverHero, ForeverPanel } from "../shared";
import { instanceName } from "../instanceLocalization";
import { instanceArt } from "../instanceArt";
import { instanceCopy } from "../instanceCopy";
import { foreverRaids } from "../instanceData";
import { chapter } from "../ChapterTitle";
import styles from "../dungeonGuide.module.css";
import { RaidCards } from "./RaidCards";
import { RaidMap } from "./RaidMap";
import { RaidJournal } from "./RaidJournal";
import { approach, raidPath, type RaidId } from "./raidInfo";
import { raidLoot } from "./raidLoot";
import { routeCopy } from "./routeCopy";
import { raidCopy } from "./raidCopy";
import s from "./raid.module.css";

export function raidMetadata(lang: Lang, slug: RaidId) {
  const raid = foreverRaids.find(r => r.id === slug)!;
  const name = instanceName(raid.name, lang);
  const title = name + raidCopy[lang].title + " — WoW Forever — WowArcana";
  const description = raidCopy[lang].description(name, raid.players);
  const alternates = pairedAlternates(lang, raidPath(slug));
  return { title, description, alternates, ...dungeonPreview(lang, title, description, String(alternates.canonical), slug) };
}

export async function ForeverRaidGuide({ lang, slug }: { lang: Lang; slug: RaidId }) {
  const raid = foreverRaids.find(r => r.id === slug)!;
  const name = instanceName(raid.name, lang);
  const art = instanceArt(slug);
  const t = instanceCopy[lang];
  const c = raidCopy[lang];
  const entrance = c.entrance;
  const next = c.next;
  const items = await raidLoot(slug);
  return <ForeverFrame lang={lang} page="raids" dungeon={slug} art={art?.src} artPosition={art?.position}>
    <ForeverHero lang={lang} className={styles.heading} title={name} eyebrow={instanceName(raid.location, lang)}
      trail={[{ label: t.raids, href: p(lang, "/wow/forever/raids") }, { label: name }]} lede={slug === "hyjal-summit" ? raid.text[lang] : raid.text[lang] + " " + accessCopy[lang][slug].gate}
      actions={<RaidReset lang={lang} />}
      stats={[{ value: 60, label: t.level }, { value: raid.players, label: c.players }, { value: raid.bosses, label: t.bosses }]} />
    <AtlasAnchorNav label={t.raids} items={[
      { href: "#map", label: chapter("map", entrance) },
      { href: "#route", label: chapter("route", routeCopy[lang].inside) },
      { href: "#enemies", label: chapter("enemies", routeCopy[lang].packs) },
      { href: "#bosses", label: chapter("bosses", t.bosses) },
      { href: "#loot", label: chapter("loot", c.loot) },
      { href: "#next", label: chapter("next", next) },
    ]} />
    <AtlasSection id="map" title={chapter("map", entrance)}>
      <ForeverPanel>
        <div className={s.approach}>
          <RaidMap slug={slug} lang={lang} />
          <div>
            <h3>{instanceName(approach[slug].zone, lang)}</h3>
            <p>{approach[slug][lang][0]}</p>
            <h3>{c.prepare}</h3>
            <p>{approach[slug][lang][1]}</p>
            <RaidComposition slug={slug} lang={lang} />
            <RaidAccess slug={slug} lang={lang} />
          </div>
        </div>
      </ForeverPanel>
    </AtlasSection>
    <RaidJournal slug={slug} lang={lang} items={items} />
    <AtlasSection id="next" title={chapter("next", next)}>
      <div className={s.next}><RaidCards lang={lang} except={slug} /></div>
    </AtlasSection>
  </ForeverFrame>;
}
