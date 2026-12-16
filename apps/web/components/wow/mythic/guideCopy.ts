export type Language = "en" | "ru";
export const translate = (locale: Language) => (en: string, ru: string) => (locale === "ru" ? ru : en);
export const bookKey = (slug: string) => "midnight-season-2:" + slug;
export const controlNames: Record<string, string> = {
  Banish: "Изгнание",
  Silence: "Немота",
  Sap: "Ошеломление",
  Knock: "Отбрасывание",
  Root: "Обездвиживание",
  "Mind Control": "Контроль над разумом",
  Taunt: "Провокация",
  Grip: "Притягивание",
  Hibernate: "Спячка",
  Incapacitate: "Паралич",
  Polymorph: "Превращение",
  "Sleep Walk": "Лунатизм",
  "Shackle Undead": "Сковывание нежити",
  "Mind Soothe": "Успокоение разума",
  Slow: "Замедление",
  Repentance: "Покаяние",
  Fear: "Страх",
  Disorient: "Дезориентация",
  Stun: "Оглушение",
  Imprison: "Пленение",
};
export const actions = {
  interrupt: "Кик",
  stop: "Стоп",
  dispel: "Диспел",
  purge: "Пурж",
  focus: "Фокус",
  dodge: "Уклонение",
  defend: "Защита",
} as const;
