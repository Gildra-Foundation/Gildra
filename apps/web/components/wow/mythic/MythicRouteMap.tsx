import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { CompsIcon, MetaIcon } from "@gildra/atlas-ui/icons/sections";
import { RouteIcon } from "@gildra/atlas-ui/icons/game";
import { AtlasAnchorNav, AtlasDisclosure, AtlasFillGrid, AtlasFrame, AtlasHero, AtlasLinkButton, AtlasSection, AtlasTable } from "@/components/atlas";
import { RelatedLinks } from "@/components/wow/shared/RelatedLinks";
import { relatedCopy } from "@/components/wow/shared/relatedLinksCopy";
import type { DungeonRoute, DungeonSelectorOption } from "@/lib/data/wow/mythic/dungeonRoutes";
import { upgradeMarks } from "@/lib/games/wow/mythicPlusRunTypes";
import { p, type Lang } from "@/lib/i18n-paths";
import { trail } from "@/lib/routes/registry";
import { dungeonArtDirections, dungeonBackdropSmall, dungeonCardScene } from "@/lib/wow/dungeonArtDirection";
import { vaultRank } from "@/lib/wow/gearFarm/drops";
import { wowSourceName } from "@/lib/wow/sourceLocale";
import { DungeonSync } from "../shared/dungeons/DungeonSync";
import { DungeonBosses } from "./DungeonBosses";
import type { DungeonCombatIntel } from "./dungeonCombatIntel.types";
import { DungeonEnemies } from "./DungeonEnemies";
import { DungeonLoot } from "./DungeonLoot";
import type { DungeonPageModel } from "./dungeonPage.types";
import { dungeonPageCopy } from "./dungeonPageCopy";
import { dungeonPageModel } from "./dungeonPageModel.server";
import { DungeonSelect } from "./DungeonSelect";
import { DungeonTalentCalculatorButton } from "./DungeonTalentCalculatorButton";
import { bookKey } from "./guideCopy";
import { playerClasses, playerSpecs } from "./playerTools";
import { PullWorkbench } from "./PullWorkbench";
import { RunJournal } from "./RunJournal";
import { SeasonEntrance, SeasonStar } from "./SeasonEntrance";
import styles from "./dungeonPage.module.css";

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
/** Item levels of the season's upgrade tracks, rank by rank. */
const tracks: Record<number, number[]> = { 616: [292, 295, 298, 302, 305, 308], 617: [305, 308, 311, 315, 318, 321], 618: [318, 321, 324, 328, 331, 334] };
/** Rewards grow up to +10. */
const lootLevels = [2, 3, 4, 5, 6, 7, 8, 9, 10].map((key) => {
  const vault = vaultRank(key)!;
  return { key, drop: key < 6 ? tracks[616][Math.max(1, key - 2)] : tracks[617][Math.min(2, Math.floor(key / 2) - 3)], vault: tracks[vault.group][vault.rank - 1] };
});

type Props = { locale: Lang; dungeon: DungeonRoute; dungeonOptions: DungeonSelectorOption[]; combatIntel: DungeonCombatIntel };

/**
 * The one page of every Mythic+ dungeon: facts, route on the map, bosses, enemies, loot, the other dungeons.
 * A dungeon differs by its data, its picture and its accent; what it has no data for is left out.
 */
export function MythicRouteMap({ locale, dungeon, dungeonOptions, combatIntel }: Props) {
  const copy = dungeonPageCopy[locale], hub = p(locale, "/wow/mythic-plus");
  const model = dungeonPageModel(combatIntel, locale);
  const nameOf = (option: Pick<DungeonSelectorOption, "name" | "nameRu">) => wowSourceName(option.name, locale, option.nameRu);
  const name = nameOf(dungeon), id = bookKey(dungeon.slug);
  const hrefOf = (slug: string) => `${hub}/midnight-season-2/${slug}`;
  const facts = [
    { label: copy.timer, value: clock(dungeon.timerSeconds) },
    ...upgradeMarks.map((mark) => ({ label: `+${mark.chests}`, value: clock(dungeon.timerSeconds * mark.share) })),
    ...(model.bosses.length ? [{ label: copy.bossesFact, value: String(model.bosses.length) }] : []),
    ...(model.forces ? [{ label: copy.forces, value: String(model.forces) }] : []),
  ];
  const sections = [
    ...(model.pulls.length ? [{ href: "#map", label: copy.route }] : []),
    ...(model.bosses.length ? [{ href: "#bosses", label: copy.bosses }] : []),
    ...(model.enemies.length ? [{ href: "#enemies", label: copy.enemies }] : []),
    ...(model.loot.length ? [{ href: "#loot", label: copy.loot }] : []),
  ];

  return (
    <AtlasFrame lang={locale} art={dungeonCardScene(dungeon.slug)} artPosition="center 30%" className={styles.page}
      sceneStyle={{ "--dungeon-accent": dungeonArtDirections[dungeon.slug].accent } as CSSProperties} dataAttributes={{ "data-dungeon": dungeon.slug }}>
      <AtlasHero
        className={styles.hero} title={name} breadcrumbsLabel={copy.breadcrumbs} breadcrumbs={trail(locale, "mythicPlus", { label: name })}
        toolbar={<div className={styles.toolbar}>
          <DungeonSelect label={copy.dungeon} value={hrefOf(dungeon.slug)} options={dungeonOptions.map((option) => ({ href: hrefOf(option.slug), name: nameOf(option) }))} />
          <SeasonEntrance slug={dungeon.slug} locale={locale} name={name} />
          <SeasonStar slug={dungeon.slug} locale={locale} name={name} />
        </div>}
        aside={<dl className={styles.facts} aria-label={copy.facts}>{facts.map((fact) => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}</dl>}
      />
      <AtlasAnchorNav label={copy.nav} items={sections} className={styles.nav} />

      <PullWorkbench key={dungeon.slug} locale={locale} slug={dungeon.slug} name={name} bosses={model.bosses.length} mapImage={model.mapImage} ordered={model.ordered} pulls={model.pulls} units={model.units} bloodlust={model.bloodlust}>
        <PullTable model={model} locale={locale} />
      </PullWorkbench>
      <DungeonBosses model={model} locale={locale} />
      <DungeonEnemies model={model} locale={locale} />
      {model.loot.length ? <DungeonLoot locale={locale} slug={dungeon.slug} items={model.loot} bosses={model.bosses.map(({ id: boss, name: title }) => ({ id: boss, name: title }))} levels={lootLevels}
        classes={playerClasses.map((entry) => ({ id: entry.id, name: entry.name[locale] }))} specs={playerSpecs.map((entry) => ({ id: entry.id, classId: entry.classId, name: entry.name[locale] }))} /> : null}

      <section className={styles.tools} aria-label={copy.tools}>
        <DungeonTalentCalculatorButton locale={locale} themeClassName={styles.tokens} />
        {model.routeUrl ? <AtlasLinkButton external href={model.routeUrl} icon={<RouteIcon size={18} />}>{copy.mdtRoute}</AtlasLinkButton> : null}
        <DungeonSync slug={id} ru={locale === "ru"} total={model.pulls.length} />
        <RunJournal id={id} locale={locale} />
      </section>

      <AtlasSection id="dungeons" title={copy.others}>
        <AtlasFillGrid as="ul" min={260} gap="sm">
          {dungeonOptions.filter((option) => option.slug !== dungeon.slug).map((option) => (
            <Link key={option.slug} className={styles.other} href={hrefOf(option.slug)} prefetch={false}>
              <Image src={dungeonBackdropSmall(option.slug)} alt="" width={84} height={56} sizes="84px" quality={75} loading="lazy" />
              <span><b>{nameOf(option)}</b><small>{clock(option.timerSeconds)}</small></span>
            </Link>
          ))}
        </AtlasFillGrid>
        <RelatedLinks label={relatedCopy[locale].label} links={[
          { href: `${hub}/comps?dungeon=${dungeon.slug}`, label: relatedCopy[locale].comps, icon: <CompsIcon /> },
          { href: `${hub}/routes?dungeon=${dungeon.slug}`, label: relatedCopy[locale].runs, icon: <RouteIcon /> },
          { href: `${hub}/meta`, label: relatedCopy[locale].meta, icon: <MetaIcon /> },
          { href: `${hub}/stats?dungeon=${dungeon.slug}`, label: relatedCopy[locale].stats },
        ]} />
      </AtlasSection>
    </AtlasFrame>
  );
}

/** The whole route at a glance, folded under the map; it is also the route in plain HTML. */
function PullTable({ model, locale }: { model: DungeonPageModel; locale: Lang }) {
  const copy = dungeonPageCopy[locale];
  const percent = (value: number) => `${value.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
  return (
    <AtlasDisclosure summary={model.ordered ? copy.allPulls : copy.allGroups}>
      <AtlasTable label={model.ordered ? copy.allPulls : copy.allGroups} rows={model.pulls} rowKey={(_, index) => String(index)} className={styles.pullTable} columns={[
        { key: "pull", header: model.ordered ? copy.pull : copy.group, rowHeader: true, cell: (_, index) => <a href={`#pull-${index + 1}`}>{index + 1}</a> },
        { key: "enemies", header: copy.enemyColumn, cell: (pull) => pull.enemies.map(({ unit, count }) => (count > 1 ? `${count} × ` : "") + model.units[unit].name).join(", ") },
        { key: "casts", header: copy.castsColumn, cell: (pull) => [...new Set(pull.enemies.flatMap(({ unit }) => model.units[unit].casts.filter((cast) => ["interrupt", "stop", "dispel", "purge"].includes(cast.action)).map((cast) => cast.name)))].join(", ") || "—" },
        { key: "forces", header: copy.forces, numeric: true, cell: (pull) => percent(pull.forces) },
        ...(model.ordered ? [{ key: "total", header: copy.totalColumn, numeric: true, cell: (pull: DungeonPageModel["pulls"][number]) => percent(pull.total) }] : []),
      ]} />
    </AtlasDisclosure>
  );
}
