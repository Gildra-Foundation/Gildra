import type { Lang } from "@/lib/i18n-paths";

type Access = Record<Lang, [label: string, condition: string]>;

// A locked shortcut or wing must never mark the whole instance as closed.
const gates: Record<string, Access> = {
  "city-of-dalaran": {
    ru: ["Ключ от входа", "Вход закрыт решёткой. Проверьте, есть ли у группы ключ от канализации Даларана."],
    en: ["Entrance key", "The entrance is locked. Check that your group has the Dalaran Sewers Key."],
  },
  scholomance: {
    ru: ["Ключ от входа", "Ворота школы заперты. Возьмите отмычку Некроситета."],
    en: ["Entrance key", "The school gate is locked. Bring the Skeleton Key."],
  },
  "scarlet-monastery": {
    ru: ["Два крыла под замком", "Оружейная и Собор заперты. Ключ Алого ордена можно взять в Библиотеке."],
    en: ["Two locked wings", "The Armory and Cathedral are locked. Pick up the Scarlet Key in the Library."],
  },
  "dire-maul": {
    ru: ["Два крыла под замком", "Для северного и западного крыльев нужен Серповидный ключ. Без него начните с восточного крыла."],
    en: ["Two locked wings", "The north and west wings require the Crescent Key. Start in the east wing if you need it."],
  },
  "blackrock-spire": {
    ru: ["Верхний ярус под замком", "Верхний ярус закрыт без Печати Вознесения. В нижний можно войти без неё."],
    en: ["Upper Spire locked", "The Upper Spire is locked without the Seal of Ascension. The Lower Spire is accessible without it."],
  },
  stratholme: {
    ru: ["Служебный вход заперт", "Служебный вход заперт. Если у группы нет ключа от города, используйте главные ворота."],
    en: ["Service gate locked", "The service gate is locked. Use the main gate if your group lacks the Key to the City."],
  },
};

export function dungeonAccess(slug: string, lang: Lang) {
  return gates[slug]?.[lang];
}
