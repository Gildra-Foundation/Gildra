/**
 * Player-facing changelog (roadmap item 99). Only what shipped to wowarcana.com, in
 * plain words; the technical journal of the same releases is docs/releases.md.
 * Newest first. Each change: kind + text in both languages.
 */
export type ChangeKind = "new" | "better" | "fixed";
export type Release = { date: string; changes: Array<{ kind: ChangeKind; en: string; ru: string; href?: string }> };

export const changelog: Release[] = [
  {
    date: "2026-12-17",
    changes: [
      { kind: "new", href: "/wow/forever/raids", en: "Plan your first Forever raid with entrance maps, role assignments and boss loot.", ru: "В рейдах Forever появились карты входов, задачи по ролям и добыча с боссов." },
      { kind: "better", href: "/wow/forever/dungeons", en: "Pick a pull on a Forever dungeon map to see enemy abilities and open 3D models.", ru: "Выберите пул на карте подземелья Forever, чтобы посмотреть умения и 3D-модели противников." },
      { kind: "better", href: "/wow/mythic-plus", en: "Explore the routes and inspect enemies in 3D in all eight Mythic+ guides.", ru: "Во всех восьми гайдах Mythic+ можно изучить маршрут и рассмотреть противников в 3D." },
    ],
  },
  {
    date: "2026-11-04",
    changes: [
      { kind: "new", en: "The Venomous Abyss guide: all eight bosses on one page, with Normal and Heroic tactics.", ru: "Гайд по «Отравленной бездне»: все восемь боссов на одной странице, тактики для обычной и героической сложности." },
    ],
  },
  {
    date: "2026-10-29",
    changes: [
      { kind: "better", en: "The Voidspire is simpler: all six bosses and the overview show stages and pulls in one compact view, Normal and Heroic side by side, role tips folded away.", ru: "«Шпиль Бездны» стал проще: все шесть боссов и обзор показывают стадии и пулы в одном компактном виде, обычная и героическая сложность рядом, советы ролям свёрнуты." },
    ],
  },
  {
    date: "2026-10-27",
    changes: [
      { kind: "new", en: "Transmog Studio: try any appearance on a 3D character and save a picture for social media.", ru: "Трансмогрификация: примеряйте любые облики на 3D-персонаже и сохраняйте картинку для соцсетей." },
      { kind: "new", en: "Mythic+ meta: the most played specializations of the week for every role.", ru: "Мета Mythic+: самые популярные специализации недели для каждой роли." },
    ],
  },
  {
    date: "2026-10-26",
    changes: [
      { kind: "new", en: "Library: items, spells, mounts and other game data with in-game tooltips and 3D models.", ru: "Библиотека: предметы, заклинания, транспорт и другие данные игры с подсказками и 3D-моделями." },
      { kind: "new", en: "Characters: sign in with Battle.net and pick your heroes by class.", ru: "Персонажи: вход через Battle.net и выбор героев по классу." },
      { kind: "new", en: "The Voidspire: a pull map and role briefings for every boss.", ru: "«Шпиль Бездны»: карта пулов и задачи ролей для каждого босса." },
      { kind: "better", en: "Pictures for thousands of library records that had none.", ru: "Картинки у тысяч записей библиотеки, где их не было." },
    ],
  },
  {
    date: "2026-10-25",
    changes: [
      { kind: "new", en: "Dungeon routes show what your role does on each pull.", ru: "Маршруты подземелий показывают, что делает ваша роль на каждом пуле." },
    ],
  },
  {
    date: "2026-10-24",
    changes: [
      { kind: "new", en: "Auction House under Tools: realm auctions with item icons and tooltips.", ru: "Аукцион в «Инструментах»: лоты серверов с иконками и подсказками предметов." },
      { kind: "new", en: "Tier lists compare mythicstats.com and u.gg side by side.", ru: "Тир-листы сравнивают mythicstats.com и u.gg рядом." },
      { kind: "new", en: "Story Library: the life of Anduin Wrynn as a book.", ru: "Библиотека историй: жизнь Андуина Ринна в виде книги." },
    ],
  },
  {
    date: "2026-10-13",
    changes: [
      { kind: "new", en: "\"Less motion\" switch in the footer of every page.", ru: "Переключатель «Меньше движения» в подвале каждой страницы." },
      { kind: "new", en: "\"Share\" on raids, bosses, lairs and database entries.", ru: "«Поделиться» на страницах рейдов, боссов, логов и записей библиотеки." },
      { kind: "fixed", en: "Unknown addresses now show a real \"not found\" page with similar pages and search.", ru: "Несуществующие адреса показывают честную страницу «не найдено» с похожими страницами и поиском." },
    ],
  },
  {
    date: "2026-10-12",
    changes: [
      { kind: "new", en: "Site search: press ⌘K / Ctrl+K or \"/\" anywhere; recently opened pages are one key away.", ru: "Поиск по сайту: ⌘K / Ctrl+K или «/» на любой странице; недавно открытые — под рукой." },
      { kind: "new", en: "Mythic+ route steps are now written in English on English pages.", ru: "Шаги маршрутов Mythic+ на английских страницах теперь написаны по-английски." },
      { kind: "new", en: "Link previews with section art when you share any page.", ru: "Превью ссылок с картиной раздела, когда вы делитесь любой страницей." },
      { kind: "new", en: "Class catalogue with every specialization of Midnight.", ru: "Каталог классов со всеми специализациями Midnight." },
    ],
  },
];
