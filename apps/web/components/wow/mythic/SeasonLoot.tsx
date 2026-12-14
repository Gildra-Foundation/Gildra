import { AtlasTooltip } from "@gildra/atlas-ui/AtlasTooltip";
import { useEffect, useState } from "react";
import { Star, Check } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { ResilientImage } from "@/components/media/ResilientImage";
import { equipmentCompatibility } from "@/lib/wow/gearCompatibility";
import { matchesFarmSpec, vaultRank } from "@/lib/wow/gearFarm/drops";
import { useFavorites, useCollected } from "../shared/dungeons/useDungeonSave";
import { playerSpecs, playerClasses } from "./playerTools";
import { translate, type Language } from "./guideCopy";
import type { FieldGuide } from "./dungeonCombatIntel.types";
import s from "./guide.module.css";
const slots: Record<number, string> = {
  1: "HEAD",
  2: "NECK",
  3: "SHOULDER",
  5: "CHEST",
  6: "WAIST",
  7: "LEGS",
  8: "FEET",
  9: "WRIST",
  10: "HANDS",
  11: "FINGER_1",
  12: "TRINKET_1",
  13: "MAIN_HAND",
  14: "OFF_HAND",
  15: "MAIN_HAND",
  16: "BACK",
  17: "MAIN_HAND",
  20: "CHEST",
  23: "OFF_HAND",
  26: "MAIN_HAND",
};
const labels: Record<string, [string, string]> = {
  HEAD: ["Head", "Голова"],
  NECK: ["Neck", "Шея"],
  SHOULDER: ["Shoulders", "Плечи"],
  CHEST: ["Chest", "Грудь"],
  WAIST: ["Waist", "Пояс"],
  LEGS: ["Legs", "Ноги"],
  FEET: ["Feet", "Ступни"],
  WRIST: ["Wrist", "Запястья"],
  HANDS: ["Hands", "Кисти"],
  FINGER_1: ["Ring", "Кольцо"],
  TRINKET_1: ["Trinket", "Аксессуар"],
  MAIN_HAND: ["Weapon", "Оружие"],
  OFF_HAND: ["Off hand", "Левая рука"],
  BACK: ["Back", "Спина"],
};
const stats: Record<number, [string, string]> = {
  3: ["Agility", "Ловкость"],
  4: ["Strength", "Сила"],
  5: ["Intellect", "Интеллект"],
  7: ["Stamina", "Выносливость"],
  32: ["Critical Strike", "Критический удар"],
  36: ["Haste", "Скорость"],
  40: ["Versatility", "Универсальность"],
  49: ["Mastery", "Искусность"],
  71: ["Strength / Agility / Intellect", "Сила / Ловкость / Интеллект"],
  72: ["Strength / Agility", "Сила / Ловкость"],
  73: ["Agility / Intellect", "Ловкость / Интеллект"],
  74: ["Strength / Intellect", "Сила / Интеллект"],
};
const tracks: Record<number, number[]> = {
  616: [292, 295, 298, 302, 305, 308],
  617: [305, 308, 311, 315, 318, 321],
  618: [318, 321, 324, 328, 331, 334],
};
function toggle(ids: number[], id: number) {
  return ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id];
}
export function SeasonLoot({
  guide,
  locale,
  id,
  level,
  profile,
}: {
  guide: FieldGuide;
  locale: Language;
  id: string;
  level: number;
  profile: { classId: number | null; specId: number | null };
}) {
  const t = translate(locale),
    [stars, star] = useFavorites("midnight-season-2"),
    [items, collect] = useCollected(id);
  const [query, search] = useState(""),
    [mode, filter] = useState(""),
    [boss, source] = useState(0),
    [slot, equip] = useState(""),
    [cls, pick] = useState(0),
    [spec, select] = useState(0);
  useEffect(() => {
    function sync() {
      if (location.hash === "#loot") source(0);
      if (!location.hash.startsWith("#loot-")) return;
      const value = Number(location.hash.slice(6));
      if (!guide.bosses.some((b) => b.id === value)) return;
      source(value);
      search("");
      filter("");
      equip("");
      pick(0);
      select(0);
      requestAnimationFrame(() => document.getElementById("loot")?.scrollIntoView());
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [guide]);
  const specs = playerSpecs.filter((x) => !cls || x.classId === cls);
  const rows = guide.loot.filter(
    (r) =>
      (!boss || r.boss === boss) &&
      (!slot || slots[r.slot] === slot) &&
      (!mode || (mode === "star" ? stars.includes(r.id) : items.includes(r.id) === (mode === "owned"))) &&
      (r.name.en + " " + r.name.ru).toLowerCase().includes(query.trim().toLowerCase()) &&
      (!cls ||
        specs.some(
          (x) =>
            (!spec || x.id === spec) &&
            matchesFarmSpec(x.id, r) &&
            !equipmentCompatibility({
              classId: cls,
              specId: x.id,
              itemClassId: r.kind,
              itemSubclassId: r.sub,
              inventoryType: r.slot,
              slotType: slots[r.slot],
            }),
        )),
  );
  const rank = vaultRank(level),
    drop = level < 6 ? tracks[616][Math.max(1, level - 2)] : tracks[617][Math.min(2, Math.floor(level / 2) - 3)];
  const favorites = t("Favorites", "Избранное"),
    owned = t("Collected", "Собрано"),
    gear = t("Find upgrades", "Подобрать улучшения");
  const prefix = t("", "/ru");
  return (
    <section id="loot" className={s.section}>
      <h2>
        {t("Dungeon loot", "Добыча")} · +{level}
      </h2>
      <p>
        {t("End of run", "В конце забега")} · {drop}　{t("Great Vault", "Великое хранилище")} ·{" "}
        {rank && tracks[rank.group][rank.rank - 1]}　{owned} · {guide.loot.filter((x) => items.includes(x.id)).length}/
        {guide.loot.length}
      </p>
      <div className={s.bar}>
        <input
          type="search"
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder={t("Search items", "Поиск предметов")}
          aria-label={t("Search items", "Поиск предметов")}
        />
        <select
          aria-label={t("Boss", "Босс")}
          value={boss}
          onChange={(e) => {
            const value = +e.target.value;
            source(value);
            history.replaceState(history.state, "", value ? "#loot-" + value : "#loot");
          }}
        >
          <option value={0}>{t("All bosses", "Все боссы")}</option>
          {guide.bosses.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name[locale]}
            </option>
          ))}
        </select>
        <select aria-label={gear} value={slot} onChange={(e) => equip(e.target.value)}>
          <option value="">{t("All slots", "Все слоты")}</option>
          {Object.entries(labels).map(([v, l]) => (
            <option key={v} value={v}>
              {t(...l)}
            </option>
          ))}
        </select>
        <select
          aria-label={t("Class", "Класс")}
          value={cls}
          onChange={(e) => {
            pick(+e.target.value);
            select(0);
          }}
        >
          <option value={0}>{t("All classes", "Все классы")}</option>
          {playerClasses.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name[locale]}
            </option>
          ))}
        </select>
        {cls > 0 && (
          <select
            aria-label={t("Specialization", "Специализация")}
            value={spec}
            onChange={(e) => select(+e.target.value)}
          >
            <option value={0}>{t("All specs", "Все специализации")}</option>
            {specs.map((x) => (
              <option value={x.id} key={x.id}>
                {x.name[locale]}
              </option>
            ))}
          </select>
        )}
        {profile.classId && (
          <AtlasButton
            size="sm"
            onClick={() => {
              pick(profile.classId ?? 0);
              select(profile.specId ?? 0);
            }}
          >
            {t("My profile", "Мой профиль")}
          </AtlasButton>
        )}
        <select aria-label={owned} value={mode} onChange={(e) => filter(e.target.value)}>
          <option value="">{t("All items", "Все предметы")}</option>
          <option value="star">{favorites}</option>
          <option value="owned">{owned}</option>
          <option value="missing">{t("Missing", "Не собрано")}</option>
        </select>
      </div>
      {!rows.length && <p role="status">{t("No matching items", "Подходящих предметов нет")}</p>}
      <div className={s.grid}>
        {rows.map((r) => {
          const b = guide.bosses.find((x) => x.id === r.boss),
            name = r.name[locale];
          return (
            <div key={r.id} className={s.row} data-loot-item={r.id}>
              <ResilientImage
                src={"/assets/wow/mythic/rewards/" + r.id + ".jpg"}
                width={40}
                height={40}
                alt=""
                loading="lazy"
              />
              <div>
                <AtlasTooltip
                  content={
                    <div>
                      <strong>{name}</strong>
                      <br />
                      {t(...labels[slots[r.slot]])} · {t("Item level", "Уровень предмета")} {drop}
                      {r.stats
                        .filter((x) => stats[x.id] && x.alloc > 0)
                        .map((x) => (
                          <div key={x.id}>{t(...stats[x.id])}</div>
                        ))}
                      {b && <small>{b.name[locale]}</small>}
                    </div>
                  }
                >
                  <a href={"https://www.wowhead.com" + prefix + "/item=" + r.id} target="_blank" rel="noreferrer">
                    {name}
                  </a>
                </AtlasTooltip>
                <small>
                  {t(...labels[slots[r.slot]])} · <a href={"#boss-" + r.boss}>{b?.name[locale]}</a>
                </small>
                <a href={prefix + "/wow/characters?lootSlot=" + slots[r.slot]}>{gear}</a>
              </div>
              <AtlasButton
                size="sm"
                aria-pressed={stars.includes(r.id)}
                aria-label={favorites + " · " + name}
                onClick={() => star(toggle(stars, r.id))}
              >
                <Star size={15} fill={stars.includes(r.id) ? "currentColor" : "none"} />
              </AtlasButton>
              <AtlasButton
                size="sm"
                aria-pressed={items.includes(r.id)}
                aria-label={owned + " · " + name}
                onClick={() => collect(toggle(items, r.id))}
              >
                <Check size={15} />
              </AtlasButton>
            </div>
          );
        })}
      </div>
      <small>
        {t(
          "Bosses identify journal entries. Mythic+ loot comes from the final chest. Drop rates and best-in-slot rankings are unconfirmed.",
          "Боссы указаны по журналу. В Mythic+ добычу выдают из финального сундука. Шансы выпадения и лучшие предметы для специализаций не подтверждены.",
        )}
      </small>
    </section>
  );
}
