import type { Lang } from "@/lib/i18n-paths";

export const changesTitle = { ru: "Изменения от 10 декабря 2026", en: "December 10, 2026 changes" };

export const notes: Record<string, Record<Lang, string>> = {
  "barrow-deeps": {
    ru: "Урон в ближнем бою снижен на 25%. У матриарха яд срабатывает реже. Рассекающий удар громилы задевает до трёх целей. Значения из журнала ниже приведены без пересчёта. Время каждого замера относительно правок неизвестно.",
    en: "Melee damage fell by 25%. Matriarch poison ticks less often and the Brute’s cleave hits up to three targets. The log below preserves raw readings. Individual observations cannot be dated relative to the hotfix.",
  },
  "hyjal-summit": {
    ru: "Урон в ближнем бою снижен на 25%. Снежный великан реже даёт залп по группе. Он задевает до десяти игроков, но каждый получает на 20% больше урона. Кольцо льда наносит вдвое меньше урона.",
    en: "Melee damage fell by 25%. Snow Giants cast their volley less often. It hits up to ten players for 20% more damage per target. Frost Nova damage was halved.",
  },
  Chillhowl: {
    ru: "Здоровье снижено на 20%, урон снежной бури на 10%. Исправлен двойной удар одним сталагмитом.",
    en: "Health fell by 20% and Blizzard damage by 10%. A single stalagmite should no longer hit twice.",
  },
  "Khalith the Dreadspinner": {
    ru: "У босса и Арракса на 10% меньше здоровья. Первый удар порчи ослаблен на 10%, периодический урон сохранился.",
    en: "Khalith and Arrax lost 10% health. Ruinous Blight hits 10% less on application, with unchanged periodic damage.",
  },
  Amethrax: {
    ru: "Урон от пульсации жеоды снижен на 10%.",
    en: "Geode Pulse deals 10% less damage.",
  },
  "Elder Tangleclaw": {
    ru: "У босса, четырёх тотемов и сокрушающих вод на 20% меньше здоровья.",
    en: "The boss, all four totems and Crushing Waters lost 20% health.",
  },
  "Well of Sorrow": {
    ru: "У колодца и осквернённых слёз на 20% меньше здоровья. Урон за каждый эффект Переполняющей мощи снижен на 20%.",
    en: "The well and its tears lost 20% health. Each stack of Power Overwhelming deals 20% less damage.",
  },
  Bandalar: {
    ru: "У босса и древней на 20% меньше здоровья. Урон ауры шипов снижен на 15%.",
    en: "The boss and treants lost 20% health. Thorn damage fell by 15%.",
  },
  "Time-Lost Battalion": {
    ru: "Урон хаотической атаки и фазового разрыва снижен на 10%.",
    en: "Chaotic Attack and Phasic Rend each deal 10% less damage.",
  },
  "Old Gloomlurker": {
    ru: "У чудовищ из тумана на 25% меньше здоровья. Вопль наносит на 10% меньше урона.",
    en: "Mist-Forgotten Horrors lost 25% health and Gruesome Wail deals 10% less damage.",
  },
  "Elder Minderel": {
    ru: "У обоих противников на 10% меньше здоровья. Начальный и периодический урон лунного огня снижен на 10%.",
    en: "Both enemies lost 10% health. Moonfire deals 10% less damage on impact and on each tick.",
  },
  "Ancient of Decay": {
    ru: "У босса на 20% меньше здоровья. Урон от микоза снижен на 20%.",
    en: "The boss lost 20% health and Mycosis deals 20% less damage.",
  },
  "Gharalis the Abyssal": {
    ru: "Первый удар кипящего крика ослаблен на 10%, последующие тики на 20%.",
    en: "Boiling Scream deals 10% less damage on impact and 20% less on subsequent ticks.",
  },
  "Anara Chillwind": {
    ru: "Звездопад фиксирует место удара в конце каста. Выходите из отметки сразу. До попадания есть дополнительные 0,5 сек. Здоровье босса, урон лунного каскада и периодический урон сингулярности снижены на 20%.",
    en: "Starfall locks the marked location at cast completion. Move out immediately. You have an extra 0.5 seconds before impact. Boss health, Lunar Cascade damage and Singularity ticks fell by 20%.",
  },
  "The Wild King": {
    ru: "Урон от падения снов снижен на 10%. Исправлены пропуски этой способности и созыва духов. Готовьтесь к обоим кастам.",
    en: "Dreamfall deals 10% less damage. The boss could previously skip Dreamfall or Convoke the Spirits. Prepare for both casts.",
  },
};

export const foreverHotfixes = "https://worldofwarcraft.blizzard.com/en-us/news/24315281";

export const latestChanges: Record<string, { date: Record<Lang, string>; note: Record<Lang, string> }> = {
  "Anara Chillwind": {
    date: { ru: "11 декабря 2026", en: "December 11, 2026" },
    note: {
      ru: "Лунная метка теперь выбирает пять игроков. Между применениями на 7 с больше, урон снижен на 4%. Первый Звездопад отложен на 2 с, а перезарядка Лунного огня короче на 2 с. Урон Сингулярности, Звездопада и Лунного выброса снижен на 35%. Сингулярности и Звездопаду теперь можно сопротивляться.",
      en: "Lunar Mark now targets five players, has a 7s longer cooldown and deals 4% less damage. The first Starfall comes 2s later. Lunar Fire has a 2s shorter cooldown. Singularity, Starfall and Lunar Venting deal 35% less damage. Singularity and Starfall can now be resisted.",
    },
  },
  "Well of Sorrow": {
    date: { ru: "14 декабря 2026", en: "December 14, 2026" },
    note: {
      ru: "Теперь можно применять заклинания, когда одновременно действуют Переполняющая мощь и Ясность мысли. Переполняющую мощь больше нельзя вынести из рейда.",
      en: "You can now cast while Power Overwhelming and Clearcasting are both active. Power Overwhelming no longer carries outside the raid.",
    },
  },
  "hyjal-summit": {
    date: { ru: "14 декабря 2026", en: "December 14, 2026" },
    note: {
      ru: "У Underdusk Frenzies значительно ослаблены атаки ближнего боя. Точное снижение не опубликовано.",
      en: "Underdusk Frenzies now deal substantially less melee damage. Blizzard did not specify a percentage.",
    },
  },
};

export const anaraTiming = {
  ru: "С 11 декабря Лунная метка выбирает пять игроков. Время первого Звездопада и интервалы между метками и применениями Лунного огня изменились. Сверяйте таймер с началом каста.",
  en: "Since December 11, Lunar Mark targets five players. First Starfall timing and the cooldowns of Lunar Mark and Lunar Fire changed. Watch the cast bar to confirm the timing.",
};
