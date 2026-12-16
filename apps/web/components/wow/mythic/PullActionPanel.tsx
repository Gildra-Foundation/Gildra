import { followGuideLink } from "./guideLink";
import { DungeonModel } from "../shared/dungeons/DungeonModel";
import {
  Ban,
  Shield,
  Crosshair,
  Footprints,
  Sparkles,
  Hand,
  ChevronDown,
  Heart,
  Skull,
  LockKeyhole,
  Package,
} from "lucide-react";
import { OptimizedResilientImage } from "@/components/media/OptimizedResilientImage";
import { DungeonSpellIcon } from "./DungeonSpellIcon";
import type { PullIntel } from "./mdtPullIntel";
import type { PlayerSpec } from "./playerTools";
import type { FieldGuide } from "./dungeonCombatIntel.types";
import type { TalentSpellSelection } from "./mythicTalentImport";
import { pullRoleTasks, type PullRoleSelection } from "./pullRole";
import { PlayerSpellAdvice } from "./PlayerSpellAdvice";
import { controlNames, translate } from "./guideCopy";
import { pullWorkspaceCopy } from "./pullWorkspaceCopy";
import styles from "./mdtPullMap.module.css";

const icons = {
  Кик: Ban,
  Стоп: Hand,
  Диспел: Sparkles,
  Пурж: Sparkles,
  Фокус: Crosshair,
  Уклонение: Footprints,
  Защита: Shield,
};

type Props = {
  guide?: FieldGuide;
  intel: PullIntel;
  locale: "ru" | "en";
  role: PullRoleSelection;
  spec?: PlayerSpec;
  spells?: TalentSpellSelection;
};
export function PullActionPanel({ guide, intel, locale, role, spec, spells }: Props) {
  const t = pullWorkspaceCopy[locale],
    tr = translate(locale);
  const mechanics = role === "all" ? intel.mechanics : pullRoleTasks(intel, role, spec, spells).mechanics;
  return (
    <div data-testid="pull-selected-actions" data-role={role}>
      {role !== "all" && intel.roleNotes[role].map((note) => <p key={note}>{note}</p>)}
      {intel.enemies.map((enemy) => {
        const id = enemy.npcId;
        const stats = id ? guide?.units[id] : undefined;
        const boss = id ? guide?.bosses.find((b) => b.npc.includes(id)) : undefined;
        const rows = mechanics.filter((a) => (id ? a.npcId === id : a.source === enemy.name));
        return (
          <article className={styles.unit} key={id ?? enemy.name} id={id ? "npc-" + id : undefined}>
            <div className={styles.unitHead}>
              <OptimizedResilientImage
                src={enemy.portraitUrl}
                width={44}
                height={44}
                sizes="44px"
                alt=""
                loading="lazy"
                fallback={
                  <span className={styles.portraitFallback} aria-hidden="true">
                    {enemy.name.slice(0, 1)}
                  </span>
                }
              />
              <strong>
                {boss && <Skull size={15} aria-label={t.boss} />} {enemy.count > 1 && enemy.count + " × "}
                {enemy.name}
              </strong>
              {enemy.displayId && enemy.portraitUrl && (
                <DungeonModel
                  name={enemy.name}
                  label={enemy.name}
                  portrait={enemy.portraitUrl}
                  retailDisplay={enemy.displayId}
                  lang={locale}
                />
              )}
            </div>
            {stats && (
              <details className={styles.stats}>
                <summary>
                  <Heart size={15} aria-hidden />
                  {tr("Stats", "Характеристики")}
                  <ChevronDown size={16} aria-hidden />
                </summary>
                {stats.level > 0 && (
                  <p>
                    {tr("Level", "Уровень")} · {stats.level}
                  </p>
                )}
                {stats.health > 0 && (
                  <p>
                    {tr("Base health", "Базовое здоровье")} · {stats.health.toLocaleString(locale)}
                  </p>
                )}
                {!!stats.cc.length && (
                  <p>
                    <LockKeyhole size={14} aria-hidden /> {tr("Control", "Контроль")} ·{" "}
                    {stats.cc.map((x) => tr(x, controlNames[x] ?? x)).join(", ")}
                  </p>
                )}
                {boss && (
                  <a onClick={followGuideLink} href={"#loot-" + boss.id}>
                    <Package size={15} aria-hidden /> {tr("Boss loot", "Добыча босса")}
                  </a>
                )}
              </details>
            )}
            {enemy.note && <p>{enemy.note}</p>}
            {rows.map((a) => {
              const Icon = icons[a.action];
              const fact = a.spellId && guide?.spells[a.spellId]?.[locale];
              return (
                <div
                  className={styles.cast}
                  key={[a.spellId ?? a.name, a.action, a.role].join("-")}
                  data-action-group={a.action}
                >
                  <div className={styles.castIdentity}>
                    <DungeonSpellIcon
                      data-combat-icon="spell"
                      size={36}
                      src={a.iconUrl}
                      width={36}
                      height={36}
                      alt=""
                      loading="lazy"
                    />
                    <div>
                      <b>{a.name}</b>
                      <small>
                        <Icon size={13} aria-hidden /> {t.action[a.action]}
                        {role === "all" && a.role !== "all" && " · " + t[a.role]}
                      </small>
                    </div>
                  </div>
                  {fact && fact !== a.response && <small>{fact}</small>}
                  {a.response && <p>{a.response}</p>}
                  {spec && (
                    <PlayerSpellAdvice compact spec={spec} mechanic={a} locale={locale} selectedSpells={spells} />
                  )}
                </div>
              );
            })}
            {!rows.length && !enemy.note && (
              <small>
                {!enemy.covered
                  ? t.missing
                  : role === "all"
                    ? t.noActions
                    : tr("No tasks for this role", "Для этой роли действий нет")}
              </small>
            )}
          </article>
        );
      })}
    </div>
  );
}
