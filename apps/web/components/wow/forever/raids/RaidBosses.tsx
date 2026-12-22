import type { ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { DamageIcon, HealerIcon, PullIcon, TankIcon } from "@gildra/atlas-ui/icons/game";
import type { Lang } from "@/lib/i18n-paths";
import { DungeonModel } from "../../shared/dungeons/DungeonModel";
import { EncounterList, EncounterRow, type EncounterSkill } from "../Encounters";
import { Formation } from "../Formation";
import { fightLayouts } from "../formationCopy";
import { raidEncounters } from "../instanceData";
import type { LootItem } from "../InstanceLootTable";
import { countsOnly, lootFrequency } from "../lootFrequency";
import { modelAppearance, modelThumbnail } from "../modelAppearance";
import { Supplies } from "../Supplies";
import { supplyCopy } from "../supplyCopy";
import { accessCopy } from "./accessCopy";
import { CopyTactics } from "./CopyTactics";
import { bossOrder } from "./interiors";
import { previewCopy, rolePreview } from "./previewCopy";
import { RaidChanges } from "./RaidChanges";
import type { RaidId } from "./raidInfo";
import { raidModels } from "./raidModels";
import { RaidTimeline } from "./RaidTimeline";
import { RaidKill, RaidWeek } from "./RaidWeek";
import { routeCopy } from "./routeCopy";
import previews from "./spellPreview.json";
import { tactics } from "./tactics";
import s from "./raid.module.css";

const parties = ["tank", "healer", "dps"] as const;
const signs: Record<typeof parties[number], ReactNode> = { tank: <TankIcon size={18} />, healer: <HealerIcon size={18} />, dps: <DamageIcon size={18} /> };

function bossSkills(boss: string, slug: RaidId, lang: Lang): EncounterSkill[] {
  const at = lang === "ru" ? 1 : 0;
  const { notes } = tactics[boss];
  const labels = routeCopy[lang].roles;
  if (!notes) {
    const orders = rolePreview[boss as keyof typeof rolePreview];
    return [
      ...parties.map((party, i) => ({ key: party, party, name: labels[i + 1], text: orders[party][lang], sign: signs[party] })),
      ...previews[boss as keyof typeof previews].skills.map(skill => ({ key: String(skill.id), id: "preview-" + skill.id, name: skill.name[lang], text: skill.effect[lang], icon: skill.icon })),
    ];
  }
  if (slug === "onyxias-lair") return notes.map((note, i) => ({ key: String(i), name: routeCopy[lang].phases[i], text: note[at] }));
  const icons = [<PullIcon key="pull" size={18} />, signs.tank, signs.healer, signs.dps, <TriangleAlert key="risk" size={18} />];
  return notes.map((note, i) => ({ key: String(i), party: parties[i - 1], name: labels[i], text: note[at], sign: icons[i] }));
}

/** Every boss of the raid in the order they are met, on the same rows as the bosses of a dungeon. */
export function RaidBosses({ slug, lang, items }: { slug: RaidId; lang: Lang; items: LootItem[] }) {
  return <RaidWeek slug={slug} lang={lang} roles={slug !== "onyxias-lair"}><EncounterList>{bossOrder(slug).map((index, i) => {
    const boss = raidEncounters[slug][index];
    const { ru, notes } = tactics[boss];
    const name = lang === "ru" ? ru : boss;
    const skills = bossSkills(boss, slug, lang);
    const portrait = notes ? `/images/wow/forever/raids/${boss.toLowerCase().replaceAll("’", "").replaceAll(" ", "-")}.webp` : modelThumbnail(raidModels[boss][0]);
    return <EncounterRow key={boss} id={`boss-${index + 1}`} order={i + 1} lang={lang} name={name} alias={lang === "ru" ? boss : undefined} portrait={portrait}
      facts={<>
        {!notes && <small>{accessCopy[lang].gated} · {previewCopy[lang].status}</small>}
        <div className={s.actions}><RaidKill boss={boss} lang={lang} />
          <DungeonModel name={boss} label={name} lang={lang} portrait={portrait} appearance={modelAppearance(raidModels[boss], slug !== "onyxias-lair")} /></div>
      </>}
      links={<a href={`?boss=${index + 1}#route`}>{routeCopy[lang].map}</a>}
      skills={skills}
      items={items.filter(item => item.boss === boss).map(item => ({ id: item.id, name: item.name[lang], icon: item.icon, quality: item.quality, rate: item.rate && !countsOnly(item.rate) ? lootFrequency(item.rate, lang) : undefined }))}
      tools={<div className={s.tools}>
        <RaidTimeline boss={boss} row={`boss-${index + 1}`} lang={lang} />
        {fightLayouts[boss] && <Formation lang={lang} layout={fightLayouts[boss]} note={notes?.[0][lang === "ru" ? 1 : 0]} />}
        <RaidChanges subject={boss} lang={lang} />
        {notes && <details className={s.fold}><summary>{supplyCopy[lang].title}</summary><Supplies lang={lang} level={60} boss={boss} /></details>}
        <CopyTactics lang={lang} title={name} lines={skills.filter(skill => !skill.id).map(skill => ({ role: skill.party, text: `${skill.name} — ${skill.text}` }))} />
      </div>} />;
  })}</EncounterList></RaidWeek>;
}
