import type { Lang } from "@/lib/i18n-paths";

export const feedCopy = {
  en: { categories: "Categories", all: "All", search: "Search articles", none: "No matching articles.", reset: "Reset" },
  ru: { categories: "Рубрики", all: "Все", search: "Поиск по статьям", none: "По этому запросу статей нет.", reset: "Сбросить" },
} satisfies Record<Lang, Record<string, string>>;
