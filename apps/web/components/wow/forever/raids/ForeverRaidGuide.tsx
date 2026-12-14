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
import s from "./raid.module.css";

export function raidMetadata(lang: Lang, slug: RaidId) {
  const raid = foreverRaids.find(r => r.id === slug)!;
  const name = instanceName(raid.name, lang);
  const title = name + (lang === "ru" ? " — гайд по рейду" : " raid guide") + " — WoW Forever — WowArcana";
  const description = lang === "ru" ? `${name} в WoW Forever. Карта входа, подготовка рейда на ${raid.players} игроков, тактики и добыча боссов.`
    : `${name} in WoW Forever. Entrance map, preparation for ${raid.players} players, encounter strategies and boss loot.`;
  const alternates = pairedAlternates(lang, raidPath(slug));
  return { title, description, alternates, ...dungeonPreview(lang, title, description, String(alternates.canonical), slug) };
}

export async function ForeverRaidGuide({ lang, slug }: { lang: Lang; slug: RaidId }) {
  const raid = foreverRaids.find(r => r.id === slug)!;
  const name = instanceName(raid.name, lang);
  const art = instanceArt(slug);
  const t = instanceCopy[lang];
  const ru = lang === "ru";
  const entrance = ru ? "Как добраться" : "Getting there";
  const next = ru ? "Другие рейды" : "Other raids";
  const items = await raidLoot(slug);
  return <ForeverFrame lang={lang} page="raids" dungeon={slug} art={art?.src} artPosition={art?.position}>
    <ForeverHero lang={lang} className={styles.heading} title={name} eyebrow={instanceName(raid.location, lang)}
      trail={[{ label: t.raids, href: p(lang, "/wow/forever/raids") }, { label: name }]} lede={raid.text[lang]}
      stats={[{ value: 60, label: t.level }, { value: raid.players, label: ru ? "Игроки" : "Players" }, { value: raid.bosses, label: t.bosses }]} />
    <AtlasAnchorNav label={t.raids} items={[
      { href: "#map", label: chapter("map", entrance) },
      { href: "#bosses", label: chapter("bosses", t.bosses) },
      { href: "#loot", label: chapter("loot", ru ? "Добыча" : "Loot") },
      { href: "#next", label: chapter("next", next) },
    ]} />
    <AtlasSection id="map" title={chapter("map", entrance)}>
      <ForeverPanel>
        <div className={s.approach}>
          <RaidMap slug={slug} lang={lang} />
          <div>
            <h3>{instanceName(approach[slug].zone, lang)}</h3>
            <p>{approach[slug][lang][0]}</p>
            <h3>{ru ? "Перед рейдом" : "Before the raid"}</h3>
            <p>{approach[slug][lang][1]}</p>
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
