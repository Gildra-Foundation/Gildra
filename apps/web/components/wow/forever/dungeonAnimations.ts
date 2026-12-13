import type { Lang } from "@/lib/i18n-paths";

export type AnimatedActor = {
  getNumAnimations?: () => number;
  getAnimation?: (index: number) => string;
};

export function availableAnimations(actor?: AnimatedActor) {
  const count = actor?.getNumAnimations?.() ?? 0;
  // Repeated entries are weighted variants. The viewer selects by name.
  return [...new Set(Array.from({ length: count }, (_, i) => actor?.getAnimation?.(i) ?? "")
    .filter(name => name && name !== "DressingRoom"))];
}

const terms: Record<string, string> = {
  Stand: "Ожидание", Walk: "Ходьба", Run: "Бег", Attack: "Атака", Unarmed: "Без оружия",
  Death: "Смерть", Dead: "Без движения", Wound: "Ранение", Combat: "Бой", Critical: "Критический удар",
  Spell: "Заклинание", Cast: "Применение", Directed: "Направленное", Omni: "По области",
  Ready: "Подготовка", Special: "Особый приём", Parry: "Парирование", Dodge: "Уклонение",
  Block: "Блок", Shield: "Щит", Bash: "Удар", Thrown: "Бросок", Throw: "Бросок", Hold: "Удержание",
  Load: "Зарядка", Bow: "Лук", Rifle: "Ружьё", Piercing: "Колющий удар", Close: "Закрыть",
  "1H": "Одноручное", "2H": "Двуручное", "2HL": "Двуручное длинное", Off: "Левая рука",
  Swim: "Плавание", Fly: "Полёт", Flight: "Полёт", Hover: "Парение", Land: "Приземление",
  Jump: "Прыжок", Start: "Начало", End: "Конец", Fall: "Падение", Loop: "Цикл", Backwards: "Назад",
  Mount: "Верхом", Roar: "Рёв", Sit: "Сидя", Sleep: "Сон", Kneel: "На колене", Stun: "Оглушение",
  Channel: "Поддержание", Emote: "Эмоция", Work: "Работа", No: "Без", Sheathe: "Убрать оружие",
  Talk: "Разговор", Eat: "Еда", Drink: "Питьё", Dance: "Танец", Wave: "Приветствие", Salute: "Салют",
  Laugh: "Смех", Cheer: "Ликование", Point: "Указать", Cry: "Плач", Shout: "Крик", Use: "Использовать",
  Hands: "Руки", Closed: "Сжаты", Open: "Открыть", Left: "Влево", Right: "Вправо", Up: "Вверх",
  Down: "Вниз", Birth: "Появление", Rise: "Подъём", ReadySpell: "Подготовка заклинания",
  AttackUnarmed: "Атака без оружия", SpellCast: "Применение заклинания", CombatWound: "Получение урона",
  CombatCritical: "Критический урон", EmoteWorkNoSheathe: "Работа с оружием", StandWound: "Ранение",
};
export function animationLabel(name: string, lang: Lang) {
  if (lang === "ru" && terms[name]) return terms[name];
  const words = name.match(/[12]HL?|[A-Z]?[a-z]+|[A-Z]+(?![a-z])|\d+/g) ?? [name];
  return lang === "ru" ? words.map(w => terms[w] ?? w).join(" · ") : words.join(" ");
}

export function shortcuts(names: string[]) {
  return [/^Stand$/, /^Attack/, /^(SpellCast|Channel|Special)/, /^Death$/]
    .map(pattern => names.find(name => pattern.test(name))).filter((name): name is string => !!name);
}
