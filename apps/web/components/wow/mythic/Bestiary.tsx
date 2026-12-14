import { useState, useEffect } from "react";
import type { ReviewedEnemy } from "@/lib/data/wow/mythicCombat.types";
import type { MdtNode } from "@/lib/data/wow/mythicReview.types";
import { DungeonModel } from "../shared/dungeons/DungeonModel";
import { ResilientImage } from "@/components/media/ResilientImage";
import { DungeonSpellIcon } from "./DungeonSpellIcon";
import { actions, controlNames, translate, type Language } from "./guideCopy";
import type { FieldGuide } from "./dungeonCombatIntel.types";
import { pullWorkspaceCopy } from "./pullWorkspaceCopy";
import s from "./guide.module.css";

type Props = {
  guide: FieldGuide;
  enemies: ReviewedEnemy[];
  pulls: MdtNode[][];
  locale: Language;
  label: string;
  role: string;
  go: (n: number) => void;
};
export function Bestiary({ guide, enemies, pulls, locale, label, role, go }: Props) {
  const t = translate(locale),
    copy = pullWorkspaceCopy[locale];
  const [query, search] = useState(""),
    [action, filter] = useState(""),
    [personal, limit] = useState(false);
  useEffect(() => {
    function reveal() {
      if (!/^#npc-\d+$/.test(location.hash)) return;
      search("");
      filter("");
      requestAnimationFrame(() => {
        const card = document.getElementById(location.hash.slice(1));
        card?.querySelector("details")?.setAttribute("open", "");
        card?.scrollIntoView();
      });
    }
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  const bosses = guide.bosses.flatMap((b) => b.npc);
  const list = enemies.filter(
    (e) =>
      !bosses.includes(e.npcId) &&
      [e.name, ...e.abilities.map((a) => a.name)].some((x) =>
        (x.en + " " + x.ru).toLowerCase().includes(query.trim().toLowerCase()),
      ) &&
      (!action || e.abilities.some((a) => a.action === action)),
  );
  function unit(e: ReviewedEnemy) {
    const indices = pulls.flatMap((group, i) => (group.some((n) => n.npcId === e.npcId) ? [i] : []));
    const stats = guide.units[e.npcId],
      name = e.name[locale];
    const spells = e.abilities.filter((a) => !personal || role === "all" || a.role === "all" || a.role === role);
    return (
      <article className={s.entry} key={e.npcId} id={"npc-" + e.npcId}>
        <div className={s.row}>
          <ResilientImage
            src={e.portraitUrl ?? undefined}
            width={56}
            height={56}
            alt=""
            loading="lazy"
            fallback={<b>{name[0]}</b>}
          />
          <div>
            <strong>
              <a href={e.url} target="_blank" rel="noreferrer">
                {name}
              </a>
            </strong>
            {stats && (
              <small>
                {stats.level > 0 && t("Level ", "Уровень ") + stats.level}{" "}
                {stats.health > 0 && " · " + t("Base HP ", "Базовое здоровье ") + stats.health.toLocaleString(locale)}
              </small>
            )}
          </div>
          {e.displayId && e.portraitUrl && (
            <DungeonModel name={name} label={name} portrait={e.portraitUrl} retailDisplay={e.displayId} lang={locale} />
          )}
        </div>
        {indices.length > 0 && (
          <div className={s.bar}>
            {label}{" "}
            {indices.map((i) => (
              <a
                href={"#pull-" + (i + 1)}
                key={i}
                onClick={(ev) => {
                  ev.preventDefault();
                  go(i);
                }}
              >
                {i + 1}
              </a>
            ))}
          </div>
        )}
        {e.note && <p>{e.note[locale]}</p>}
        <details open={bosses.includes(e.npcId) || undefined}>
          <summary>
            {copy.actions} · {spells.length}
          </summary>
          <div>
            {!!stats?.cc.length && (
              <p>
                {t("Applicable control", "Доступный контроль")} ·{" "}
                {stats.cc.map((x) => t(x, controlNames[x] ?? x)).join(", ")}
              </p>
            )}
            {!spells.length && (
              <p>{e.abilities.length ? t("No actions for this role", "Для этой роли действий нет") : copy.missing}</p>
            )}
            {spells.map((a) => (
              <div key={a.spellId + "-" + a.action} className={s.row}>
                <DungeonSpellIcon
                  data-combat-icon="spell"
                  size={38}
                  src={a.iconUrl ?? undefined}
                  width={38}
                  height={38}
                  alt=""
                  loading="lazy"
                  fallback={<span>✦</span>}
                />
                <div>
                  <a href={a.url} target="_blank" rel="noreferrer">
                    {a.name[locale]}
                  </a>
                  <small>
                    {copy[a.role]} · {copy.action[actions[a.action]]}{" "}
                    {guide.spells[a.spellId]?.[locale] && " · " + guide.spells[a.spellId][locale]}
                  </small>
                  {a.response[locale]}
                </div>
              </div>
            ))}
          </div>
        </details>
      </article>
    );
  }
  return (
    <>
      <section className={s.section} id="bosses">
        <div className={s.bar}>
          <h2>{t("Boss encounters", "Боссы")}</h2>
          {role !== "all" && (
            <label>
              <input type="checkbox" checked={personal} onChange={(e) => limit(e.target.checked)} /> {copy.yourActions}
            </label>
          )}
        </div>
        <div className={s.grid}>
          {guide.bosses.map((b, i) => (
            <div id={"boss-" + b.id} key={b.id}>
              <h3>
                {i + 1} · {b.name[locale]}
              </h3>
              {enemies.filter((e) => b.npc.includes(e.npcId)).map(unit)}
              <a href={"#loot-" + b.id}>{t("View loot", "Посмотреть добычу")}</a>
            </div>
          ))}
        </div>
      </section>
      <section className={s.section} id="enemies">
        <div className={s.bar}>
          <h2>{t("Enemies", "Противники")}</h2>
          <input
            type="search"
            value={query}
            aria-label={t("Search enemies", "Поиск противников")}
            placeholder={t("Enemy or spell", "Противник или способность")}
            onChange={(e) => search(e.target.value)}
          />
          <select aria-label={copy.actions} value={action} onChange={(e) => filter(e.target.value)}>
            <option value="">{copy.actions}</option>
            {Object.entries(actions).map(([v, k]) => (
              <option key={v} value={v}>
                {copy.action[k]}
              </option>
            ))}
          </select>
        </div>
        {!list.length && <p role="status">{t("No matches", "Ничего не найдено")}</p>}
        <div className={s.grid}>{list.map(unit)}</div>
        <small>
          {t(
            "MDT base health excludes key scaling. Missing control flags do not confirm immunity.",
            "Базовое здоровье MDT указано без усиления ключом. Отсутствие отметки контроля не подтверждает иммунитет.",
          )}
        </small>
      </section>
    </>
  );
}
