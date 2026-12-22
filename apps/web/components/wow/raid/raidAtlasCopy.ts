import { pluralRu } from "@gildra/atlas-ui/format";

/** Interface copy of the raid hub. Raid and boss names come from the data. */
export const raidAtlasCopy = {
  ru: {
    eyebrow: "Midnight",
    title: "Рейдовый журнал",
    breadcrumbsLabel: "Навигация",
    lede: "Тактики, карты и способности боссов каждого рейда Midnight.",
    currentTitle: "Рейды 2 сезона",
    archiveTitle: "Рейды 1 сезона",
    bossCount: (count: number) => `${count} ${pluralRu(count, "босс", "босса", "боссов")}`,
    bossesLabel: "Боссы",
    links: "Ещё для рейда",
    composition: "Планировщик состава",
    tierList: "Тир-лист рейдов",
    lairs: "Логова и мировые боссы",
  },
  en: {
    eyebrow: "Midnight",
    title: "Raid journal",
    breadcrumbsLabel: "Breadcrumbs",
    lede: "Tactics, maps and boss abilities for every Midnight raid.",
    currentTitle: "Season 2 raids",
    archiveTitle: "Season 1 raids",
    bossCount: (count: number) => `${count} ${count === 1 ? "boss" : "bosses"}`,
    bossesLabel: "Bosses",
    links: "More for your raid",
    composition: "Composition planner",
    tierList: "Raid tier list",
    lairs: "Lairs and world bosses",
  },
} as const;
