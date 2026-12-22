import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  AddsIcon, DefensiveIcon, DispelIcon, DodgeIcon, FrontalIcon, HealerIcon, InterruptIcon, SpreadIcon, StackIcon, StopIcon, TankIcon,
} from "@gildra/atlas-ui/icons/game";
import type { AtlasIconComponent } from "@gildra/atlas-ui/icons/AtlasIcon";
import { AtlasShareButton } from "@gildra/atlas-ui/AtlasShareButton";
import { AtlasAnchorNav, AtlasBadge, AtlasFrame, AtlasHero, AtlasSection, AtlasSplit, AtlasTable, type AtlasBadgeTone } from "@/components/atlas";
import hub from "@/components/wow/shared/instanceCard/instanceCard.module.css";
import { getLootIcon, type Boss, type Mechanic, type MechanicTag } from "@/lib/lairs";
import { trail } from "@/lib/routes/registry";
import { wowGuideText } from "@/lib/wow/sourceLocale";
import { CopyWaypointButton } from "./CopyWaypointButton";
import { capital, lairsCopy, mechanicActions, type LairsLocale } from "./lairsCopy";
import styles from "./lairs.module.css";

const toneByMechanic: Record<Mechanic["tone"], AtlasBadgeTone> = { danger: "negative", frost: "info", control: "caution", tank: "neutral" };
const iconByTag: Record<MechanicTag, AtlasIconComponent> = {
  DODGE: DodgeIcon, SOAK: StackIcon, INTERRUPT: InterruptIcon, DISPEL: DispelIcon, HEAL: HealerIcon, TANK: TankIcon, KILL: AddsIcon, RUN: DodgeIcon,
  MOVE: DodgeIcon, SPREAD: SpreadIcon, FRONTAL: FrontalIcon, TANK_SWAP: TankIcon, DEFENSIVE: DefensiveIcon, HARD_CC: StopIcon, TARGET_PRIORITY: AddsIcon,
};

/** The ability's id on the page; letters of any alphabet stay (a Russian name used to leave only "spell--" for every ability). */
export function spellAnchor(name: string) {
  return `spell-${name.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "")}`;
}

export function LairBossGuide({ boss, nextBoss, locale = "ru" }: { boss: Boss; nextBoss: Boss; locale?: LairsLocale }) {
  const copy = lairsCopy[locale];
  const prefix = locale === "ru" ? "/ru" : "";
  const positioning = boss.positioning ?? [];
  // A single-difficulty world boss repeats the facts next to the map: the table only earns a place on lairs.
  const showDifficulty = boss.difficulties.length > 1;
  const chapters = [
    // First: on a wide screen the map stands beside every chapter of the fight, the strip marks the one being read.
    { href: "#where", label: copy.whereChapter },
    { href: "#abilities", label: copy.abilitiesChapter },
    ...(positioning.length ? [{ href: "#positioning", label: copy.positioningChapter }] : []),
    ...(showDifficulty ? [{ href: "#difficulty", label: copy.difficultyChapter }] : []),
    { href: "#loot", label: copy.lootChapter },
  ];
  const facts = [
    [copy.access, boss.farm.access], [copy.reset, boss.reset], [copy.lockout, boss.farm.lockout], [copy.bestReward, boss.farm.best], [copy.size, boss.composition.size],
    // An open-world group has no set roles.
    ...(boss.kind === "lair" ? [[copy.tanks, boss.composition.tanks], [copy.healers, boss.composition.healers]] : []),
  ];
  return (
    <AtlasFrame lang={locale} className={hub.hub} scene="lairs" dataAttributes={{ "data-lairs-root": true }}>
      <AtlasHero
        breadcrumbs={trail(locale, "lairs", { label: boss.name })}
        breadcrumbsLabel={copy.breadcrumbsLabel}
        eyebrow={<>{boss.kind === "lair" ? copy.lairType : copy.worldType} · {boss.zone}</>}
        title={boss.name}
        lede={boss.summary}
        actions={<>
          {boss.farm.waypoint ? <CopyWaypointButton waypoint={boss.farm.waypoint} labels={{ label: copy.copyWaypoint, copied: copy.copied, failed: copy.copyFailed }} /> : null}
          <AtlasShareButton title={boss.name} locale={locale} />
        </>}
        aside={<div className={styles.portrait}><Image src={boss.portrait} alt={boss.name} fill priority sizes="(max-width: 720px) 100vw, 360px" /></div>}
      />
      <AtlasAnchorNav items={chapters} label={copy.chapters} />

      <AtlasSplit weights={[2, 1]} className={styles.answer}>
        <div className={styles.fight}>
          <AtlasSection id="abilities" title={copy.abilitiesTitle}>
            <ol className={styles.abilities}>
              {boss.mechanics.map((mechanic) => (
                <li key={mechanic.name} id={spellAnchor(mechanic.name)}>
                  <Image src={mechanic.icon} alt="" width={48} height={48} />
                  <div>
                    <div className={styles.abilityHead}>
                      <h3>{mechanic.spellId ? <a href={`https://www.wowhead.com/spell=${mechanic.spellId}`} target="_blank" rel="noreferrer">{mechanic.name}</a> : mechanic.name}</h3>
                      {(mechanic.tags ?? [mechanic.action]).map((tag) => {
                        const Icon = iconByTag[tag];
                        return <AtlasBadge key={tag} tone={toneByMechanic[mechanic.tone]} icon={<Icon />}>{mechanicActions[locale][tag]}</AtlasBadge>;
                      })}
                      <span className={styles.who}>{wowGuideText(mechanic.role, locale)}</span>
                    </div>
                    <p>{mechanic.description}</p>
                    <p className={styles.response}>{mechanic.response}</p>
                    {/* The boss itself is already the page. */}
                    {mechanic.castBy && mechanic.castBy !== boss.name ? <small className={styles.who}>{mechanic.castBy}</small> : null}
                  </div>
                </li>
              ))}
            </ol>
          </AtlasSection>
          {positioning.length ? (
            <AtlasSection id="positioning" title={copy.positioningTitle}>
              <dl className={styles.positions}>{positioning.map((item) => <div key={item.label}><dt>{item.label}</dt><dd>{item.text}</dd></div>)}</dl>
            </AtlasSection>
          ) : null}
        </div>

        <AtlasSection id="location" title={copy.whereTitle} className={styles.beside}>
          <div id="where" className={styles.where}>
            <Image src={boss.map} alt={copy.mapAlt(boss.zone)} width={720} height={450} sizes="(max-width: 1100px) 100vw, 420px" />
            <p>{boss.zone} · {boss.coordinates}</p>
            <dl>{facts.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
          </div>
        </AtlasSection>
      </AtlasSplit>

      {showDifficulty ? (
        <AtlasSection id="difficulty" title={copy.difficultyTitle}>
          <AtlasTable label={copy.difficultyTitle} layout="cards" rows={boss.difficulties} rowKey={(row) => row.name} columns={[
            { key: "name", header: copy.difficulty, rowHeader: true, cell: (row) => capital(row.name) },
            { key: "group", header: copy.group, cell: (row) => row.group },
            { key: "reward", header: copy.reward, cell: (row) => row.reward },
            { key: "note", header: copy.feature, cell: (row) => row.note },
          ]} />
        </AtlasSection>
      ) : null}

      <AtlasSection id="loot" title={copy.lootTitle}>
        <AtlasTable
          label={copy.lootTitle}
          layout="cards"
          className={styles.loot}
          rows={boss.loot}
          rowKey={(item) => item.name}
          columns={[
            {
              key: "item", header: copy.item, rowHeader: true,
              cell: (item) => (
                <span className={styles.lootItem}>
                  <Image src={getLootIcon(item.name)} alt="" width={36} height={36} />
                  {item.itemId ? <a href={`https://www.wowhead.com/item=${item.itemId}`} target="_blank" rel="noreferrer">{item.name}</a> : <span>{item.name}</span>}
                </span>
              ),
            },
            { key: "slot", header: copy.slot, cell: (item) => item.slot },
            { key: "armor", header: copy.armor, cell: (item) => item.armor },
            { key: "stats", header: copy.stats, cell: (item) => item.stats },
            { key: "priority", header: copy.priority, className: styles.value, cell: (item) => item.priority },
          ]}
        />
      </AtlasSection>

      <nav className={styles.next} aria-label={copy.nextBoss}>
        <Link href={`${prefix}/wow/lairs/${nextBoss.slug}`} prefetch={false}>
          <Image src={nextBoss.portrait} alt="" width={48} height={48} />
          <span><small>{copy.nextBoss}</small><strong>{nextBoss.name}</strong></span>
          <ArrowRight aria-hidden="true" />
        </Link>
      </nav>
    </AtlasFrame>
  );
}
