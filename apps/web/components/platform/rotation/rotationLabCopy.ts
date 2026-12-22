/**
 * Page-level copy of the Rotation Lab (/wow/rotation/[spec]). Widget copy that
 * predates this file still lives next to each widget. Game terms (class,
 * spec, ability names) stay English on both locales by project convention,
 * except the localized spec names that come from lib/talentSpecThemes.
 */
export type RotationLabLocale = "en" | "ru";

export const rotationLabCopy = {
  en: {
    breadcrumbsLabel: "Breadcrumbs",
    crumb: "Rotation lab",
    title: (spec: string) => `${spec} Rotation Lab`,
    loading: "Loading the rotation lab…",
    specMenu: { label: "Choose specialization", title: "Choose a specialization" },
    modeLabel: "Lab mode",
    modeSimulation: "Simulation",
    modeTraining: "Training",
    buildTitle: "Build and encounter",
  },
  ru: {
    breadcrumbsLabel: "Навигационная цепочка",
    crumb: "Лаборатория ротации",
    title: (spec: string) => `Тренер ротации «${spec}»`,
    loading: "Загружаем лабораторию ротации…",
    specMenu: { label: "Выбрать специализацию", title: "Выберите специализацию" },
    modeLabel: "Режим лаборатории",
    modeSimulation: "Расчёт",
    modeTraining: "Тренировка",
    buildTitle: "Билд и условия боя",
  },
} satisfies Record<RotationLabLocale, Record<string, unknown>>;
