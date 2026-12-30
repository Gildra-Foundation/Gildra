export const raidCopy = {
  en: {
    entrance: "Getting there", next: "Other raids", tiers: "Class tier lists", players: "Players",
    prepare: "Before the raid",
    lootCoverage: (covered: number, total: number, missing: string[]) =>
      `Loot is listed for ${covered} of ${total} bosses. No loot data yet for ${new Intl.ListFormat("en").format(missing)}.`,
    gate: "Entrance",
    flight: "Flight point",
  },
  ru: {
    entrance: "Как добраться", next: "Другие рейды", tiers: "Тир-листы классов", players: "Игроки",
    prepare: "Перед рейдом",
    lootCoverage: (covered: number, total: number, missing: string[]) =>
      `В таблице есть добыча для ${covered} из ${total} боссов. Пока без данных — ${new Intl.ListFormat("ru").format(missing)}.`,
    gate: "Вход",
    flight: "Точка перелёта",
  },
};
