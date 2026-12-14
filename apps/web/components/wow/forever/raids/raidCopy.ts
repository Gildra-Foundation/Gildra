export const raidCopy = {
  en: {
    similar: "Similar appearance · Classic", typeOnly: "Illustrative model only · Classic", spirit: "Aquatic form and Kathris · References · Classic",
    title: " raid guide", entrance: "Getting there", next: "Other raids", players: "Players", loot: "Loot",
    description: (name: string, players: number) => `${name} in WoW Forever. Entrance map, preparation for ${players} players, encounter strategies and boss loot.`,
    prepare: "Before the raid", bosses: "Bosses", choose: "Choose boss", client: "Client data · Unconfirmed in combat",
    unknown: "No verified strategy or loot data yet.", bossLoot: "Boss loot", gate: "Entrance", approximate: "Approximate entrance",
    theramore: "Theramore", flight: "Flight point", zoom: "Enlarge map", close: "Close",
  },
  ru: {
    similar: "Похожий облик · Classic", typeOnly: "Условная модель · Classic", spirit: "Условные облики Гаралиса и Катрис · Classic",
    title: " — гайд по рейду", entrance: "Как добраться", next: "Другие рейды", players: "Игроки", loot: "Добыча",
    description: (name: string, players: number) => `${name} в WoW Forever. Карта входа, подготовка рейда на ${players} игроков, тактики и добыча боссов.`,
    prepare: "Перед рейдом", bosses: "Боссы", choose: "Выбрать босса", client: "По данным клиента · Тактика в бою не подтверждена",
    unknown: "Подтверждённых данных о тактике и добыче пока нет.", bossLoot: "Добыча босса", gate: "Вход", approximate: "Примерное место входа",
    theramore: "Терамор", flight: "Точка перелёта", zoom: "Увеличить карту", close: "Закрыть",
  },
};
