import type { CSSProperties } from "react";
import { AtlasNotice, AtlasTable, AtlasTabs, type AtlasColumn } from "@/components/atlas";
import { wowIconUrl } from "@/lib/games/wow/assets";
import { getLocalizedTalentSpells } from "@/lib/wow/localizedTalentSpells";
import { healerEncounters, type CastRow, type HealerProfile, type HealingRow, type LogMode, type LoggedAbility } from "@/lib/platform/rotation/healerLogModel";
import type { HealerLogs } from "@/lib/platform/rotation/healerLogs";
import { AbilityIcon } from "./AbilityIcon";
import { healerRotationCopy } from "./healerRotationCopy";
import type { RotationLabLocale } from "./rotationLabCopy";
import styles from "./healerRotation.module.css";

const modes: LogMode[] = ["raid", "mythic-plus"];

/** A healer's page: what the best players of the specialization cast, how often and what heals. */
export async function HealerRotation({ locale, logs }: { locale: RotationLabLocale; logs: Promise<HealerLogs | null> }) {
  const copy = healerRotationCopy[locale];
  const data = await logs;
  const shown = modes.flatMap((mode) => (data?.[mode] ? [{ mode, profile: data[mode] }] : []));
  if (!shown.length) return <div className={styles.empty}><AtlasNotice title={copy.empty} /></div>;

  const abilities = shown.flatMap(({ profile }) => [...profile.casts, ...profile.cooldowns, ...profile.healing]);
  const russian = locale === "ru" ? await getLocalizedTalentSpells(abilities.map(({ spellId }) => spellId), "ru", 5_000) : null;
  const nameOf = (ability: LoggedAbility) => russian?.get(ability.spellId)?.name ?? ability.name;
  const tabs = shown.map(({ mode, profile }) => ({ id: mode, label: copy.modes[mode], content: <Profile profile={profile} mode={mode} locale={locale} nameOf={nameOf} /> }));
  return (
    <div className={styles.page} data-healer-rotation="">
      {tabs.length > 1 ? <AtlasTabs tabs={tabs} label={copy.modesLabel} variant="segmented" /> : tabs[0].content}
    </div>
  );
}

function Profile({ profile, mode, locale, nameOf }: { profile: HealerProfile; mode: LogMode; locale: RotationLabLocale; nameOf: (ability: LoggedAbility) => string }) {
  const copy = healerRotationCopy[locale];
  const number = (value: number, digits = 1) => new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
  const clock = (seconds: number) => `${Math.floor(Math.round(seconds) / 60)}:${String(Math.round(seconds) % 60).padStart(2, "0")}`;
  const ability = <Row extends LoggedAbility>(): AtlasColumn<Row> => ({ key: "ability", header: copy.ability, rowHeader: true, className: styles.name, cell: (row) => <Ability ability={row} name={nameOf(row)} /> });
  const share = <Row extends { share: number }>(header: string, top: number): AtlasColumn<Row> => ({ key: "share", header, numeric: true, className: styles.share, cell: (row) => <Share value={row.share} of={top} text={`${number(row.share * 100)}%`} /> });
  const topOf = (rows: Array<{ share: number }>) => Math.max(...rows.map((row) => row.share), 0.01);
  const opener = profile.opener;
  const boss = opener ? healerEncounters[mode].find(({ id }) => id === opener.encounterId) : undefined;

  return (
    <div className={styles.profile}>
      {/* A dungeon starts with a run to the first pack: only a boss has an opener. */}
      {mode === "raid" && opener ? (
        <section className={styles.block} data-wide="">
          <div className={styles.heading}>
            <h2>{copy.opener}</h2>
            <a href={`https://www.warcraftlogs.com/reports/${encodeURIComponent(opener.code)}#fight=${opener.fightId}`} target="_blank" rel="noopener noreferrer nofollow">{boss ? `${opener.player} · ${locale === "ru" ? boss.ru : boss.name}` : opener.player}</a>
          </div>
          <ol className={styles.opener}>
            {opener.abilities.map((entry, index) => <li key={index}><Ability ability={entry} name={nameOf(entry)} /></li>)}
          </ol>
        </section>
      ) : null}
      <div className={styles.side}>
        {profile.casts.length ? (
          <section className={styles.block}>
            <h2>{copy.casts}</h2>
            <AtlasTable<CastRow>
              label={copy.casts} rows={profile.casts} rowKey={(row) => row.name}
              columns={[ability<CastRow>(), { key: "perMinute", header: copy.perMinute, numeric: true, cell: (row) => number(row.perMinute) }, { ...share<CastRow>(copy.castShare, topOf(profile.casts)), className: styles.castShare }]}
            />
          </section>
        ) : null}
        {profile.cooldowns.length ? (
          <section className={styles.block}>
            <h2>{copy.cooldowns}</h2>
            <AtlasTable<CastRow>
              label={copy.cooldowns} rows={profile.cooldowns} rowKey={(row) => row.name}
              columns={[
                ability<CastRow>(),
                { key: "every", header: copy.every, numeric: true, cell: (row) => clock(row.every) },
                ...(mode === "raid" ? [{ key: "first", header: copy.first, numeric: true, cell: (row: CastRow) => clock(row.first) }] : []),
              ]}
            />
          </section>
        ) : null}
      </div>
      {profile.healing.length ? (
        <section className={styles.block}>
          <h2>{copy.healing}</h2>
          <AtlasTable<HealingRow>
            label={copy.healing} rows={profile.healing} rowKey={(row) => row.name}
            columns={[ability<HealingRow>(), share<HealingRow>(copy.healingShare, topOf(profile.healing))]}
          />
        </section>
      ) : null}
    </div>
  );
}

function Ability({ ability, name }: { ability: LoggedAbility; name: string }) {
  return (
    <span className={styles.ability}>
      <AbilityIcon ability={{ id: String(ability.spellId), name, hint: "", iconUrl: wowIconUrl(ability.icon) ?? "", spellId: ability.spellId }} size="sm" />
      <span>{name}</span>
    </span>
  );
}

function Share({ value, of, text }: { value: number; of: number; text: string }) {
  return <span className={styles.bar} style={{ "--share": `${Math.round(value / of * 100)}%` } as CSSProperties}>{text}</span>;
}
