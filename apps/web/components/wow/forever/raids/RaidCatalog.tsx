import hall from "../shared/forever.module.css";
import previews from "./spellPreview.json";
import { accessCopy } from "./accessCopy";
import { previewCopy } from "./previewCopy";
import records from "./combatLog.json";
import { packs } from "./packs";
import timeline from "./timeline.json";
import { RaidReset } from "./RaidReset";
import { AtlasStats } from "@gildra/atlas-ui/AtlasStats";
import { AtlasSection } from "@/components/atlas";
import { p, type Lang } from "@/lib/i18n-paths";
import { ForeverFrame } from "../ForeverFrame";
import { ForeverHero } from "../shared";
import dropsByRaid from "./drops.json";
import { foreverRaids } from "../instanceData";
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
  const abilities: RaidResult[] = [];
  const groups = await Promise.all(foreverRaids.map(async raid => {
    const title = instanceName(raid.name, lang);
    const path = p(lang, raidPath(raid.id));
    const name = { en: raid.name, ru: instanceName(raid.name, "ru") };
    const entry = { name, note: instanceName(raid.location, lang), href: path, icon: instanceArt(raid.id)?.src };
    const enemies = packs[raid.id].map((pack, i) => ({
      name: { en: pack.en[0], ru: pack.ru[0] }, note: title, href: path + "#pack-" + (i + 1), icon: entry.icon,
    }));
    const observations: RaidResult[] = [];
    for (const actor of records.filter(row => row.raid === raid.id)) {
      const href = path + "#npc-" + actor.id;
      observations.push({ name: actor.name, npc: actor.id, note: title + " · NPC #" + actor.id, href, icon: entry.icon });
      for (const cast of actor.casts) {
        observations.push({
          name: cast.name, spell: cast.id, note: title + " · " + actor.name[lang] + " · #" + cast.id,
          href: href + "-spell-" + cast.id, icon: entry.icon,
        });
      }
    }
    const items = await raidLoot(raid.id);
    const roster = dropsByRaid[raid.id].map(({ boss, encounterId, npcId }, i) => {
      const { ru, notes } = tactics[boss];
      const name = { en: boss, ru };
      const url = path + "?boss=" + (i + 1);
      const icon = notes ? "/images/wow/forever/raids/" + boss.toLowerCase().replaceAll("’", "").replaceAll(" ", "-") + ".webp" : undefined;
      const href = url + "#bosses";
      const drops = items.filter(row => row.boss === boss).map(row => ({
        name: row.name, note: title + " · " + (row.disputed?.[lang] ?? name[lang]), href: url + "&raidItem=" + row.id + "#loot", icon: row.icon, item: row.id,
      }));
      const events = timeline[boss as keyof typeof timeline]?.events ?? [];
      const skills: RaidResult[] = events.flatMap((event, eventIndex) => {
        const href = url + "#ability-" + (eventIndex + 1);
        const note = title + " · " + name[lang];
        const related = "related" in event ? event.related ?? [] : [];
        const entries: RaidResult[] = related.map(skill => ({
          name: skill.name, spell: skill.spell.id, note, href: href + "-" + skill.spell.id, icon,
        }));
        if (events.findIndex(e => e.name.en === event.name.en) === eventIndex) entries.unshift({
          name: event.name, spell: "spell" in event ? event.spell?.id : undefined,
          aura: "aura" in event ? event.aura?.id : undefined, note, href, icon,
        });
        return entries;
      });
      const preview = previews[boss as keyof typeof previews];
      for (const skill of preview?.skills ?? []) {
        skills.push({
          name: skill.name, spell: skill.id, icon: skill.icon,
          note: name[lang] + " · " + previewCopy[lang].short,
          href: url + "#preview-" + skill.id,
        });
      }
      return { result: { name, note: preview ? title + " · " + accessCopy[lang].gated : title, href, icon, encounter: encounterId, npc: npcId ?? undefined }, drops, skills };
    });
    return { title, id: raid.id, roster, entry, enemies, observations };
  }));
  const guides = groups.map(({title, id, roster}) => ({
    title, id, encounters: roster.map(({ result, drops, skills }) => {
      bosses.push(result);
      loot.push(...drops);
      abilities.push(...skills);
      return { name: result.name[lang], href: result.href, icon: result.icon };
    }),
  }));
  return <ForeverFrame lang={lang} page="raids" className={`${s.catalog} ${hall.catalog}`}>
    <ForeverHero lang={lang} trail={[{ label: t.raids }]} title={t.raids}
      actions={<div className={s.tools}>
        <AtlasStats items={[{ value: groups.length, label: t.raids }, { value: bosses.length, label: t.bosses }, { value: 60, label: t.level }]} />
        <RaidFinder lang={lang} entries={[...groups.map(g => g.entry), ...bosses, ...groups.flatMap(g => g.enemies), ...abilities, ...groups.flatMap(g => g.observations), ...loot]} />
        <RaidReset lang={lang} />
      </div>} />
    <AtlasSection><RaidCards lang={lang} /></AtlasSection>
    <AtlasSection id="prepare" title={chapter("prepare", catalogCopy[lang].prepare)}>
      <RaidPreparation lang={lang} guides={guides} />
    </AtlasSection>
  </ForeverFrame>;
}
