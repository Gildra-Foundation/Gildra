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

const dec16 = (en: string, ru: string) => ({
  date: { ru: "16 декабря 2026", en: "December 16, 2026" },
  note: { en, ru },
});

export const latestChanges: Record<string, ReturnType<typeof dec16>> = {
  "barrow-deeps": dec16(
    "Outside encounters, enemies have 15% less health and deal 10% less melee damage. Crystal Revenants resist all crowd control. Neither Fear nor Subjugate works on Hungering Felhounds. Interrupt Fire Nova even after its 45% damage reduction.",
    "У противников вне боёв с боссами на 15% меньше здоровья, урон в ближнем бою снижен на 10%. Crystal Revenant невосприимчив к контролю. На Hungering Felhound не действуют страх и подчинение. Прерывайте кольцо огня даже после снижения урона на 45%.",
  ),
  "hyjal-summit": dec16(
    "Outside encounters, enemies have 15% less health and deal 10% less melee damage. Underdusk Frenzies also received a separate melee reduction on December 14.",
    "У противников вне боёв с боссами на 15% меньше здоровья, урон в ближнем бою снижен на 10%. Удары Underdusk Frenzy дополнительно ослабили 14 декабря.",
  ),
  "Chillhowl": dec16(
    "Health fell 14% and Blizzard damage fell 20%. Keep moving out of the storm.",
    "Здоровье снижено на 14%, урон снежной бури на 20%. Выходите из зоны бури.",
  ),
  "Khalith the Dreadspinner": dec16(
    "Khalith moves more slowly. Both spiders lost 10% health. Ruinous Blight ticks deal 25% less damage.",
    "Калит движется медленнее. У обоих пауков на 10% меньше здоровья. Периодический урон Ruinous Blight снижен на 25%.",
  ),
  "Amethrax": dec16(
    "Jagged Wounds lasts 15s. Health and melee damage fell 20% each. Keep swapping tanks after Crystal Breaker.",
    "Кровотечение длится 15 с. Здоровье и урон в ближнем бою снижены на 20%. Сохраняйте смену танков после Crystal Breaker.",
  ),
  "Elder Tangleclaw": dec16(
    "Totems and Crushing Waters lost 20% health. Chain Lightning deals 20% less damage.",
    "У тотемов и Crushing Waters на 20% меньше здоровья. Цепная молния наносит на 20% меньше урона.",
  ),
  "Well of Sorrow": dec16(
    "Enrage comes 60s later. Corrupted Tears lost 10% health. Since December 14, Clearcasting and Power Overwhelming no longer block casting together.",
    "До берсерка добавлена минута. У осквернённых слёз на 10% меньше здоровья. С 14 декабря одновременные эффекты Clearcasting и Power Overwhelming не мешают применять заклинания.",
  ),
  "Ravus and Darlissa": dec16(
    "Both bosses lost 40% health and melee damage. Charmed players gain 25% less bonus health.",
    "Здоровье и урон в ближнем бою обоих боссов снижены на 40%. Бонус здоровья у зачарованных игроков уменьшен на 25%.",
  ),
  "Del’lynar Songwood": dec16(
    "You have an extra 1.5s before Runic Tempest starts damaging the raid. The boss lost 20% health.",
    "До первого урона бури теперь на 1,5 с больше. У босса на 20% меньше здоровья.",
  ),
  "Sonya Darkhallow": dec16(
    "Fan of Knives has a smaller radius and a 5s longer cooldown. Sonya and the Avatar lost 20% health.",
    "Радиус веера клинков уменьшен, перерыв между применениями вырос на 5 с. У Сони и аватара на 20% меньше здоровья.",
  ),
  "Bandalar": dec16(
    "Melee damage fell 30%. Thorns Aura deals 40% less damage.",
    "Урон в ближнем бою снижен на 30%, урон ауры шипов на 40%.",
  ),
  "Time-Lost Battalion": dec16(
    "Fel Kindling targets five. Prismatic Aegis absorbs 40% less damage.",
    "Fel Kindling выбирает пять целей. Призматический щит поглощает на 40% меньше урона.",
  ),
  "Old Gloomlurker": dec16(
    "Writhing Agony ticks every 3s. Horrors lost 30% health.",
    "Writhing Agony наносит урон каждые 3 с. У ужасов на 30% меньше здоровья.",
  ),
  "Kathris the Haunted": dec16(
    "Tortured Mind hits five players. Shrouding Bolt lasts 15s. Fragmented Souls lost 80% health.",
    "Tortured Mind поражает пятерых. Shrouding Bolt действует 15 с. У осколков души на 80% меньше здоровья.",
  ),
  "Elder Minderel": dec16(
    "Wither and Bloom each affect four players. Glaives bounce to two targets. Stuck enemies can teleport to players.",
    "Wither и Bloom выбирают по четыре цели. Глефы отскакивают к двум целям. Застрявшие противники могут телепортироваться к игрокам.",
  ),
  "Council of Thorns": dec16(
    "Do not hide from Lady Starsong behind terrain. Mass Insect Swarm hits five players. Hurricane ticks every 3s.",
    "От заклинаний леди Звёздной Песни больше нельзя укрыться за препятствием. Рой насекомых поражает пятерых. Ураган наносит урон каждые 3 с.",
  ),
  "Ancient of Decay": dec16(
    "Explosive mushrooms appear half as often. Spore Explosion can deal damage only once every 3s.",
    "Взрывные грибы появляются вдвое реже. Взрыв спор наносит урон не чаще раза в 3 с.",
  ),
  "Sylvestris Dusksong": dec16(
    "Ruination targets five players for 15s every 30–35s. Assign curse removal by group.",
    "Ruination накладывается на пятерых на 15 с каждые 30–35 с. Распределите снятие проклятий по группам.",
  ),
  "Gharalis the Abyssal": dec16(
    "Reeking Miasma ticks every 2s. Vicious Bite deals 50% less periodic damage.",
    "Миазмы наносят урон каждые 2 с. Периодический урон укуса снижен вдвое.",
  ),
  "Anara Chillwind": dec16(
    "Lunar Mark hits three players. Both expulsions have a 10-yard radius. Singularity ticks every second.",
    "Лунная метка выбирает трёх игроков. Радиус обоих выбросов составляет 10 м. Сингулярность наносит урон каждую секунду.",
  ),
  "Tracker Stillwind": dec16(
    "Serrated Barb hits five players. The first cast comes 5s later. Biting Chill and Thrash are gone.",
    "Serrated Barb поражает пятерых, первое применение сдвинуто на 5 с. Босс больше не использует Biting Chill и Thrash.",
  ),
  "Nythus the Dreambound": dec16(
    "Crushing Embrace takes 25s to cast. Brambles cannot be stunned. Kill them immediately.",
    "Сокрушающие объятия применяются 25 с. Колючки нельзя оглушить. Сразу переключайтесь на них.",
  ),
  "The Wild King": dec16(
    "The king lost 60% health and spirits lost 25%. Keep focusing spirits before they reach him.",
    "У короля на 60% меньше здоровья, у духов на 25%. Убивайте духов до того, как они дойдут до короля.",
  ),
  "Onyxia": dec16(
    "Onyxia lost 33% health. Lair Guards and whelps lost 30% each.",
    "У Ониксии на 33% меньше здоровья. У стражей логова и дракончиков на 30% меньше здоровья.",
  ),
};

export const anaraTiming = {
  ru: "С 16 декабря лунная метка выбирает трёх игроков. Сверяйте время по полосе заклинаний босса.",
  en: "Since December 16, Lunar Mark targets three players. Check cast timing against the boss cast bar.",
};
