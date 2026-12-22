import { pluralRu } from "@gildra/atlas-ui/format";
import type { Lang } from "@/lib/i18n-paths";

/**
 * Search titles and descriptions of the site's pages, both languages in one place. A title names
 * the game and what the player looks for, and fits a search result (65 characters); a description
 * says what the page holds (110–165). tests/atlas/seoPages.test.ts checks lengths and uniqueness.
 * Headings on the pages are the sections' own words.
 */
export type PageWords = { title: string; description: string };
type Pair = Record<Lang, PageWords>;

export const TITLE_LIMIT = 65;

/** The first title that fits a search result; the last one is the shortest. */
export const fitTitle = (...titles: string[]) => titles.find((title) => title.length <= TITLE_LIMIT) ?? titles[titles.length - 1];

export const pageWords = {
  "/wow/raids": {
    en: { title: "WoW Midnight Raid Guides: Bosses, Tactics — WowArcana", description: "World of Warcraft Midnight raids and every boss in them: abilities, positioning, interrupts and what tanks, healers and damage dealers do on Normal and Heroic." },
    ru: { title: "Рейды WoW Midnight: гайды и тактики боссов — WowArcana", description: "Рейды World of Warcraft: Midnight и все их боссы: способности, позиции, прерывания и задачи танков, лекарей и бойцов на обычной и героической сложности." },
  },
  "/wow/raids/venomous-abyss": {
    en: { title: "The Venomous Abyss Raid Guide: 8 Bosses — WoW Midnight", description: "All eight bosses of The Venomous Abyss on Normal and Heroic: encounter flow, positioning, adds, interrupts and defensive cooldowns for your specialization." },
    ru: { title: "Отравленная бездна: гайд по рейду, 8 боссов — WoW Midnight", description: "Все восемь боссов рейда «Отравленная бездна» на обычной и героической сложности: ход боя, позиции, помощники, прерывания и защита для вашей специализации." },
  },
  "/wow/raids/the-voidspire": {
    en: { title: "The Voidspire Raid Guide: 6 Bosses — WoW Midnight", description: "The Voidspire raid in WoW Midnight: Imperator Averzian, Vorasius, Fallen-King Salhadaar and three more bosses with their abilities and the plan of every fight." },
    ru: { title: "Шпиль Бездны: гайд по рейду, 6 боссов — WoW Midnight", description: "Рейд «Шпиль Бездны» в WoW Midnight: император Аверзиан, Ненасытникус, павший король Салхадаар и ещё три босса, их способности и план каждого боя." },
  },
  "/wow/raids/the-dreamrift": {
    en: { title: "The Dreamrift Raid Guide: Chimaerus — WoW Midnight", description: "How to kill Chimaerus in The Dreamrift raid on Normal and Heroic: realm groups, positioning, adds, interrupts and the abilities that matter to your role." },
    ru: { title: "Провал снов: гайд по рейду и боссу Химерию — WoW Midnight", description: "Как убить Химерия в рейде «Провал снов» на обычной и героической сложности: группы миров, позиции, помощники, прерывания и важные способности для вашей роли." },
  },
  "/wow/raids/march-on-queldanas": {
    en: { title: "March on Quel'Danas Raid Guide: Bosses — WoW Midnight", description: "Belo’ren and Midnight Falls, the bosses of March on Quel'Danas, on Normal and Heroic: encounter flow, positioning, adds and responses for your specialization." },
    ru: { title: "Марш на Кель'Данас: гайд по рейду и боссам — WoW Midnight", description: "Боссы рейда «Марш на Кель'Данас» на обычной и героической сложности: ход боя, позиции, помощники, прерывания и ответы на способности для вашей специализации." },
  },
  "/wow/raids/sporefall": {
    en: { title: "Sporefall Raid Guide: Rotmire Tactics — WoW Midnight", description: "Rotmire guide for the Sporefall raid on Normal and Heroic: positioning by role, which adds to kill first, what to interrupt and abilities for your class." },
    ru: { title: "Споропад: гайд по рейду и боссу Гнилотопу — WoW Midnight", description: "Гнилотоп, босс рейда «Споропад», на обычной и героической сложности: позиции ролей, приоритет помощников, прерывания и способности для вашего класса." },
  },
  "/wow/raids/the-unbinding-of-kithix": {
    en: { title: "The Unbinding of Kith’ix Raid: Boss, Location — WoW Midnight", description: "The Unbinding of Kith’ix, the single-boss raid of WoW Midnight 12.1.5 beneath the Venomous Abyss: where it is, who Kith’ix is and how the raid opens." },
    ru: { title: "Освобождение Кит’икса: рейд, босс и вход — WoW Midnight", description: "«Освобождение Кит’икса» — рейд WoW Midnight 12.1.5 с одним боссом под Отравленной бездной: где он находится, кто такой Кит’икс и как открывается рейд." },
  },
  "/wow/raids/composition": {
    en: { title: "WoW Raid Composition Planner: Buffs, Battle Res — WowArcana", description: "Plan a Mythic, Heroic or Normal raid roster for WoW Midnight: missing raid buffs, Bloodlust, battle res, dispels, raid cooldowns and armor types at a glance." },
    ru: { title: "Планировщик состава рейда WoW: баффы, БР — WowArcana", description: "Соберите состав эпохального, героического или обычного рейда WoW Midnight: баффы, Жажда крови, боевое воскрешение, рассеивание, рейдовые кулдауны, типы брони." },
  },
  "/wow/mythic-plus": {
    en: { title: "Mythic+ Dungeon Routes: Midnight Season 2 — WowArcana", description: "Every Mythic+ dungeon of WoW Midnight Season 2 with its route: pulls on the map, bosses, timer and enemy forces, plus the meta, team comps and rating cutoffs." },
    ru: { title: "Маршруты Mythic+: подземелья Midnight, сезон 2 — WowArcana", description: "Все подземелья Mythic+ WoW Midnight, сезон 2, с маршрутами: пулы на карте, боссы, таймер и силы противника, а также мета, составы групп и пороги рейтинга." },
  },
  "/wow/mythic-plus/meta": {
    en: { title: "Mythic+ Meta: Best Specs This Week, Midnight — WowArcana", description: "Which tank, healer and damage specs fill the top 2000 Mythic+ keys of the week in WoW Midnight, how they moved since last week and through the season." },
    ru: { title: "Мета Mythic+: лучшие специализации недели — WowArcana", description: "Какие танки, лекари и бойцы заняли топ-2000 ключей Mythic+ этой недели в WoW Midnight, что изменилось с прошлой недели и как мета менялась весь сезон." },
  },
  "/wow/mythic-plus/comps": {
    en: { title: "Best Mythic+ Team Comps: Midnight Season 2 — WowArcana", description: "The five-spec groups behind the highest timed Mythic+ keys of Midnight Season 2: who to bring next to your spec and which specs work together." },
    ru: { title: "Лучшие составы групп для Mythic+, сезон 2 — WowArcana", description: "Группы из пяти специализаций, которые закрывают самые высокие ключи Mythic+ в Midnight, сезон 2: кого взять к вашей специализации и какие пары сильны вместе." },
  },
  "/wow/mythic-plus/stats": {
    en: { title: "Mythic+ Rating Cutoffs: Midnight Season 2 — WowArcana", description: "Mythic+ rating needed for the top 0.1%, 1% and 10% in every region of WoW Midnight Season 2, rating milestones, and the specs and dungeons of the top keys." },
    ru: { title: "Пороги рейтинга Mythic+: Midnight, сезон 2 — WowArcana", description: "Какой рейтинг Mythic+ нужен для топ-0,1%, 1% и 10% в каждом регионе WoW Midnight, сезон 2, рубежи рейтинга, специализации и подземелья лучших ключей." },
  },
  "/wow/mythic-plus/routes": {
    en: { title: "Mythic+ Route Finder: Top Timed Keys — WowArcana", description: "Find top timed Mythic+ keys of WoW Midnight played by a group like yours: filter by dungeon, key level and specs, then open the run with its route and roster." },
    ru: { title: "Поиск маршрутов Mythic+ по лучшим ключам — WowArcana", description: "Найдите лучшие закрытые ключи Mythic+ WoW Midnight групп, похожих на вашу: подземелье, уровень ключа и специализации, затем откройте забег с маршрутом и составом." },
  },
  "/wow/mythic-plus/leaderboard": {
    en: { title: "Mythic+ Leaderboard: Top Players by Rating — WowArcana", description: "The highest-rated Mythic+ characters of WoW Midnight in Europe, the Americas, Korea and Taiwan, with filters by role, class, specialization and realm." },
    ru: { title: "Рейтинг игроков Mythic+: топ персонажей WoW — WowArcana", description: "Персонажи с самым высоким рейтингом Mythic+ в WoW Midnight: Европа, Америка, Корея и Тайвань, фильтры по роли, классу, специализации и серверу." },
  },
  "/wow/dungeons": {
    en: { title: "WoW Midnight Dungeons: Routes and Bosses — WowArcana", description: "Dungeons of the current WoW Midnight season: the route through each one, its bosses with their abilities, the Mythic+ timer and what every role has to do." },
    ru: { title: "Подземелья WoW Midnight: маршруты и боссы — WowArcana", description: "Подземелья текущего сезона WoW Midnight: маршрут по каждому, боссы и их способности, таймер Mythic+ и задачи танка, лекаря и бойцов." },
  },
  "/wow/lairs": {
    en: { title: "WoW Midnight Lairs and World Bosses, Season 2 — WowArcana", description: "Lairs and world bosses of WoW Midnight Season 2: where to find Nymrissa Wavecaller, Lu'ashal, Cragpine, Thorm'belan and Predaxas, their abilities and loot." },
    ru: { title: "Логова и мировые боссы WoW Midnight, сезон 2 — WowArcana", description: "Логова и мировые боссы WoW Midnight, сезон 2: где найти каждого, какие способности он применяет, чем отличаются сложности и какая добыча вас ждёт." },
  },
  "/wow/classes": {
    en: { title: "WoW Classes and Specs: Roles, Tiers, Builds — WowArcana", description: "All 13 World of Warcraft classes and 40 specializations in Midnight: role, Mythic+ tier, hero talent trees and the builds that top players use." },
    ru: { title: "Классы и специализации WoW: роли, тиры, билды — WowArcana", description: "Все 13 классов и 40 специализаций World of Warcraft в Midnight: роль, тир в Mythic+, деревья героических талантов и билды, с которыми играют лучшие." },
  },
  "/wow/midnight/season-2": {
    en: { title: "WoW Midnight Season 2 Guide: Dungeons, Raids — WowArcana", description: "What to do in WoW Midnight Season 2: the Mythic+ dungeon pool, raids, lairs, world bosses, delves and gear, with a guide to each part of the season." },
    ru: { title: "WoW Midnight, сезон 2: подземелья, рейды — гайд WowArcana", description: "Чем заняться в WoW Midnight, сезон 2: подземелья Mythic+, рейды, логова, мировые боссы, вылазки и экипировка — с гайдом по каждой части сезона." },
  },
  "/wow/whats-new": {
    en: { title: "What's New on WowArcana — World of Warcraft Tools", description: "New pages, tools and game data on WowArcana for World of Warcraft players, newest first: Mythic+ routes, raid guides, talents, auction and library changes." },
    ru: { title: "Что нового на WowArcana — инструменты World of Warcraft", description: "Новые страницы, инструменты и игровые данные WowArcana для игроков World of Warcraft, сначала свежее: маршруты Mythic+, рейды, таланты, аукцион, библиотека." },
  },
  "/library": {
    en: { title: "WoW Database: Items, Spells, NPCs, Quests — WowArcana", description: "World of Warcraft database for Midnight: items, spells, NPCs, quests, mounts, recipes and achievements with in-game tooltips, icons and links between records." },
    ru: { title: "База данных WoW: предметы, заклинания, NPC — WowArcana", description: "База данных World of Warcraft для Midnight: предметы, заклинания, NPC, задания, транспорт, рецепты и достижения с игровыми подсказками, иконками и связями." },
  },
  "/articles": {
    en: { title: "World of Warcraft Articles and Guides — WowArcana", description: "World of Warcraft guides, patch analysis and tips for Mythic+, raids, classes and gold making in Midnight, written for players by the WowArcana team." },
    ru: { title: "Статьи и гайды по World of Warcraft — WowArcana", description: "Гайды, разборы обновлений и советы по World of Warcraft: Mythic+, рейды, классы и заработок золота в Midnight — статьи команды WowArcana для игроков." },
  },
  "/privacy": {
    en: { title: "Privacy Policy — WowArcana", description: "WowArcana privacy policy: what the site stores in your browser, which data it collects, what happens when you sign in with Battle.net and how you control it." },
    ru: { title: "Политика конфиденциальности — WowArcana", description: "Политика конфиденциальности WowArcana: что сайт хранит в вашем браузере, какие данные собирает, что происходит при входе через Battle.net и как этим управлять." },
  },
  "/wow/forever": {
    en: { title: "WoW Forever Guide: Dungeons, Raids, Classes — WowArcana", description: "World of Warcraft: Forever guides: new and returning dungeons, level 60 raids, class changes, talent calculator, professions, tier lists and a full database." },
    ru: { title: "WoW Forever: гайды, подземелья, рейды, классы — WowArcana", description: "Гайды по World of Warcraft: Forever: новые и вернувшиеся подземелья, рейды 60-го уровня, изменения классов, калькулятор талантов, профессии и база данных." },
  },
  "/wow/forever/dungeons": {
    en: { title: "WoW Forever Dungeons: Levels, Maps, Bosses — WowArcana", description: "All 28 dungeons of World of Warcraft: Forever, new and returning, by level: where the entrance is, the map and the tactics for every boss." },
    ru: { title: "Подземелья WoW Forever: уровни, карты, боссы — WowArcana", description: "Все 28 подземелий World of Warcraft: Forever, новые и вернувшиеся, по уровням: где вход, карта подземелья и тактика на каждого босса." },
  },
  "/wow/forever/raids": {
    en: { title: "WoW Forever Raids: Bosses, Maps, Attunement — WowArcana", description: "Level 60 raids of World of Warcraft: Forever — The Barrow Deeps, Hyjal Summit and Onyxia’s Lair: entrance maps, boss tactics, loot and attunement." },
    ru: { title: "Рейды WoW Forever: боссы, карты входов, допуск — WowArcana", description: "Рейды 60-го уровня World of Warcraft: Forever, включая вершину Хиджала и логово Ониксии: карты входов, тактика боссов, добыча и получение допуска." },
  },
  "/wow/forever/library": {
    en: { title: "WoW Forever Database: Items, Spells, Quests — WowArcana", description: "Items, spells, NPCs, quests and recipes of World of Warcraft: Forever: search by name, filter by level and quality, and follow links between records." },
    ru: { title: "База WoW Forever: предметы, заклинания, задания — WowArcana", description: "Предметы, заклинания, персонажи, задания и рецепты World of Warcraft: Forever: поиск по названию, фильтры по уровню и качеству, связи между записями." },
  },
  "/wow/forever/talent-calc": {
    en: { title: "WoW Forever Talent Calculator: All Classes — WowArcana", description: "Talent calculator for World of Warcraft: Forever: pick one of nine classes, spend points in its three talent trees and share the build by link." },
    ru: { title: "Калькулятор талантов WoW Forever: все классы — WowArcana", description: "Калькулятор талантов World of Warcraft: Forever: выберите один из девяти классов, распределите очки по трём веткам и поделитесь билдом по ссылке." },
  },
  "/wow/forever/classes": {
    en: { title: "WoW Forever Classes: Talents and Abilities — WowArcana", description: "The nine classes of World of Warcraft: Forever: what each one does, its roles, talent trees and spellbook, and what changed since Classic." },
    ru: { title: "Классы WoW Forever: таланты и способности — WowArcana", description: "Девять классов World of Warcraft: Forever: чем силён каждый, его роли, ветки талантов и книга заклинаний, а также что изменилось после Classic." },
  },
  "/wow/forever/changes": {
    en: { title: "WoW Forever Class Changes vs Classic — WowArcana", description: "Every class change between WoW Classic and World of Warcraft: Forever: added, changed, moved and removed talents and spells, compared before and after." },
    ru: { title: "Изменения классов WoW Forever и Classic — WowArcana", description: "Все изменения классов между WoW Classic и World of Warcraft: Forever: добавленные, изменённые, перенесённые и удалённые таланты и способности, до и после." },
  },
  "/wow/forever/professions": {
    en: { title: "WoW Forever Professions: Recipes, Trainers — WowArcana", description: "All twelve professions of World of Warcraft: Forever: what each one makes, recipes with reagents and required skill, trainers and everything new since Classic." },
    ru: { title: "Профессии WoW Forever: рецепты и учителя — WowArcana", description: "Все двенадцать профессий World of Warcraft: Forever: что делает каждая, рецепты с реагентами и нужным навыком, учителя и всё новое по сравнению с Classic." },
  },
  "/wow/forever/tier-lists": {
    en: { title: "WoW Forever Tier Lists: Leveling, Healers — WowArcana", description: "Class tier lists for World of Warcraft: Forever: the best classes for solo leveling and for healing dungeons, the reason for each place and your own ranking." },
    ru: { title: "Тир-листы WoW Forever: прокачка и лекари — WowArcana", description: "Тир-листы классов World of Warcraft: Forever: лучшие классы для одиночной прокачки и лечения в подземельях, причина каждого места и ваш собственный список." },
  },
  "/wow/mists": {
    en: { title: "MoP Classic Classes and Specs: Roles, Talents — WowArcana", description: "All 11 Mists of Pandaria Classic classes and their specializations: which can tank, heal or deal damage, with a talent calculator for every class." },
    ru: { title: "Классы MoP Classic: специализации и таланты — WowArcana", description: "Все 11 классов Mists of Pandaria Classic и их специализации: кто может быть танком, лекарем или бойцом, и калькулятор талантов для каждого класса." },
  },
  "/wow/mists/talents": {
    en: { title: "MoP Classic Talent Calculator: All Classes — WowArcana", description: "Talent calculator for Mists of Pandaria Classic: pick a class and specialization, choose one talent in every tier and share the build by link." },
    ru: { title: "Калькулятор талантов MoP Classic: все классы — WowArcana", description: "Калькулятор талантов Mists of Pandaria Classic: выберите класс и специализацию, талант в каждом ряду и поделитесь готовым билдом по ссылке." },
  },
} as const satisfies Record<string, Pair>;

export type WordedPath = keyof typeof pageWords;

/** Titles and descriptions of page families: one page per class, specialization, boss, dungeon… */
export const familyWords = {
  class: (lang: Lang, name: string): PageWords => lang === "ru"
    ? { title: `${name}: специализации, билды и тиры — WoW Midnight`, description: `${name} в World of Warcraft: Midnight: все специализации и их роли, тиры в Mythic+ и рейдах, деревья героических талантов и ссылки на билды лучших игроков.` }
    : { title: `${name} Specs, Builds and Tiers — WoW Midnight — WowArcana`, description: `${name} in World of Warcraft Midnight: every specialization with its role, Mythic+ and raid tiers, hero talent trees and links to the builds of top players.` },

  spec: (lang: Lang, spec: string, cls: string): PageWords => lang === "ru"
    ? { title: fitTitle(`${spec} (${cls}): билды, таланты и тир — WoW Midnight`, `${spec} (${cls}): билды и тир — WoW Midnight`), description: `${spec} (${cls.toLowerCase()}) в WoW Midnight: место в тир-листах, билды талантов лучших игроков, героические таланты, аксессуары и оружие для Mythic+.` }
    : { title: fitTitle(`${spec} ${cls} Guide: Builds, Talents, Tier — WoW Midnight`, `${spec} ${cls}: Builds, Tier — WoW Midnight`), description: `${spec} ${cls} in WoW Midnight: its place in the tier lists, top players' talent builds, hero talent trees, and the trinkets and weapons they use in Mythic+.` },

  specLeaderboard: (lang: Lang, spec: string, cls: string): PageWords => lang === "ru"
    ? { title: fitTitle(`Топ Mythic+: ${cls}, ${spec.toLowerCase()} — рейтинг игроков WoW`, `Топ Mythic+: ${cls}, ${spec.toLowerCase()}`), description: `Лучшие игроки специализации «${spec}» (${cls.toLowerCase()}) по рейтингу Mythic+ в WoW Midnight: героические таланты, сборки и аксессуары, Европа, Америка и Азия.` }
    : { title: fitTitle(`${spec} ${cls} Mythic+ Leaderboard: Top Players — WowArcana`, `${spec} ${cls} Mythic+ Leaderboard — WowArcana`, `${spec} ${cls} Mythic+ Leaderboard`), description: `Top ${spec} ${cls} players by Mythic+ rating in WoW Midnight: hero talents, builds and trinkets of the best in Europe, the Americas, Korea and Taiwan.` },

  dungeon: (lang: Lang, name: string, facts: { minutes: number; bosses: string }): PageWords => lang === "ru"
    ? { title: fitTitle(`${name}: маршрут Mythic+, боссы и таймер — Midnight, сезон 2`, `${name}: маршрут и боссы Mythic+ — Midnight, сезон 2`, `${name}: маршрут Mythic+ — Midnight, сезон 2`), description: `${name} в Mythic+ (Midnight, сезон 2): маршрут на карте, пулы и силы противника, ${facts.bosses}, таймер ${facts.minutes} минут и задачи танка, лекаря и бойцов.` }
    : { title: fitTitle(`${name} Mythic+ Route, Timer and Bosses — Midnight Season 2`, `${name} Mythic+ Route and Bosses — Midnight Season 2`), description: `${name} Mythic+ guide for Midnight Season 2: the route on the map, pulls and enemy forces, ${facts.bosses}, the ${facts.minutes}-minute timer and tasks for each role.` },

  lair: (lang: Lang, name: string, worldBoss: boolean): PageWords => lang === "ru"
    ? { title: fitTitle(`${name}: ${worldBoss ? "мировой босс" : "босс логова"}, тактика и добыча — WoW Midnight`, `${name}: тактика, добыча — WoW Midnight`), description: `${name} — ${worldBoss ? "мировой босс" : "босс логова"} World of Warcraft: Midnight, сезон 2: где найти, все способности и как на них отвечать, сложности и список добычи.` }
    : { title: fitTitle(`${name} ${worldBoss ? "World Boss" : "Lair"} Guide: Location, Loot — WoW Midnight`, `${name} Guide: Location, Loot — WoW Midnight`), description: `${name}, a ${worldBoss ? "world boss" : "lair boss"} of World of Warcraft Midnight Season 2: where to find it, every ability and how to answer it, difficulties and the loot it drops.` },

  map: (lang: Lang, name: string, line: string): PageWords => lang === "ru"
    ? { title: fitTitle(`${name} — карта World of Warcraft — WowArcana`, `${name} — карта World of Warcraft`), description: joinDescription(`${name} на интерактивной карте World of Warcraft.`, line, "Города, подземелья и соседние зоны на одной карте.") }
    : { title: fitTitle(`${name} Map — World of Warcraft — WowArcana`, `${name} Map — World of Warcraft`), description: joinDescription(`${name} on the interactive World of Warcraft map.`, line, "Its cities, dungeons and the neighbouring zones on one map.") },

  /** `edition` names another edition of the game ("Classic Era") whose list has the same dataset. */
  dataset: (lang: Lang, name: string, what: string, edition = ""): PageWords => {
    const game = `World of Warcraft${edition && ` ${edition}`}`;
    const wow = `WoW${edition && ` ${edition}`}`;
    return lang === "ru"
      ? { title: fitTitle(`${name} ${wow}: база данных World of Warcraft — WowArcana`, `${name} ${wow} — база данных — WowArcana`, `${name} ${wow} — WowArcana`), description: joinDescription(`${name} ${game}${what ? `: ${what}` : ""}.`, "Игровые подсказки, иконки, фильтры и связи между записями в базе данных WowArcana.", "Подсказки, иконки, фильтры и связи между записями.") }
      : { title: fitTitle(`${wow} ${name}: World of Warcraft Database — WowArcana`, `${wow} ${name} Database — WowArcana`, `${wow} ${name} — WowArcana`), description: joinDescription(`${game} ${name}${what ? `: ${what}` : ""}.`, "In-game tooltips, icons, filters and links between records in the WowArcana database.", "Tooltips, icons, filters and links between records.") };
  },

  foreverClass: (lang: Lang, name: string, line: string): PageWords => lang === "ru"
    ? { title: `${name} в WoW Forever: таланты и изменения — WowArcana`, description: joinDescription(`${name} в World of Warcraft: Forever. ${line}`, "Ветки талантов, книга заклинаний и отличия от Classic.") }
    : { title: `${name} in WoW Forever: Talents and Changes — WowArcana`, description: joinDescription(`${name} in World of Warcraft: Forever. ${line}`, "Talent trees, spellbook and changes since Classic.") },

  foreverTalents: (lang: Lang, name: string): PageWords => lang === "ru"
    ? { title: `${name}: калькулятор талантов WoW Forever — WowArcana`, description: `${name}: калькулятор талантов World of Warcraft: Forever. Распределите очки по трём веткам, посмотрите описание каждого ранга и поделитесь билдом по ссылке.` }
    : { title: `WoW Forever ${name} Talent Calculator — WowArcana`, description: `${name} talent calculator for World of Warcraft: Forever: spend points in the three talent trees, read what every rank does and share the build by link.` },

  mistsTalents: (lang: Lang, name: string): PageWords => lang === "ru"
    ? { title: `${name}: калькулятор талантов MoP Classic — WowArcana`, description: `${name}: калькулятор талантов Mists of Pandaria Classic. Выберите специализацию и талант в каждом ряду, прочитайте описания и поделитесь билдом по ссылке.` }
    : { title: `${name} Talents: MoP Classic Calculator — WowArcana`, description: `${name} talent calculator for Mists of Pandaria Classic: pick a specialization and a talent in every tier, read what each one does and share the build by link.` },

  foreverProfession: (lang: Lang, name: string, recipes: number, line: string): PageWords => lang === "ru"
    ? { title: `${name} в WoW Forever: ${recipes ? "рецепты и учителя" : "прокачка и учителя"} — WowArcana`, description: joinDescription(`${name} в World of Warcraft: Forever${recipes ? `: ${recipes} ${pluralRu(recipes, "рецепт", "рецепта", "рецептов")} с реагентами и нужным навыком` : ""}, учителя Альянса и Орды.`, line) }
    : { title: `WoW Forever ${name}: ${recipes ? "Recipes and Trainers" : "Leveling and Trainers"} — WowArcana`, description: joinDescription(`${name} in World of Warcraft: Forever${recipes ? `: ${recipes} recipes with reagents and skill` : ""}, Alliance and Horde trainers.`, line) },

  foreverDungeon: (lang: Lang, name: string, levels: { min: number; max: number }): PageWords => lang === "ru"
    ? { title: `${name}: гайд по подземелью WoW Forever — WowArcana`, description: `${name} — подземелье World of Warcraft: Forever для уровней ${levels.min}–${levels.max}: где вход, карта подземелья, тактика на каждого босса и порядок прохождения.` }
    : { title: fitTitle(`${name} Dungeon Guide: Map, Bosses — WoW Forever`, `${name} Dungeon Guide — WoW Forever`), description: `${name}, a World of Warcraft: Forever dungeon for levels ${levels.min}–${levels.max}: where the entrance is, the dungeon map, tactics for every boss and the way through.` },

  foreverRaid: (lang: Lang, name: string, facts: { players: number; bosses: number }): PageWords => {
    const count = facts.bosses;
    return lang === "ru"
      ? { title: `${name}: гайд по рейду WoW Forever — WowArcana`, description: `${name} — рейд World of Warcraft: Forever на ${facts.players} игроков (боссов: ${count}): карта входа, подготовка, тактика и добыча каждого босса.` }
      : { title: `${name} Raid Guide: Bosses and Loot — WoW Forever`, description: `${name}, a ${facts.players}-player raid of World of Warcraft: Forever with ${count} ${count === 1 ? "boss" : "bosses"}: the entrance map, preparation, boss tactics and loot.` };
  },
};

/** The sentences that still fit a search result (160 characters), in order; the first is always kept. */
export function joinDescription(first: string, ...rest: string[]) {
  return rest.reduce((text, sentence) => (sentence && `${text} ${sentence}`.length <= 160 ? `${text} ${sentence}` : text), first);
}
