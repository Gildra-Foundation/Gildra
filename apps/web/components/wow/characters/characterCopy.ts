import type { Lang } from "@/lib/i18n-paths";
/**
 * Interface copy of a character page that Battle.net could not return.
 */
export type CharacterLocale = Lang;

const en = {
  wow: "World of Warcraft",
  characters: "Characters",
  breadcrumbsLabel: "Breadcrumbs",
  profile: {
    errors: {
      expired: ["Battle.net session expired", "Reconnect your account to load this character again."],
      forbidden: ["Profile access denied", "Battle.net denied profile access. Reconnect and approve the WoW profile permission."],
      rate_limited: ["Too many requests", "Battle.net temporarily limited updates. Wait about a minute and try again."],
      incomplete: ["Profile is incomplete", "Battle.net did not return equipment or an active specialization. Log out of the game and refresh."],
      unavailable: ["Battle.net is temporarily unavailable", "Please try again in a minute."],
    },
    retry: "Try again",
    backToRoster: "All characters",
  },
};

const ru: typeof en = {
  wow: "World of Warcraft",
  characters: "Персонажи",
  breadcrumbsLabel: "Навигационная цепочка",
  profile: {
    errors: {
      expired: ["Сессия Battle.net истекла", "Переподключите аккаунт, чтобы снова получить профиль персонажа."],
      forbidden: ["Нет доступа к профилю", "Battle.net отклонил доступ. Переподключите аккаунт и подтвердите разрешение профиля WoW."],
      rate_limited: ["Слишком много запросов", "Battle.net временно ограничил обновления. Подождите около минуты и попробуйте снова."],
      incomplete: ["Профиль пока неполный", "Battle.net не вернул экипировку или активную специализацию. Выйдите персонажем из игры и обновите страницу."],
      unavailable: ["Battle.net временно недоступен", "Попробуйте снова через минуту."],
    },
    retry: "Повторить",
    backToRoster: "К списку персонажей",
  },
};

export const characterCopy = { en, ru } as const;

/** Trail shared by every account page: World of Warcraft → Characters → current page. */
export function characterCrumbs(locale: CharacterLocale, current?: string) {
  const copy = characterCopy[locale];
  const prefix = locale === "ru" ? "/ru" : "";
  return [
    { label: copy.wow, href: prefix || "/" },
    { label: copy.characters, href: current ? `${prefix}/wow/characters` : undefined },
    ...(current ? [{ label: current }] : []),
  ];
}
