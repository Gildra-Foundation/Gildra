import type { GuideText } from "@/lib/data/wow/raid/voidspireVideoGuide";

const t = (ru: string, en: string): GuideText => ({ ru, en });

/** Who stands where, as relations rather than measured coordinates. */
export const raidArenaRelations: Record<string, GuideText> = {
  "nekzali-the-soulcoiler": t("Скелеты → Перехват → Колодец", "Skeletons → Intercept → Well"),
  "entombed-sentinels": t("Зелёная группа ↔ Красная группа", "Green group ↔ Red group"),
  "the-lost-explorers": t("Группа 1 · Группа 2 · Группа 3 — каждая в своём круге", "Group 1 · Group 2 · Group 3, each in its own circle"),
  "vashnik-the-malignant": t("Источники → Слизни → Воронка", "Fountains → Slimes → Cavity"),
  sszorak: t("Ветер → Рейд → Киста", "Wind → Raid → Cyst"),
  "the-twin-fangs": t("Танк 1 ↔ Танк 2", "Tank 1 ↔ Tank 2"),
  "the-coiled-altar": t("Безопасный тыл — Босс — Конус танка", "Safe rear — Boss — Tank cone"),
  ulatek: t("Ближний бой ↔ Дальний бой", "Melee ↔ Ranged"),
};

export const raidArenaNotes: Record<string, { text: GuideText; heroicOnly?: boolean }[]> = {
  "imperator-averzian": [{ text: t("Весь рейд внутри круга танка, центр — на выбранном враге.", "Whole raid inside the tank’s circle, centred on the chosen enemy.") }],
  vorasius: [
    { text: t("Игрок с преследующим врагом → стена: убейте врага у стены.", "Player chased by a bug → wall: kill the bug at the wall.") },
    { text: t("Группа не стоит на пути врага к стене.", "The group keeps the bug’s path clear.") },
  ],
  "fallen-king-salhadaar": [
    { text: t("Сферы идут к боссу: убить по дороге.", "Orbs move to the boss: kill them on the way.") },
    { text: t("Босс и танк — у свободного края.", "Boss and tank at a clear edge.") },
    { text: t("Метка — отдельно от группы.", "Marks away from the group.") },
  ],
  "vaelgor-ezzorak": [
    { text: t("Между драконами не менее 15 м, у каждого свой танк.", "Keep the dragons at least 15 yd apart, a tank on each.") },
    { text: t("Группа — сбоку. Хвост — опасно.", "Group on the safe flank. Tail — danger.") },
  ],
  "lightblinded-vanguard": [
    { text: t("Босс с аурой → более 40 м → два других босса.", "Aura boss → 40+ yd → the other two bosses.") },
    { text: t("Группа — вне Ауры мира.", "Group outside Aura of Peace.") },
  ],
  "crown-of-the-cosmos": [{ text: t("У каждого стража есть игрок в ближнем бою; группа бьёт общую цель.", "Keep a player in melee range of every Sentinel; the group stays on the shared target.") }],
  rotmire: [
    { text: t("Босс и танк — на месте сбора врагов.", "Boss and tank stay at the gathering spot.") },
    { text: t("Игрок с гриботварями ведёт их к боссу.", "A player chased by Shroomlings leads them to the boss.") },
    { text: t("Спорошляпник не двигается: босса ведут к нему.", "The Sporecap does not move: bring the boss to it."), heroicOnly: true },
    { text: t("Метка лиан → свободный край, дальше 7 м от других игроков. Опасная область останется там.", "Vine mark → clear edge, over 7 yd from other players. The dangerous area stays there.") },
  ],
};
