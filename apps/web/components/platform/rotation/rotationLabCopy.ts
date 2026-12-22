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
    crumb: "Rotation",
    title: (spec: string, className: string) => `${spec} ${className} rotation`,
    loading: "Loading the rotation…",
    specMenu: { label: "Choose specialization", title: "Choose a specialization" },
    modeLabel: "Page mode",
    modeSimulation: "Simulation",
    modeTraining: "Training",
    buildTitle: "Build and encounter",
  },
  ru: {
    breadcrumbsLabel: "Навигационная цепочка",
    crumb: "Ротация",
    title: (spec: string, className: string) => `Ротация: ${spec} (${className})`,
    loading: "Загружаем ротацию…",
    specMenu: { label: "Выбрать специализацию", title: "Выберите специализацию" },
    modeLabel: "Режим страницы",
    modeSimulation: "Расчёт",
    modeTraining: "Тренировка",
    buildTitle: "Билд и условия боя",
  },
} satisfies Record<RotationLabLocale, Record<string, unknown>>;
