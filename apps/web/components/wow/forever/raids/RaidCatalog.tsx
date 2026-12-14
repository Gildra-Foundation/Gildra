import { RaidReset } from "./RaidReset";
import { AtlasStats } from "@gildra/atlas-ui/AtlasStats";
import { AtlasSection } from "@/components/atlas";
import { p, type Lang } from "@/lib/i18n-paths";
import { ForeverFrame } from "../ForeverFrame";
import { ForeverHero } from "../shared";
import { foreverRaids, raidEncounters } from "../instanceData";
import { instanceCopy } from "../instanceCopy";
import { instanceArt } from "../instanceArt";
import { instanceName } from "../instanceLocalization";
import { chapter } from "../ChapterTitle";
import { RaidCards } from "./RaidCards";
import { RaidFinder, type RaidResult } from "./RaidFinder";
import { RaidPreparation } from "./RaidPreparation";
import { raidLoot } from "./raidLoot";
import { raidPath } from "./raidInfo";
import { tactics } from "./tactics";
import { catalogCopy } from "./catalogCopy";
import s from "./catalog.module.css";

export async function RaidCatalog({ lang }: { lang: Lang }) {
  const t = instanceCopy[lang];
  const bosses: RaidResult[] = [];
  const loot: RaidResult[] = [];
  const groups = await Promise.all(foreverRaids.map(async raid => {
    const title = instanceName(raid.name, lang);
    const path = p(lang, raidPath(raid.id));
    const name = { en: raid.name, ru: instanceName(raid.name, "ru") };
    const entry = { name, note: instanceName(raid.location, lang), href: path, icon: instanceArt(raid.id)?.src };
    const items = await raidLoot(raid.id);
    const roster = raidEncounters[raid.id].map((boss, i) => {
      const { ru, notes } = tactics[boss];
      const name = { en: boss, ru };
      const url = path + "?boss=" + (i + 1);
      const icon = notes ? "/images/wow/forever/raids/" + boss.toLowerCase().replaceAll("’", "").replaceAll(" ", "-") + ".webp" : undefined;
      const href = url + (notes ? "#bosses" : "#route");
      const drops = items.filter(row => row.boss === boss).map(row => ({
        name: row.name, note: title + " · " + name[lang], href: url + "&raidItem=" + row.id + "#loot", icon: row.icon, item: row.id,
      }));
      return { result: { name, note: title, href, icon }, drops };
    });
    return { title, id: raid.id, roster, entry };
  }));
  const guides = groups.map(({title, id, roster}) => ({
    title, id, encounters: roster.map(({ result, drops }) => {
      bosses.push(result);
      loot.push(...drops);
      return { name: result.name[lang], href: result.href, icon: result.icon };
    }),
  }));
  return <ForeverFrame lang={lang} page="raids" className={s.catalog}>
    <ForeverHero lang={lang} trail={[{ label: t.raids }]} title={t.raids}
      actions={<div className={s.tools}>
        <AtlasStats items={[{ value: groups.length, label: t.raids }, { value: bosses.length, label: t.bosses }, { value: 60, label: t.level }]} />
        <RaidFinder lang={lang} entries={[...groups.map(g => g.entry), ...bosses, ...loot]} />
        <RaidReset lang={lang} />
      </div>} />
    <AtlasSection><RaidCards lang={lang} /></AtlasSection>
    <AtlasSection id="prepare" title={chapter("prepare", catalogCopy[lang].prepare)}>
      <RaidPreparation lang={lang} guides={guides} />
    </AtlasSection>
  </ForeverFrame>;
}
