export const finderCopy = {
  ru: {
    active: "Активные фильтры", remove: (name: string) => `Снять фильтр «${name}»`,
    appliedLevel: (level: string) => level ? `Показаны результаты для уровня ${level}.` : "Уровень не учтён.",
    levelError: "Укажите уровень от 1 до 60.",
    filters: "Фильтры и сортировка", hint: "Босс, предмет, ID, задание…", gear: "Поиск добычи",
    more: "Ещё результаты", found: "Найдено", region: "Континент",
    allRegions: "Все континенты", type: "Происхождение", any: "Все подземелья", returning: "Классические",
    sort: "Порядок", level: "По уровню", short: "Меньше пулов", record: "По личному времени",
    untouched: "Ещё не пройдены", progress: "Прохождение", started: "Начаты", cleared: "Пройдены",
    next: "Следующий диапазон",
  },
  en: {
    active: "Active filters", remove: (name: string) => `Remove filter “${name}”`,
    appliedLevel: (level: string) => level ? `Showing results for level ${level}.` : "No level filter applied.",
    levelError: "Enter a level from 1 to 60.",
    filters: "Filters and sorting", hint: "Boss, item, ID, quest…", gear: "Find loot", more: "More results", found: "Results",
    region: "Continent", allRegions: "All continents", type: "Origin",
    any: "All dungeons", returning: "Classic", sort: "Sort by", level: "Level", short: "Fewest pulls",
    record: "Personal time", untouched: "Not yet cleared", progress: "Progress", started: "In progress",
    cleared: "Cleared", next: "Next level range",
  },
};
