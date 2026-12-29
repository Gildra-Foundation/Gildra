import { raidHubEntries } from "@/lib/data/wow/raid/raidHubData";
import { AtlasButton, AtlasLinkButton } from "@gildra/atlas-ui/AtlasButton";
import Image from "next/image";
import type { CSSProperties } from "react";
import { ArrowLeft, ArrowUpRight, RefreshCw } from "lucide-react";
import { AtlasHero, AtlasSection } from "@/components/atlas";
import { AtlasBreadcrumbs } from "@gildra/atlas-ui/AtlasBreadcrumbs";
import { AtlasHidden } from "@gildra/atlas-ui/AtlasHidden";
import { CharacterEquipment } from "./CharacterEquipment";
import { defaultTalentSpecTheme, getTalentSpecThemeById } from "@/lib/talentSpecThemes";
import type { TalentCalculatorData } from "@/lib/talentCalculatorData";
import { dungeonBackdropSmall } from "@/lib/wow/dungeonArtDirection";
import { dungeonRoutes } from "@/lib/data/wow/mythic/dungeonRoutes";
import { wowSourceName, wowSourceNameLang } from "@/lib/wow/sourceLocale";
import { runHref } from "@/lib/games/wow/mythicPlusRunTypes";
import { clock, runClock } from "@/lib/games/wow/mythicPlusRunsTypes";
import { realmName, leaderboardSearch, talentsUrl, leaderboardSpec } from "@/lib/games/wow/mplusLeaderboardView";
import { formatNumber } from "@/lib/format";
import { trail } from "@/lib/routes/registry";
import type { PlayerProfile } from "@/lib/wow/playerProfile";
import { playerProfilePath, type PlayerStanding, type PlayerBestRun, type PlayerKey, type PlayerRaid } from "@/lib/wow/playerProfileView";
import auditStyles from "./characterProfile.module.css";
import { PlayerTalents } from "./PlayerTalents";
import { playerProfileCopy, type PlayerProfileCopy } from "./playerProfileCopy";
import styles from "./playerProfile.module.css";

type Locale = "en" | "ru";
const numberLocale = { en: "en-US", ru: "ru-RU" } as const;
const leaderboardHref = (locale: Locale, region: string) => `${locale === "ru" ? "/ru" : ""}/wow/mythic-plus/leaderboard${leaderboardSearch({ region: region as PlayerKey["region"] })}`;

function crumbs(locale: Locale, region: string, label: string) {
  const items = trail(locale, "mythicPlusLeaderboard", { label });
  return items.map((item, index) => index === items.length - 2 ? { ...item, href: leaderboardHref(locale, region) } : item);
}

/** A public character profile (the route puts it in the Characters frame, CharacterProfileFrame): hero, equipment, talents, the season's best keys and raid progress. */
export function PlayerProfilePage({ locale, profile, talentData }: { locale: Locale; profile: PlayerProfile; talentData: TalentCalculatorData | null }) {
  const copy = playerProfileCopy[locale];
  const prefix = locale === "ru" ? "/ru" : "";
  const { snapshot, key } = profile;
  const { character } = snapshot;
  const theme = getTalentSpecThemeById(profile.specId) ?? defaultTalentSpecTheme;
  const spec = leaderboardSpec(profile.specId);
  const loadout = snapshot.activeTalentLoadout;
  return (
    <div
      className={`${auditStyles.page} ${styles.page}`}
      data-character-atlas
      data-player-profile
      style={{
        "--spec-accent": theme.accent, "--spec-hot": theme.hot, "--spec-rgb": theme.accentRgb,
      } as CSSProperties}
    >
      <header className={auditStyles.head} data-character-identity>
        <AtlasBreadcrumbs className={auditStyles.crumbs} label={copy.breadcrumbs} items={crumbs(locale, key.region, character.name)} />
        <div className={auditStyles.who}>
          <img className={auditStyles.avatar} src={snapshot.media?.avatar ?? snapshot.specialization.iconUrl} alt="" width={56} height={56} decoding="async" />
          <div>
            <h1>{character.name}</h1>
            <p>{[snapshot.specialization.specName, snapshot.specialization.className, `${copy.level} ${character.level}`, character.race, `${profile.realmName} (${key.region.toUpperCase()})`, profile.guild ? `‹${profile.guild}›` : ""].filter(Boolean).join(" · ")}</p>
          </div>
        </div>
        <div className={auditStyles.side}>
          <dl className={auditStyles.facts} aria-label={copy.summary}>
            <div><dt>{copy.itemLevel}</dt><dd>{formatNumber(character.itemLevel, locale, 3)}</dd></div>
            {profile.rating ? <div><dt>{copy.rating}</dt><dd style={{ color: profile.rating.color }}>{formatNumber(Math.round(profile.rating.value), locale)}</dd></div> : null}
          </dl>
          <p className={styles.links}>
            <a href={profile.armoryUrl} target="_blank" rel="noreferrer">{copy.armory}<ArrowUpRight aria-hidden="true" /></a>
            <a href={`https://raider.io/characters/${key.region}/${encodeURIComponent(key.realm)}/${encodeURIComponent(character.name)}`} target="_blank" rel="noreferrer">{copy.raiderIo}<ArrowUpRight aria-hidden="true" /></a>
          </p>
        </div>
      </header>

      <CharacterEquipment snapshot={snapshot} lang={locale} modelItemsUrl={`/api${playerProfilePath(key.region, key.realm, key.name)}/model-items`} />

      {talentData && loadout ? (
        <PlayerTalents
          data={talentData}
          specSlug={theme.slug}
          loadout={loadout}
          calculatorHref={spec ? talentsUrl(spec, loadout, profile.heroTreeId, prefix) : `${prefix}/talents/${theme.slug}?import=${encodeURIComponent(loadout)}`}
          localePrefix={prefix}
          copy={{ talents: copy.talents, copyBuild: copy.copyBuild, copied: copy.copied, openCalculator: copy.openCalculator }}
        />
      ) : null}

      {profile.runs.length || profile.raids.length ? <div className={styles.season}>
        {profile.runs.length ? <BestRuns runs={profile.runs} locale={locale} copy={copy} /> : null}
        {profile.raids.length ? <RaidProgress raids={profile.raids} locale={locale} copy={copy} /> : null}
      </div> : null}
    </div>
  );
}

function dungeonName(run: PlayerBestRun, locale: Locale) {
  const route = run.slug ? dungeonRoutes[run.slug] : undefined;
  const source = route?.name ?? run.name;
  return { name: route ? wowSourceName(source, locale, route.nameRu) : run.name, lang: route ? wowSourceNameLang(source, locale, route.nameRu) : locale };
}

function BestRuns({ runs, locale, copy }: { runs: PlayerBestRun[]; locale: Locale; copy: PlayerProfileCopy }) {
  const prefix = locale === "ru" ? "/ru" : "";
  const date = new Intl.DateTimeFormat(numberLocale[locale], { day: "numeric", month: "short", timeZone: "UTC" });
  return (
    <AtlasSection id="mythic-plus" title={copy.mythicPlus} className={styles.section}>
        <ol className={styles.runs}>
          {runs.map((run) => {
            const name = dungeonName(run, locale);
            const shown = run.timerMs ? runClock({ timerMs: run.timerMs, clearMs: run.durationMs }) : null;
            const used = run.timerMs ? Math.min(100, (run.durationMs / run.timerMs) * 100) : undefined;
            const body = <>
              <span className={styles.runArt} aria-hidden="true">
                {run.slug ? <Image src={dungeonBackdropSmall(run.slug)} alt="" fill sizes="64px" /> : null}
              </span>
              <span className={styles.runKey}>
                <b>+{run.level}</b>
                <span aria-label={copy.upgrades(run.upgrades)} data-depleted={run.upgrades === 0 || undefined}>{run.upgrades ? "★".repeat(run.upgrades) : copy.depleted}</span>
              </span>
              <span className={styles.runMain}>
                <span className={styles.runDungeon} lang={name.lang}>{name.name}</span>
                {used !== undefined ? <span className={styles.runClock} data-depleted={!run.timed || undefined} aria-hidden="true"><span style={{ inlineSize: `${used}%` }} /></span> : null}
                <span className={styles.runMeta}>
                  <span><b>{clock(shown?.clearMs ?? run.durationMs)}</b>{shown ? ` / ${clock(shown.timerMs)}` : ""}</span>
                  {run.completedAt ? <time dateTime={new Date(run.completedAt).toISOString()}>{date.format(new Date(run.completedAt))}</time> : null}
                </span>
              </span>
              <span className={styles.runScore} style={{ "--rating-color": run.color } as CSSProperties}>
                <b>{formatNumber(run.rating, locale)}</b>
                <span>{copy.points}</span>
              </span>
            </>;
            return (
              <li key={run.dungeonId}>
                {run.runId
                  ? <a className={styles.run} href={runHref(prefix, run.runId)} aria-label={copy.openRun(name.name, run.level)}>{body}</a>
                  : <div className={styles.run}>{body}</div>}
              </li>
            );
          })}
        </ol>
    </AtlasSection>
  );
}

function RaidProgress({ raids, locale, copy }: { raids: PlayerRaid[]; locale: Locale; copy: PlayerProfileCopy }) {
  const prefix = locale === "ru" ? "/ru" : "";
  return (
    <AtlasSection id="raids" title={copy.raids} className={styles.section}>
        <ul className={styles.raids}>
          {raids.map((raid) => {
            const scene = raidHubEntries.find(entry => entry.slug === raid.slug);
            return (
              <li key={raid.id} className={styles.raid}>
                {raid.slug
                  ? <a className={styles.raidName} href={`${prefix}/wow/raids/${raid.slug}`} lang={wowSourceNameLang(raid.name, locale)}>
                      {scene && <Image src={scene.sceneArt ?? scene.artwork} width={48} height={32} alt="" />}
                      {wowSourceName(raid.name, locale)}
                    </a>
                  : <span className={styles.raidName} lang={wowSourceNameLang(raid.name, locale)}>{wowSourceName(raid.name, locale)}</span>}
                <ul className={styles.modes}>
                  {raid.modes.map((mode) => (
                    <li key={mode.difficulty} className={styles.mode} data-difficulty={mode.difficulty.toLowerCase()} data-complete={mode.killed >= mode.total || undefined}>
                      <span className={styles.modeLabel} title={copy.difficulty[mode.difficulty]}><abbr title={copy.difficulty[mode.difficulty]}>{copy.difficultyShort[mode.difficulty]}</abbr></span>
                      <span className={styles.modeBar} aria-hidden="true"><span style={{ inlineSize: `${Math.min(100, (mode.killed / mode.total) * 100)}%` }} /></span>
                      <b className={styles.modeCount}>{mode.killed}/{mode.total}</b>
                      <AtlasHidden>{copy.difficulty[mode.difficulty]}</AtlasHidden>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
    </AtlasSection>
  );
}

/** Blizzard did not answer (or the per-minute budget is spent): the same frame, a short state and a retry. */
export function PlayerProfileUnavailable({ locale, playerKey, standing }: { locale: Locale; playerKey: PlayerKey; standing: PlayerStanding | null }) {
  const copy = playerProfileCopy[locale];
  const { region } = playerKey;
  const checked = standing && new Intl.DateTimeFormat(numberLocale[locale], { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(standing.checkedAt));
  const retryHref = playerProfilePath(region, playerKey.realm, playerKey.name, locale === "ru" ? "/ru" : "");
  return (
    <div className={`${auditStyles.page} ${styles.page}`} data-player-profile={standing ? "summary" : "unavailable"}>
        <AtlasHero
          align="start"
          breadcrumbs={crumbs(locale, region, copy.unavailableTitle).slice(0, -1)}
          breadcrumbsLabel={copy.breadcrumbs}
          title={standing ? `${standing.name} · ${realmName(standing.realm, locale)}` : playerKey.name.charAt(0).toLocaleUpperCase(locale) + playerKey.name.slice(1)}
          stats={standing ? [
            { value: formatNumber(standing.score, locale, 1), label: copy.rating },
            ...(standing.itemLevel ? [{ value: formatNumber(standing.itemLevel, locale), label: copy.itemLevel }] : []),
          ] : undefined}
          statsLabel={copy.summary}
          lede={checked ? copy.standing(checked) : copy.unavailable}
          actions={<div className={styles.actions}>
            <form action={retryHref} method="get">
              <AtlasButton type="submit" variant="primary" icon={<RefreshCw aria-hidden="true" />}>{copy.retry}</AtlasButton>
            </form>
            <AtlasLinkButton href={leaderboardHref(locale, region)} icon={<ArrowLeft aria-hidden="true" />}>{copy.back}</AtlasLinkButton>
          </div>}
        />
    </div>
  );
}
