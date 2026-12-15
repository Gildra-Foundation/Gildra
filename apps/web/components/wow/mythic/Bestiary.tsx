import { useState } from "react";
import { Search } from "lucide-react";
import type { ReviewedEnemy } from "@/lib/data/wow/mythicCombat.types";
import { actions, translate, type Language } from "./guideCopy";
import { pullWorkspaceCopy } from "./pullWorkspaceCopy";
import s from "./guide.module.css";

export function Bestiary({
  enemies,
  locale,
  positions,
}: {
  enemies: ReviewedEnemy[];
  locale: Language;
  positions: Map<number, number[]>;
}) {
  const t = translate(locale),
    copy = pullWorkspaceCopy[locale];
  const [query, search] = useState(""),
    [action, filter] = useState("");
  const term = query.trim().toLowerCase();
  const list = enemies.filter(
    (e) =>
      [e.name, ...e.abilities.map((a) => a.name)].some((x) => (x.en + " " + x.ru).toLowerCase().includes(term)) &&
      (!action || e.abilities.some((a) => a.action === action)),
  );
  return (
    <details id="enemy-search" className={s.finder}>
      <summary>
        <Search size={16} aria-hidden /> {t("Enemy or spell", "Противник или способность")}
      </summary>
      <div className={s.bar}>
        <input
          type="search"
          value={query}
          aria-label={t("Search enemies", "Поиск противников")}
          placeholder={t("Name", "Название")}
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
      <div className={s.matches}>
        {list.map((e) => (
          <a
            key={e.npcId}
            href={"#npc-" + e.npcId}
            onClick={(event) => {
              if (event.ctrlKey || event.metaKey || event.shiftKey) return;
              event.currentTarget.closest("details")?.removeAttribute("open");
              if (location.hash === event.currentTarget.hash)
                document.getElementById(location.hash.slice(1))?.scrollIntoView();
            }}
          >
            <span>{e.name[locale]}</span>
            <small>
              {positions
                .get(e.npcId)
                ?.map((i) => "#" + (i + 1))
                .join(", ") ?? t("Off route", "Вне маршрута")}
            </small>
          </a>
        ))}
      </div>
    </details>
  );
}
