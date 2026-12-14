export const formationCopy = {
  ru: { title: "Расстановка", setup: "До пула", pattern: "Схема для группы. Расстояния условные.", boss: "Противник", tank: "Танк", healer: "Лекарь", dps: "Боец", move: "Путь отхода", marked: "Цель механики", wall: "Стена", safe: "Безопасная зона", danger: "Опасный сектор", group: "Группа", phase: "Этап" },
  en: { title: "Positioning", setup: "Setup", pattern: "Suggested group layout. Distances are schematic.", boss: "Enemy", tank: "Tank", healer: "Healer", dps: "Damage", move: "Escape route", marked: "Mechanic target", wall: "Wall", safe: "Safe area", danger: "Danger zone", group: "Group", phase: "Stage" },
};

export const patterns = {
  spread: ["Leave gaps between players while staying in healing range.", "Сохраняйте интервалы, оставаясь в радиусе лечения."],
  front: ["Keep the frontal attack on the tank. Approach from the sides or rear.", "Танк принимает фронтальную атаку. Остальные заходят сбоку или сзади."],
  wall: ["Tank with your back to the wall. Leave a side free for the next tank.", "Танк встаёт спиной к стене. Оставьте сбоку место для смены."],
  kite: ["The pursued player runs around the edge. Leave the loop clear.", "Преследуемый бежит по краю. Освободите внешний круг."],
  out: ["Marked players leave the group. Keep an open lane to the edge.", "Цели механики выходят из группы. Оставьте им проход к краю."],
  adds: ["The second tank intercepts reinforcements before they reach the healers.", "Второй танк перехватывает подкрепление на подходе к лекарям."],
  shift: ["Move together to clear ground. Keep the tank ahead of the group.", "Перейдите вместе на свободное место вслед за танком."],
  run: ["Back away from the boss and clear the inner area.", "Отбегите от босса и освободите внутренний круг."],
  split: ["Assign healers to separate tank positions. Stay in range.", "Закрепите лекарей за танками на разных позициях. Следите за дальностью."],
  four: ["Mark four stations. Interrupt the healer while keeping the council apart.", "Поставьте четыре отметки. Держите совет раздельно и сбивайте лечение."],
  flanks: ["Tank to the north. Keep both the head and tail clear.", "Танк у северной стены. Не стойте перед головой и у хвоста."],
  eggs: ["Tanks pick up whelps on both sides. Spread in the centre and watch the flight path.", "Танки встречают дракончиков с двух сторон. Разойдитесь в центре и следите за полётом."],
  stack: ["Group up within healing range. Leave space to move as a unit.", "Соберитесь в радиусе лечения. Оставьте место для общего перемещения."],
  island: ["Stay on the dry island for the scream. Leave the outer rim open.", "На крике стойте на сухом островке. Оставьте край свободным."],
};
export type Layout = keyof typeof patterns;
export type Stage = [layout: Layout, en: string, ru: string];
export const fightLayouts: Record<string, [Layout, ...Stage[]]> = {
  Chillhowl: ["spread", ["run", "Frigid Squall", "Ледяной шквал"]],
  "Elder Tangleclaw": ["spread", ["adds", "Earth totem", "Тотем земли"]],
  "Khalith the Dreadspinner": ["kite", ["kite", "Fixate", "Фиксация"]],
  "Well of Sorrow": ["adds", ["out", "Power Overwhelming", "Переполняющая мощь"]],
  Amethrax: ["wall", ["front", "Crystal Breaker", "Дробление кристалла"], ["shift", "Amethyst Expulsion", "Выброс аметиста"]],
  Bandalar: ["front", ["adds", "Treants", "Древни"], ["out", "Heaven’s Wrath", "Гнев небес"]],
  "Ancient of Decay": ["front", ["out", "Mycosis", "Микоз"], ["shift", "Mushrooms", "Грибы"]],
  "Time-Lost Battalion": ["out", ["adds", "Reinforcements", "Подкрепление"], ["spread", "Metamorphosis", "Метаморфоза"]],
  "Sylvestris Dusksong": ["wall", ["adds", "Stormwraith", "Выход птицы"]],
  "Old Gloomlurker": ["stack", ["split", "Horror", "Ужас"]],
  "Gharalis the Abyssal": ["island", ["out", "Reeking Miasma", "Зловонные миазмы"]],
  "Kathris the Haunted": ["spread", ["out", "Soul Rip", "Разрыв души"]],
  "Anara Chillwind": ["spread", ["out", "Marks", "Метки"], ["shift", "Starfall", "Звездопад"]],
  "Elder Minderel": ["adds", ["spread", "Cyclone", "Смерч"]],
  "Tracker Stillwind": ["front", ["shift", "Freezing Arrow", "Ледяная стрела"]],
  "Council of Thorns": ["four", ["four", "Interrupts", "Прерывания"]],
  "Nythus the Dreambound": ["front", ["spread", "Emerald Lightning", "Изумрудная молния"]],
  "The Wild King": ["spread", ["out", "Spirits", "Духи"]],
  Onyxia: ["flanks", ["eggs", "65% · Air", "65% · Полёт"], ["flanks", "40% · Landing", "40% · Посадка"]],
};
