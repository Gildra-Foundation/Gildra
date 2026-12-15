"use client";
import { lootFrequency } from "./lootFrequency";
import { bossLootQuery, encounterSource } from "./lootSource";
import { DungeonCasts } from "./DungeonCasts";
import { Formation } from "./Formation";
import { dungeonLayouts } from "./formationCopy";
import { TacticBrief } from "./TacticBrief";
import { dungeonText } from "../shared/dungeons/dungeonCopy";
import { UnitFacts, AbilityTip } from "./DungeonIntel";
import type { LootItem } from "./InstanceLootTable";
import { RecordTooltip } from "./library/RecordTooltip";
import { AtlasTooltip } from "@gildra/atlas-ui/AtlasTooltip";
import { navigateDungeon } from "./map/navigation";
import { AbilityIcon } from "./DungeonIcon";
import { DungeonModel } from "./DungeonModel";
import { DungeonPortrait } from "../shared/dungeons/DungeonPortrait";
import { roleAdvice } from "./map/roleAdviceCopy";
import { usePartyRole } from "../shared/dungeons/useDungeonSave";
import { useEffect } from "react";
import { ChevronDown, Skull } from "lucide-react";
import { WOW_UI_TEXTURES } from "@/lib/games/wow/assets";
import type { Lang } from "@/lib/i18n-paths";
import type { DungeonGuide } from "./dungeonGuides";
import { abilityImage } from "./dungeonMedia";
import { revealEncounter } from "./DungeonRoute";
import { updateGuide } from "./guideQuery";
import { dungeonGuideCopy } from "./dungeonGuideCopy";
import { bossName } from "./encounterNames";
import { foreverIconFrame, foreverPanelStyles } from "./shared/ForeverPanel";
import { ForeverChips } from "./shared/ForeverTabs";
import { instanceName } from "./instanceLocalization";
import styles from "./dungeonGuide.module.css";

type Role = "tank" | "healer" | "dps";
type Mechanic = NonNullable<DungeonGuide["bosses"][number]["mechanics"]>[number] & { nameRu?: string; roles?: Role[] };
type Boss = DungeonGuide["bosses"][number] & { preparation?: Record<Lang, string>[]; nameRu?: string };
const ROLES: Role[] = ["tank", "healer", "dps"];
const audienceRole: Record<string, Role> = { Tank: "tank", Healer: "healer", Damage: "dps" };
const mechanicRoles = (mechanic: Mechanic): Role[] => mechanic.roles?.length ? mechanic.roles : audienceRole[mechanic.audience?.en ?? ""] ? [audienceRole[mechanic.audience!.en]] : [];
const bossRoles = (boss: Boss) => ROLES.filter(role => boss.mechanics?.some((mechanic: Mechanic) => mechanicRoles(mechanic).includes(role)));
const mechanicName = (mechanic: Mechanic, lang: Lang) => lang === "ru" ? mechanic.nameRu ?? instanceName(mechanic.name, lang) : mechanic.name;
const portraitFrame = foreverIconFrame(80);

/** The bosses in the order of the run: portrait, name, the roles with a job in the fight; the card opens the abilities and what to do. */
type Page = {
  pull: number; floor?: number; context?: string;
  drops: LootItem[];
};
export function DungeonEncounters({ bosses, lang, scene, journal }: { bosses: Boss[]; lang: Lang; scene?: string; journal: Page[] }) {
  const ru = lang === "ru";
  const [role, setRole] = usePartyRole();
  const t = dungeonGuideCopy[lang];
  const roleName: Record<Role, string> = { tank: t.tank, healer: t.healer, dps: t.dps };
  useEffect(() => {
    const reveal = () => revealEncounter(window.location.hash);
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  return <>
    {bosses.length > 0 && <div id="encounter-role" className={styles.roleFilter}>
      <ForeverChips label={t.role} chips={[
        { label: t.all, active: role === "all", onClick: () => setRole("all") },
        ...ROLES.map(value => ({ label: roleName[value], icon: WOW_UI_TEXTURES.roles[value], active: role === value, onClick: () => setRole(value) })),
      ]} />
    </div>}
    <ol className={styles.bosses} data-forever-cascade="">
      {bosses.map((boss, index) => {
        const roles = bossRoles(boss);
        const page = journal[index];
        const source = encounterSource(page.drops);
        const preparation = boss.preparation?.filter(note => note[lang] !== page.context);
        const mechanics = (boss.mechanics ?? []).slice().sort((a, b) =>
          Number(mechanicRoles(b).includes(role as Role)) - Number(mechanicRoles(a).includes(role as Role)));
        const tip = roleAdvice(boss.name, role, lang);
        const lines = [...(tip ? [tip] : []), ...mechanics.map(m => mechanicName(m, lang) + " — " + m.response[lang]),
          ...(preparation ?? []).map(note => note[lang]), page.context ?? ""];
        const head = <>
          <span className={`${foreverPanelStyles.iconFrame} ${styles.portrait}`} style={portraitFrame}>
            {boss.portrait ? <DungeonPortrait src={boss.portrait} size={80} shape="framed" /> : <Skull aria-hidden="true" />}
          </span>
          <span className={styles.bossHead}>
            <span className={styles.bossName}><span className={styles.bossOrder}>{index + 1}</span>{bossName(boss, lang)}</span>
            {!!boss.mechanics?.length && <span className={styles.bossAbilities}>{boss.mechanics.map((mechanic: Mechanic) => mechanicName(mechanic, lang)).join(" · ")}</span>}
          </span>
          {!!roles.length && <span className={styles.bossRoles}>{roles.map(value =>
            // eslint-disable-next-line @next/next/no-img-element
            <img key={value} src={WOW_UI_TEXTURES.roles[value]} width={22} height={22} alt={roleName[value]} title={roleName[value]} data-on={role === "all" || role === value ? "" : undefined} loading="lazy" />)}</span>}
        </>;
        return <li key={boss.name} id={`encounter-${index + 1}`} tabIndex={-1} className={styles.boss}>
          <details name={`boss-pair-${Math.floor(index / 2)}`}>
            <summary className={styles.bossSummary}>{head}<ChevronDown className={styles.chevron} aria-hidden="true" /></summary>
            <div className={styles.bossBody}>
              <div className={styles.tactics}>
                <div className={styles.scene} style={scene ? { backgroundImage: `linear-gradient(95deg, #090e16f5, #090e1699), url("${scene}")` } : undefined}>
                  {boss.portrait && <DungeonModel name={boss.name} label={bossName(boss, lang)} lang={lang} portrait={boss.portrait} />}
                  {page.context && <p>{page.context}</p>}
                  {page.pull ? <a href={`#pull-${page.pull}`} onClick={event => {
                    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                    event.preventDefault();
                    navigateDungeon(event.currentTarget.hash, page.floor);
                    document.getElementById("map")?.scrollIntoView();
                  }}>{dungeonText(ru).showOnMapPull} {page.pull} ↑</a> :
                    <a href="#map">{dungeonText(ru).dungeonOverview} ↑</a>}
                </div>
                <TacticBrief title={bossName(boss, lang)} lang={lang} lines={lines}>
                {tip && role !== "all" && <p data-role-advice={role}><strong>{roleName[role]} · </strong>{tip}</p>}
                {!!preparation?.length && <div className={styles.bossPreparation}><h4>{t.preparation}</h4>{preparation.map(note => <p key={note.en}>{note[lang]}</p>)}</div>}
                {dungeonLayouts[boss.name] && <Formation lang={lang} layout={[dungeonLayouts[boss.name]]} />}
                <DungeonCasts boss={boss.name} lang={lang} />
                <UnitFacts name={boss.name} lang={lang} />
                {!!boss.mechanics?.length && <dl className={styles.mechanics}>{mechanics.map((mechanic: Mechanic) => <div key={mechanic.name} data-match={mechanicRoles(mechanic).includes(role as Role) ? "" : undefined}>
                  <dt className={styles.spell}>
                    {mechanic.name.split(" · ").map((name, i) =>
                      <AbilityTip key={name} name={boss.name} ability={name} lang={lang}
                        label={mechanicName(mechanic, lang).split(" · ")[i]} advice={mechanic.response[lang]}
                        icon={(!i && mechanic.icon) || abilityImage(name)} />)}
                    <span>{mechanicName(mechanic, lang)}{mechanic.audience && <span className={styles.audience}>{mechanic.audience[lang]}</span>}</span>
                  </dt>
                  <dd>{mechanic.response[lang]}</dd>
                </div>)}</dl>}
                </TacticBrief>
              </div>
              <div className={styles.treasure}>
                {!!page.drops.length && <h4>{t.loot}</h4>}
                {page.drops.map(drop => <AtlasTooltip key={drop.id} content={drop.record
                  ? <RecordTooltip record={drop.record} lang={lang} />
                  : <span>{drop.name[lang]} · {dungeonText(ru).itemLevel} {drop.itemLevel}</span>}>
                  <a href={drop.url} {...(drop.external ? { target: "_blank", rel: "noreferrer" } : {})}>
                    <AbilityIcon src={drop.icon} />{drop.name[lang]}{drop.rate && ` · ${lootFrequency(drop.rate, lang)}`}
                  </a>
                </AtlasTooltip>)}
                {source ? <a href={`?lootFrom=${encodeURIComponent(source)}#loot`} onClick={event => {
                  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  updateGuide(bossLootQuery(source), "loot");
                  document.getElementById("loot")?.scrollIntoView();
                }}>{t.bossLoot} ↓</a> : <small>{dungeonText(ru).noVerifiedData}</small>}
                <a href="?showDrops=all#loot">{dungeonText(ru).allDungeonLoot} ↓</a>
              </div>
            </div>
          </details>
        </li>;
      })}
    </ol>
  </>;
}
