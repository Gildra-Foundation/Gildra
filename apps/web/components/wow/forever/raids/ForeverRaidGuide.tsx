import { AtlasAnchorNav, AtlasSection } from "@/components/atlas";
import { AtlasRelatedLinks } from "@gildra/atlas-ui/AtlasRelatedLinks";
import { BossIcon } from "@gildra/atlas-ui/icons/game";
import { TierListIcon } from "@gildra/atlas-ui/icons/sections";
import { p, type Lang } from "@/lib/i18n-paths";
import { ForeverFrame } from "../ForeverFrame";
import { dungeonGuideCopy } from "../dungeonGuideCopy";
import { instanceArt } from "../instanceArt";
import { instanceCopy } from "../instanceCopy";
import { foreverRaids } from "../instanceData";
import { instanceName } from "../instanceLocalization";
import { ForeverHero } from "../shared";
import { accessCopy } from "./accessCopy";
import { RaidAnchor } from "./RaidAnchor";
import { RaidApproach } from "./RaidApproach";
import { RaidBosses } from "./RaidBosses";
import { raidCopy } from "./raidCopy";
import { RaidEnemies } from "./RaidEnemies";
import { raidPath, type RaidId } from "./raidInfo";
import { raidLoot } from "./raidLoot";
import { RaidLootTable } from "./RaidLootTable";
import { RaidReset } from "./RaidReset";
import { RaidRoute } from "./RaidRoute";
import { routeCopy } from "./routeCopy";
import s from "./raid.module.css";

/** The one page of every Forever raid, in the block order of a dungeon: heading, map, bosses, enemies, loot, the way there. */
export async function ForeverRaidGuide({ lang, slug }: { lang: Lang; slug: RaidId }) {
  const raid = foreverRaids.find(r => r.id === slug)!;
  const name = instanceName(raid.name, lang);
  const art = instanceArt(slug);
  const t = instanceCopy[lang];
  const c = raidCopy[lang];
  const g = dungeonGuideCopy[lang];
  const items = await raidLoot(slug);
  return <ForeverFrame lang={lang} page="raids" dungeon={slug} art={art?.src} artPosition={art?.position}>
    <RaidAnchor />
    <ForeverHero lang={lang} title={name} eyebrow={instanceName(raid.location, lang)}
      trail={[{ label: t.raids, href: p(lang, "/wow/forever/raids") }, { label: name }]} lede={slug === "barrow-deeps" ? raid.text[lang] + " " + accessCopy[lang][slug].gate : raid.text[lang]}
      stats={[{ value: 60, label: t.level }, { value: raid.bosses, label: raid.bosses === 1 ? t.boss : t.bosses }, { value: raid.players, label: c.players }]} />
    <AtlasAnchorNav label={g.sections} items={[
      { href: "#route", label: g.map },
      { href: "#bosses", label: g.bosses },
      { href: "#enemies", label: g.enemies },
      { href: "#loot", label: g.loot },
      { href: "#map", label: c.entrance },
    ]} />
    <AtlasSection id="route" title={g.map} titleHidden>
      <RaidRoute slug={slug} lang={lang} />
      {slug === "onyxias-lair" ? null : <p className={s.credit}><a href="https://github.com/Checkov23/ForeverDungeonRoutes" rel="noreferrer" target="_blank">ForeverDungeonRoutes</a>, <a href="/images/wow/forever/raids/interior/source.zip" download>GPL v3+</a></p>}
    </AtlasSection>
    <AtlasSection id="bosses" title={g.bosses} aside={<RaidReset lang={lang} />}><RaidBosses slug={slug} lang={lang} items={items} /></AtlasSection>
    <AtlasSection id="enemies" title={routeCopy[lang].packs}><RaidEnemies slug={slug} lang={lang} /></AtlasSection>
    <RaidLootTable slug={slug} lang={lang} items={items} />
    <AtlasSection id="map" title={c.entrance}><RaidApproach slug={slug} lang={lang} /></AtlasSection>
    <AtlasRelatedLinks className={s.related} label={c.next} links={[
      ...foreverRaids.filter(r => r.id !== slug).map(r => ({ href: p(lang, raidPath(r.id)), label: instanceName(r.name, lang), icon: <BossIcon size={18} /> })),
      { href: p(lang, "/wow/forever/tier-lists"), label: c.tiers, icon: <TierListIcon /> },
    ]} />
  </ForeverFrame>;
}
