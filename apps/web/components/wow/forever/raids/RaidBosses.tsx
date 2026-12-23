import type { ReactNode } from "react";
import clsx from "clsx";
import { TriangleAlert } from "lucide-react";
import { DamageIcon, HealerIcon, PullIcon, TankIcon } from "@gildra/atlas-ui/icons/game";
import type { Lang } from "@/lib/i18n-paths";
import { DungeonModel } from "../../shared/dungeons/DungeonModel";
import { DungeonPortrait } from "../../shared/dungeons/DungeonPortrait";
import { plateStyle } from "../../shared/frames/paintedFrames";
import plate from "@gildra/atlas-ui/AtlasPlate.module.css";
import { EncounterLoot, EncounterSkills, type EncounterSkill } from "../Encounters";
import { Formation } from "../Formation";
import { fightLayouts, formationCopy } from "../formationCopy";
import { raidEncounters } from "../instanceData";
import type { LootItem } from "../InstanceLootTable";
import { countsOnly, lootFrequency } from "../lootFrequency";
import { modelAppearance } from "../modelAppearance";
import { Supplies } from "../Supplies";
import { supplyCopy } from "../supplyCopy";
import { accessCopy } from "./accessCopy";
import { approaches } from "./approaches";
import { CopyTactics } from "./CopyTactics";
import { bossOrder } from "./interiors";
import { previewCopy, rolePreview } from "./previewCopy";
import { hasRaidChanges, RaidChangeNotes } from "./RaidChanges";
import { changesTitle } from "./raidChangesCopy";
import { RaidFight, RaidStrip } from "./RaidFight";
import type { RaidId } from "./raidInfo";
import { raidModels } from "./raidModels";
import { raidPortrait } from "./raidPortrait";
import { RaidTimeline } from "./RaidTimeline";
import { RaidDetails, RaidKill, RaidWeek } from "./RaidWeek";
import { routeCopy } from "./routeCopy";
import previews from "./spellPreview.json";
import { tactics } from "./tactics";
import timeline from "./timeline.json";
import { timelineCopy } from "./timelineCopy";
import s from "./raid.module.css";

const parties = ["tank", "healer", "dps"] as const;
const signs: Record<typeof parties[number], ReactNode> = { tank: <TankIcon size={18} />, healer: <HealerIcon size={18} />, dps: <DamageIcon size={18} /> };

/** The orders of the fight: by role, for Onyxia by stage. */
function bossOrders(boss: string, slug: RaidId, lang: Lang): EncounterSkill[] {
  const at = lang === "ru" ? 1 : 0;
  const { notes } = tactics[boss];
  const labels = routeCopy[lang].roles;
  if (!notes) {
    const orders = rolePreview[boss as keyof typeof rolePreview];
    return parties.map((party, i) => ({ key: party, party, name: labels[i + 1], text: orders[party][lang], sign: signs[party] }));
  }
  if (slug === "onyxias-lair") return notes.map((note, i) => ({ key: String(i), name: routeCopy[lang].phases[i], text: note[at] }));
  const icons = [<PullIcon key="pull" size={18} />, signs.tank, signs.healer, signs.dps, <TriangleAlert key="risk" size={18} />];
  return notes.map((note, i) => ({ key: String(i), party: parties[i - 1], name: labels[i], text: note[at], sign: icons[i] }));
}

/** Every boss of the raid behind one strip: its orders and loot on the plate, the course of the fight in tabs. All of them are in the server HTML. */
export function RaidBosses({ slug, lang, items }: { slug: RaidId; lang: Lang; items: LootItem[] }) {
  const c = routeCopy[lang];
  const order = bossOrder(slug);
  return <div className={s.fights} style={plateStyle("forever")}>
    {order.length > 1 && <RaidStrip slug={slug} lang={lang} />}
    <RaidWeek slug={slug} lang={lang} roles={slug !== "onyxias-lair"}>{order.map(index => {
      const boss = raidEncounters[slug][index];
      const { ru, notes } = tactics[boss];
      const id = `boss-${index + 1}`;
      const name = lang === "ru" ? ru : boss;
      const orders = bossOrders(boss, slug, lang);
      const portrait = raidPortrait(boss);
      const preview = notes ? undefined : previews[boss as keyof typeof previews].skills;
      const [way, pull] = approaches[boss][lang];
      const drops = items.filter(item => item.boss === boss);
      return <RaidFight key={boss} slug={slug} index={index} className={s.fight}>
        <div className={clsx(plate.plate, s.brief)} data-plain={drops.length ? undefined : ""}>
          <header className={s.head}>
            <DungeonPortrait src={portrait} size={72} shape="square" />
            <div>
              <h3 id={`${id}-name`}>{name}</h3>
              {lang === "ru" && boss !== name ? <small lang="en">{boss}</small> : null}
              {!notes && <small>{accessCopy[lang].gated} · {previewCopy[lang].status}</small>}
            </div>
            <div className={s.actions}>
              <RaidKill boss={boss} lang={lang} />
              <CopyTactics lang={lang} title={name} lines={orders.map(skill => ({ role: skill.party, text: `${skill.name} — ${skill.text}` }))} />
              <DungeonModel name={boss} label={name} lang={lang} portrait={portrait} appearance={modelAppearance(raidModels[boss], slug !== "onyxias-lair")} />
            </div>
          </header>
          <div className={s.orders}><EncounterSkills skills={orders} /></div>
          <EncounterLoot lang={lang} items={drops.map(item => ({ id: item.id, name: item.name[lang], icon: item.icon, quality: item.quality, rate: item.rate && !countsOnly(item.rate) ? lootFrequency(item.rate, lang) : undefined }))} />
        </div>
        <RaidDetails label={`${c.details}: ${name}`} tabs={[
          ...(preview || boss in timeline ? [{ id: "abilities", label: timelineCopy[lang].title, content: preview
            ? <div className={s.orders}><EncounterSkills skills={preview.map(skill => ({ key: String(skill.id), id: "preview-" + skill.id, name: skill.name[lang], text: skill.effect[lang], icon: skill.icon }))} /></div>
            : <RaidTimeline boss={boss} row={id} lang={lang} /> }] : []),
          ...(order.length > 1 ? [{ id: "way", label: c.way, content: <dl className={s.way}><div><dt>{c.way}</dt><dd>{way}</dd></div><div><dt>{c.first}</dt><dd>{pull}</dd></div></dl> }] : []),
          ...(fightLayouts[boss] ? [{ id: "places", label: formationCopy[lang].title, content: <Formation open lang={lang} layout={fightLayouts[boss]} note={notes?.[0][lang === "ru" ? 1 : 0]} /> }] : []),
          ...(hasRaidChanges(boss, lang) ? [{ id: "changes", label: changesTitle[lang], content: <div className={s.text}><RaidChangeNotes subject={boss} lang={lang} /></div> }] : []),
          ...(notes ? [{ id: "potions", label: supplyCopy[lang].title, content: <div className={s.text}><Supplies lang={lang} level={60} boss={boss} /></div> }] : []),
        ]} />
      </RaidFight>;
    })}</RaidWeek>
  </div>;
}
