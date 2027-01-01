import type { KnowledgeKind, ProfessionKind, RecipeSource } from "@/lib/wow/professions/types";

const ruForm = (n: number, one: string, few: string, many: string) => {
  const a = Math.abs(n) % 100, b = a % 10;
  return a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many;
};
const ruPoints = (n: number) => ruForm(n, "очко", "очка", "очков");

type Copy = {
  hubTitle: string; hubLede: string; hubDescription: string;
  kinds: Record<ProfessionKind, string>;
  lede: Record<ProfessionKind, string>; description: (name: string) => string;
  statWeekly: string; statOneTime: string;
  region: string; regions: { eu: string; us: string };
  leveling: string; from: string; recipesFrom: string; sources: Record<RecipeSource, string>;
  addSources: (names: string) => string; extendTo: (skill: number) => string;
  skill: string; recipe: string; reagents: string; cost: string;
  stepsLabel: string; shopping: string; item: string; need: string; have: string; stockRejected: (large: boolean, saved: string) => string; band: (yellow: number, green: number, grey: number) => string;
  training: string; noPrice: string; short: string; reachedOnly: (skill: number) => string;
  noPrices: string; noRoute: string; complete: string; skillRange: string;
  profit: string; profitLabel: string; sale: string; median: string; margin: string; perCraft: string; showAll: (n: number) => string; showLess: string; noProfit: string;
  gathered: string; gatheredLabel: string; min: string; listed: string;
  trainer: string; knowledge: string; weekly: string; oneTime: string; points: string; source: string;
  kindsKnowledge: Record<KnowledgeKind, string>; treasures: string; treasuresLabel: string; zone: string;
  copy: string; copied: string; copyFailed: string; copyAll: string; macro: string; done: string; missing: string;
  specializations: string; ranksLabel: (n: number) => string; at: (n: number) => string; unlocksRecipe: string;
  legend: string; sourceHelp: Record<RecipeSource, string>;
  fromAuction: string; fromVendor: string;
  learnStation: (name: string, zone: string) => string; learnDiscovery: string;
  learnSkill: (n: number) => string; learnSpec: (node: string, tree: string) => string; learnSpecAt: (n: number) => string;
  learnVendor: (name: string, zone: string) => string; learnOr: string; learnRenown: (faction: string, rank: number) => string;
  learnWorldDrop: string; learnQuest: string;
  hubCost: string; hubBest: string; hubTop: string;
  otherProfessions: string; rank: string;
};

export const professionsCopy: Record<"en" | "ru", Copy> = {
  en: {
    hubTitle: "Professions", hubLede: "Leveling at live auction prices, profitable crafts, trainers, knowledge and specializations for all thirteen Midnight professions.",
    hubDescription: "Midnight professions: cheapest leveling 1–100 at current auction prices, profitable crafts, trainers, knowledge treasures and specializations.",
    kinds: { crafting: "Crafting", gathering: "Gathering", secondary: "Secondary" },
    lede: {
      crafting: "The cheapest path to 100 and the crafts worth selling.",
      gathering: "What your gathering is worth and where to find knowledge.",
      secondary: "The cheapest path to 100.",
    },
    description: (name) => `Midnight ${name}: leveling 1–100 at live auction prices, shopping list, profitable crafts, trainer, knowledge points and treasures, specializations.`,
    statWeekly: "Knowledge a week", statOneTime: "One-time knowledge",
    region: "Region", regions: { eu: "Europe", us: "Americas" },
    complete: "Maximum skill reached. No more leveling needed.", skillRange: "Enter a whole number from 1 to",
    leveling: "Leveling", from: "Current skill", recipesFrom: "Recipes you can use",
    sources: { start: "Known", trainer: "Trainer", research: "Discovery", specialization: "Specialization", vendor: "Vendor", quest: "Quest", drop: "Drop" },
    addSources: (names) => `To continue, include recipes from these sources: ${names}.`, extendTo: (skill) => `Show route to ${skill}`,
    skill: "Skill", recipe: "Recipe", reagents: "Reagents", cost: "Cost",
    stepsLabel: "Leveling steps", shopping: "Shopping list", item: "Reagent", need: "Need", have: "Have",
    stockRejected: (large, saved) => `${large ? "Number too large." : "Only whole numbers from zero are allowed."} Kept ${saved}.`,
    band: (yellow, green, grey) => `Orange to ${yellow}, yellow to ${green}, green to ${grey}`,
    training: "Trainer recipes", noPrice: "No price", short: "Market has only", reachedOnly: (skill) => `These recipes stop giving skill at ${skill}. Add more recipe sources to go further.`,
    noPrices: "Auction prices are unavailable right now: the route uses the fewest reagents.", noRoute: "No recipe of the chosen sources gives skill from this level.",
    profit: "Profitable crafts", profitLabel: "Crafts by profit", sale: "Sells for", median: "Median", margin: "Profit", perCraft: "per craft, after the 5% auction cut",
    showAll: (n) => `Show all ${n}`, showLess: "Show fewer", noProfit: "No craft sells for more than its reagents right now.",
    gathered: "What you gather", gatheredLabel: "Gathered goods at current prices", min: "Min price", listed: "Listed",
    trainer: "Trainer", knowledge: "Knowledge", weekly: "Every week", oneTime: "Once per character", points: "Points", source: "How to get",
    kindsKnowledge: { quest: "Weekly profession quest", treatise: "Treatise (Inscription)", cache: "Treasures and caches", gathering: "While gathering", disenchanting: "Disenchanting", book: "Renown book" },
    treasures: "Treasures", treasuresLabel: "Knowledge treasures", zone: "Zone",
    copy: "Copy", copied: "Copied", copyFailed: "Copy failed", copyAll: "Copy all waypoints", macro: "Macro: which treasures are missing", done: "done", missing: "missing",
    specializations: "Specializations", ranksLabel: (n) => `${n} points`, at: (n) => `${n}`, unlocksRecipe: "Recipe",
    legend: "How recipes are learned",
    sourceHelp: {
      start: "Known from the start.", trainer: "Bought from the profession trainer.",
      research: "Opens by itself while you craft.",
      specialization: "Opens with knowledge points in a specialization.", vendor: "Sold by a vendor for currency or renown.",
      quest: "A quest reward.", drop: "Drops from creatures and chests.",
    },
    fromAuction: "Auction house", fromVendor: "Vendors",
    learnStation: (name, zone) => `${name}, ${zone}`,
    learnDiscovery: "Opens by itself while you craft", learnSkill: (n) => `from skill ${n}`,
    learnSpec: (node, tree) => `${node} (${tree})`, learnSpecAt: (n) => n <= 1 ? "first point" : `${n} points`,
    learnVendor: (name, zone) => zone ? `${name}, ${zone}` : name, learnOr: "or", learnRenown: (faction, rank) => `${faction} renown ${rank}`,
    learnWorldDrop: "Random drop", learnQuest: "Quest reward",
    hubCost: "1–100 now", hubBest: "Best profit", hubTop: "Most valuable",
    otherProfessions: "Other professions", rank: "Rank",
  },
  ru: {
    hubTitle: "Профессии", hubLede: "Прокачка по живым ценам аукциона, выгодные рецепты, наставники, знания и специализации всех тринадцати профессий Midnight.",
    hubDescription: "Профессии Midnight: самая дешёвая прокачка 1–100 по текущим ценам аукциона, выгодные рецепты, наставники, сокровища знаний и специализации.",
    kinds: { crafting: "Ремесло", gathering: "Сбор", secondary: "Вторичные" },
    lede: {
      crafting: "Самый дешёвый путь до 100 и рецепты, которые выгодно продавать.",
      gathering: "Сколько стоит собранное и где найти знания.",
      secondary: "Самый дешёвый путь до 100.",
    },
    description: (name) => `${name} в Midnight: прокачка 1–100 по живым ценам аукциона, список покупок, выгодные рецепты, наставник, очки знаний и сокровища, специализации.`,
    statWeekly: "Знаний в неделю", statOneTime: "Знаний разово",
    region: "Регион", regions: { eu: "Европа", us: "Америка" },
    complete: "Навык уже максимальный. Дальше прокачивать не нужно.", skillRange: "Введите целое число от 1 до",
    leveling: "Прокачка", from: "Текущий навык", recipesFrom: "Какие рецепты использовать",
    sources: { start: "Известные", trainer: "Наставник", research: "Открытие", specialization: "Специализация", vendor: "Торговец", quest: "Задание", drop: "Добыча" },
    addSources: (names) => `Чтобы продолжить, добавьте источники рецептов: ${names}.`, extendTo: (skill) => `Показать путь до ${skill}`,
    skill: "Навык", recipe: "Рецепт", reagents: "Реагенты", cost: "Цена",
    stepsLabel: "Шаги прокачки", shopping: "Список покупок", item: "Реагент", need: "Нужно", have: "Есть",
    stockRejected: (large, saved) => `${large ? "Слишком большое число." : "Нужны целые числа от нуля."} Оставлено ${saved}.`,
    band: (yellow, green, grey) => `Оранжевый до ${yellow}, жёлтый до ${green}, зелёный до ${grey}`,
    training: "Рецепты у наставника", noPrice: "Нет цены", short: "На рынке только", reachedOnly: (skill) => `Эти рецепты перестают давать навык на ${skill}. Добавьте другие источники рецептов, чтобы идти дальше.`,
    noPrices: "Цены аукциона сейчас недоступны: путь построен по наименьшему числу реагентов.", noRoute: "С этого уровня ни один рецепт из выбранных не даёт навык.",
    profit: "Выгодные рецепты", profitLabel: "Рецепты по прибыли", sale: "Продаётся за", median: "Медиана", margin: "Прибыль", perCraft: "за одно изготовление, после 5% комиссии аукциона",
    showAll: (n) => `Показать все ${n}`, showLess: "Свернуть", noProfit: "Сейчас ни один рецепт не продаётся дороже реагентов.",
    gathered: "Что вы собираете", gatheredLabel: "Собранные товары по текущим ценам", min: "Мин. цена", listed: "На рынке",
    trainer: "Наставник", knowledge: "Знания", weekly: "Каждую неделю", oneTime: "Один раз на персонажа", points: "Очки", source: "Как получить",
    kindsKnowledge: { quest: "Еженедельное задание профессии", treatise: "Трактат (Начертание)", cache: "Сокровища и тайники", gathering: "При сборе", disenchanting: "Распыление", book: "Книга за известность" },
    treasures: "Сокровища", treasuresLabel: "Сокровища знаний", zone: "Зона",
    copy: "Копировать", copied: "Скопировано", copyFailed: "Не удалось скопировать", copyAll: "Копировать все метки", macro: "Макрос: каких сокровищ не хватает", done: "есть", missing: "нет",
    specializations: "Специализации", ranksLabel: (n) => `${n} очков`, at: (n) => `${n}`, unlocksRecipe: "Рецепт",
    legend: "Как получить рецепты",
    sourceHelp: {
      start: "Известен с самого начала.", trainer: "Покупается у наставника профессии.",
      research: "Открывается сам во время работы с профессией.",
      specialization: "Открывается очками знаний в специализации.", vendor: "Продаётся у торговца за валюту или известность.",
      quest: "Награда за задание.", drop: "Выпадает с существ и из сундуков.",
    },
    fromAuction: "Аукцион", fromVendor: "У торговцев",
    learnStation: (name, zone) => `${name}, ${zone}`,
    learnDiscovery: "Открывается само во время работы с профессией", learnSkill: (n) => `с навыка ${n}`,
    learnSpec: (node, tree) => `«${node}» (${tree})`, learnSpecAt: (n) => n <= 1 ? "первое очко" : `${n} ${ruPoints(n)}`,
    learnVendor: (name, zone) => zone ? `${name}, ${zone}` : name, learnOr: "или", learnRenown: (faction, rank) => `известность «${faction}» ${rank}`,
    learnWorldDrop: "Случайная добыча", learnQuest: "Награда за задание",
    hubCost: "1–100 сейчас", hubBest: "Выгоднее всего", hubTop: "Дороже всего",
    otherProfessions: "Другие профессии", rank: "Ранг",
  },
};
