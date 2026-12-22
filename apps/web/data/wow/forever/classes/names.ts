type Name = { en: string; ru: string };

/** Russian names of the talents and abilities the snapshots carry in English only. */
const russian: Record<string, string> = {
  "Sword Specialization": "Специализация на мечах",
  "Polearm Specialization": "Специализация на древковом оружии",
  "Turn Evil": "Изгнание зла",
  "Improved Lay on Hands": "Улучшенное возложение рук",
  "Blessing of Sanctuary": "Благословение неприкосновенности",
  "Improved Scorpid Sting": "Улучшенный укус скорпида",
  "Trap Mastery": "Мастерство ловушек",
  "Blood Splatter": "Кровавые брызги",
  "Flash of Steel": "Блеск стали",
  "Boot Knife": "Нож в сапоге",
  "Holy Binding": "Священные узы",
  "Improved Power Word: Fortitude": "Улучшенное слово силы: Стойкость",
  "Force of Will": "Сила воли",
  "Improved Weapon Totems": "Улучшенные тотемы оружия",
  "Improved Drain Soul": "Улучшенное похищение души",
  "Improved Drain Mana": "Улучшенное похищение маны",
  "Dark Pact": "Темный союз",
  "Predatory Discipline": "Дисциплина хищника",
  Bloom: "Цветение",
  "Improved Nature's Grasp": "Улучшенная хватка природы",
  "Faerie Fire (Feral)": "Волшебный огонь (зверь)",
};

export const withRussianName = <T extends { name: Name }>(entry: T): T =>
  entry.name.ru === entry.name.en && russian[entry.name.en] ? { ...entry, name: { ...entry.name, ru: russian[entry.name.en] } } : entry;
