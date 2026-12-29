/** Player copy shared by the hub and Open Graph. */
export const wowHomeCopy = {
  "ru": {
    "weeklyMeta": "Мета недели",
    "allMeta": "Вся мета",
    metaShare: (count: string) => `Доля забегов с этой специализацией · топ-${count} Mythic+`,
    metaDetails: (level: string) => `MythicStats считает, в скольких лучших забегах недели участвовала специализация. В группе бывает несколько бойцов, поэтому их доли могут в сумме превышать 100%. Средний уровень ключа +${level}.`,
    "roles": {
      "tank": "Танк",
      "healer": "Лекарь",
      "dps": "Боец"
    },
    "metaTitle": "Гайды WoW Midnight: Mythic+, рейды, тир-листы — WowArcana",
    "description": "Midnight, сезон 2: маршруты и таймеры Mythic+, тактики рейдов, тир-листы и таланты. Поиск персонажей, карта мира и цены аукциона World of Warcraft.",
    "raidAlt": "Вход в рейд Отравленная бездна",
    "mapAlt": "Карта Азерота: Калимдор, Восточные королевства и Нордскол",
    "title": "Гайды и инструменты World of Warcraft",
    "lede": "Маршруты и таймеры Mythic+, тактики рейдов, тир-листы и таланты второго сезона Midnight.",
    "productLabel": "Возможности WowArcana",
    "moreDungeons": "Подземелья сезона",
    "mapIntro": "Континенты, зоны и города сквозь эпохи Азерота.",
    "auctionIntro": "Найдите предмет и сравните лоты вашего сервера с ценами региона.",
    "worldsLabel": "Миры Warcraft",
    "midnightContent": "Ключи и рейды сезона",
    "foreverContent": "Подземелья и рейды",
    "mistsContent": "Классы и таланты",
    "auctionAlt": "Аукционный дом Оргриммара",
    "professionsAlt": "Кузница и алхимический верстак",
    "dungeonAlt": "Подземелье Mythic+",
    "classesLabel": "Классы World of Warcraft",
    "continentsLabel": "Континенты"
  },
  "en": {
    "weeklyMeta": "This week’s meta",
    metaShare: (count: string) => `Share of runs with each spec · top ${count} Mythic+ runs`,
    metaDetails: (level: string) => `MythicStats counts how often a spec appeared in the week’s top runs. Several damage dealers can share a group, so their percentages can add up to more than 100%. Average key level +${level}.`,
    "allMeta": "Full meta",
    "roles": {
      "tank": "Tank",
      "healer": "Healer",
      "dps": "Damage"
    },
    "metaTitle": "WoW Midnight guides: Mythic+, raids, tier lists — WowArcana",
    "description": "Midnight Season 2: Mythic+ routes and timers, raid tactics, tier lists and talents. Find your WoW character, explore the world map and auction prices.",
    "raidAlt": "Entrance to The Venomous Abyss raid",
    "mapAlt": "Azeroth map: Kalimdor, Eastern Kingdoms and Northrend",
    "title": "World of Warcraft guides and tools",
    "lede": "Mythic+ routes and timers, raid tactics, tier lists and talents for Midnight Season 2.",
    "productLabel": "Explore WowArcana",
    "moreDungeons": "Season dungeons",
    "mapIntro": "Continents, zones and cities through Azeroth’s eras.",
    "auctionIntro": "Find an item and compare your realm’s listings with region prices.",
    "worldsLabel": "Warcraft worlds",
    "midnightContent": "Seasonal keys and raids",
    "foreverContent": "Dungeons and raids",
    "mistsContent": "Classes and talents",
    "auctionAlt": "Orgrimmar Auction House",
    "professionsAlt": "Forge and alchemy workbench",
    "dungeonAlt": "Mythic+ dungeon",
    "classesLabel": "World of Warcraft classes",
    "continentsLabel": "Continents"
  }
} as const;
