export const routeHeading = { ru: "Варианты маршрута", en: "Route options" };

// The encounter name is a stable key in the bilingual journal.
export const routeChoices: Record<string, { boss: string; ru: string; en: string }> = {
  "ragefire-chasm": {
    boss: "Jergosh the Invoker",
    ru: "Если есть контроль, оставьте охрану в нём и добейте Жергоша. Без контроля отведите группу за угол и прерывайте заклинания по очереди. Не тяните следующий пак, пока жива охрана.",
    en: "With crowd control, disable the guards and focus Jergosh. Otherwise pull around the corner and rotate interrupts. Finish the guards before taking another pack.",
  },
  "the-deadmines": {
    boss: "Cookie",
    ru: "Если цель — Ван-Клиф, оставьте повара на обратный путь. После Кувалды проверьте, где проходит его патруль, чтобы не зацепить его у борта.",
    en: "For a VanCleef run, save Cookie for the way back. After Smite, check the patrol by the hull before moving past.",
  },
  "wailing-caverns": {
    boss: "Kresh",
    ru: "Креша можно обойти. Для ритуала нужны все четыре друида Клыка. После четвёртого вернитесь к ученику у входа и вместе идите на сопровождение.",
    en: "Skip Kresh if you only need the ritual. Defeat all four Fang druids, then regroup at the entrance to escort the disciple.",
  },
  "shadowfang-keep": {
    boss: "Razorclaw the Butcher",
    ru: "По пути к мяснику можно пройти мимо лошадей. Если группе тесно у конюшни, сначала зачистите край прохода, чтобы отступать в безопасную зону.",
    en: "Pass the stable horses on the way to Razorclaw. If space is tight, clear the edge of the passage first to leave room to retreat.",
  },
  "blackfathom-deeps": {
    boss: "Old Serra'kis",
    ru: "За добычей со Старого Серракиса ныряйте всей группой с полным запасом воздуха. Если лекарь ещё на берегу, отложите спуск и соберитесь у воды.",
    en: "For Old Serra’kis loot, dive together with full breath. If your healer is still ashore, delay the dive and regroup at the water.",
  },
  "the-stockade": {
    boss: "Bruegal Ironknuckle",
    ru: "Проверяйте боковые камеры на пути к Базилу. Если редкого заключённого нет, продолжайте по коридору. Не открывайте сразу две камеры ради поиска.",
    en: "Check side cells on the way to Bazil. If the rare prisoner is absent, keep moving down the hall. Check one cell at a time.",
  },
  "gnomeregan": {
    boss: "Grubbis",
    ru: "Ради Грязнюка сверните в пещеру и поговорите с Эми только после сбора группы. Если идёте прямо к Термоштепселю, не запускайте подрыв.",
    en: "For Grubbis, take the cave detour and talk to Emi once everyone is in place. Leave the demolition event idle on a direct Thermaplugg run.",
  },
  "razorfen-kraul": {
    boss: "Charlga Razorflank",
    ru: "Если ведёте Вилликса, оставьте время на обратный путь и заранее уберите патрули. Без задания после Чарлги можно завершить забег.",
    en: "For Willix’s escort, budget time for the return and clear patrols first. Without the quest, finish the run at Charlga.",
  },
  "scarlet-monastery": {
    boss: "Herod",
    ru: "Для похода к Героду проверьте ключ до входа в Оружейную. Без ключа начните с Библиотеки. Между крыльями вернитесь во двор.",
    en: "Check for the key before heading to Herod in the Armory. Without it, start in the Library. Return to the courtyard between wings.",
  },
  uldaman: {
    boss: "Ironaya",
    ru: "За Иронайей соберите медальон и стержень в зале дворфов и у Ревелоша. Проверьте обе части до ухода к хранителям, чтобы не возвращаться через весь проход.",
    en: "For Ironaya, collect the medallion and shaft from the dwarves’ chamber and Revelosh. Check both parts before heading to the keepers to avoid backtracking.",
  },
  "razorfen-downs": {
    boss: "Plaguemaw the Rotting",
    ru: "Сопровождение к идолу ведёт назад к первому боссу. Перед стартом проверьте обратный путь. Если задание не нужно, оставайтесь на пути к Амненнару.",
    en: "The idol escort doubles back toward the first boss. Check the return path before starting. Stay on the Amnennar route if nobody needs the quest.",
  },
  "zul-farrak": {
    boss: "Gahz'rilla",
    ru: "Проверьте молот перед заходом. С молотом зачистите берег и ударьте в гонг. Без него не ждите Газ’риллу у бассейна и продолжайте к пирамиде.",
    en: "Check for the mallet before entering. With it, clear the shore and ring the gong. Without it, head for the pyramid instead of waiting at the pool.",
  },
  maraudon: {
    boss: "Celebras the Cursed",
    ru: "Оранжевый путь ведёт через Ноксиона и Бритвохлеста, фиолетовый — через Лорда Злоязыкого. Выберите ветку по нужной добыче. Обе сходятся у Келебраса.",
    en: "Take orange for Noxxion and Razorlash or purple for Lord Vyletongue. Pick the branch by loot. Both meet at Celebras.",
  },
  "sunken-temple": {
    boss: "Avatar of Hakkar",
    ru: "Для отдельного призыва проверьте задание Хаккара или свиток Йе’киньи. Если их нет, не тратьте время на подготовку зала и переходите к другим целям.",
    en: "Check for the Hakkar quest or Yeh’kinya’s Scroll before preparing the summoning room. If neither is available, move on to the other encounters.",
  },
  "blackrock-depths": {
    boss: "High Interrogator Gerstahn",
    ru: "Для освобождения пленников начните с Герштан и заберите ключ от камер. Если цель — задание «Наследие Черного Железа», после арены идите верхним проходом к Финею.",
    en: "For prisoners, start with Gerstahn and loot the cell key. For Dark Iron Legacy, take the upper passage at the arena toward Fineous.",
  },
  "blackrock-spire": {
    boss: "Overlord Wyrmthalak",
    ru: "За Вирмталаком сворачивайте в нижнюю часть. Для верхней части вернитесь к общему входу и начните с ниш с рунами. Не ведите группу дальше через логово воргов.",
    en: "Take Lower Spire for Wyrmthalak. For Upper Spire, return to the shared entrance and start at the rune alcoves rather than pushing through the worg den.",
  },
  "dire-maul": {
    boss: "King Gordok",
    ru: "До первого боя на севере договоритесь, нужна ли дань. Для дани сохраняйте стражей в живых. Если нужна добыча конкретного стража, выберите обычную зачистку.",
    en: "Decide on tribute before the first northern pull. Keep guards alive for tribute or choose a regular clear for a specific guard’s loot.",
  },
  stratholme: {
    boss: "Baron Rivendare",
    ru: "За Бароном идите через служебный вход, если он открыт. Убейте служителей внутри всех трёх зиккуратов. К Бальназару удобнее идти от главных ворот через площадь.",
    en: "For Rivendare, use the service entrance if unlocked. Clear the acolytes inside all three ziggurats. For Balnazzar, take the main gate toward Crusaders’ Square.",
  },
  scholomance: {
    boss: "Kirtonos",
    ru: "Киртонос призывается отдельно на балконе. Если он не нужен, продолжайте к Громоклину за ключом от смотровой. До ухода с этажа проверьте ключ в сумке.",
    en: "Kirtonos is a separate balcony summon. If you skip it, proceed to Rattlegore for the Viewing Room key. Check your bags before leaving the floor.",
  },
  "hall-of-thanes": {
    boss: "Faldrim Anvilmar",
    ru: "Если патруль уже у гробницы, дождитесь его отхода и зачистите место для танка. Если путь свободен, сразу подготовьте площадку и примите босса на обратном проходе.",
    en: "If the patrol is at the tomb, wait for it to leave and clear room for the tank. If the area is free, prepare it now and catch the boss on the return pass.",
  },
  "ruins-of-lordaeron": {
    boss: "Viktor the Vile",
    ru: "Ради Виктора зайдите в дом на юго-западе смотровой площадки Лордамер. Дымоход запускает пять волн, затем выходит босс. Для короткого прохода оставьте дымоход в покое.",
    en: "For Viktor, visit the house southwest of Lordamere Overlook. The chimney starts five waves followed by the boss. Leave it untouched on a short run.",
  },
  "excavation-site": {
    boss: "Highland Horror",
    ru: "На западной развилке решите, нужен ли дополнительный босс. Если идёте к нему, оттяните слизней по одному и оставьте прерывание на регенерацию. Иначе двигайтесь к стражу реликвии.",
    en: "Decide on the optional boss at the western fork. For that detour, pull slimes away separately and save an interrupt for regeneration. Otherwise continue to the Relic Guardian.",
  },
  "city-of-dalaran": {
    boss: "Lyn the Ignored",
    ru: "Подготовьте фолиант Даларана до входа в канализацию. Если его нет, пропустите призыв Лина и не возвращайтесь за книгой посреди зачистки.",
    en: "Prepare the Tome of Dalaran before entering the sewers. Without it, skip Lyn’s summon to avoid backtracking mid-run.",
  },
  "the-drowned-city": {
    boss: "Primeval Elemental",
    ru: "В глубинном архиве можно пропустить подводный бой. Для призыва обновите подводное дыхание и восстановите ману до убийства последней жертвы.",
    en: "The submerged fight in the Deep Archives is optional. For the summon, refresh water breathing and refill mana before killing the last Undying Offering.",
  },
  "kroldok-stronghold": {
    boss: "Twilight Commander Zarmok",
    ru: "Перед воротами дождитесь ухода патруля или отведите его назад и убейте отдельно. Самого командира не обходите. Ворота откроются после его смерти.",
    en: "At the gate, wait out the patrol or pull it back and kill it separately. Keep the commander on the route. His death opens the gate.",
  },
  "alcaz-prison": {
    boss: "Overseer Wrex",
    ru: "Если нужен узорчатый ключ от оков, пропустите Дознавателя до победы над Огнерыком и принятия задания в камере. Перед спуском проверьте связку ключей. Если её нет, вернитесь к Рексу и соберите добычу. С ключами ведите группу на нижний этаж, не разделяясь у двери.",
    en: "For the Ornate Shackle Key, skip the Questioner until you defeat Blazeroar and accept the quest in the cell. Check for the keyring before descending. If it is missing, return to loot Wrex. With the keys, take the group downstairs together.",
  },
  "blackmaw-hold": {
    boss: "Moontouched Wanderer",
    ru: "Странник появляется не в каждом заходе. Проверьте его по пути, но не ждите появления у пустой отметки. Если он здесь, сначала освободите место для отхода.",
    en: "The Wanderer is rare. Check on the way and move past an empty marker without waiting. If present, secure a retreat path before pulling.",
  },
  "shapers-terrace": {
    boss: "Ravasaur Hunters",
    ru: "Чтобы пройти мимо, дождитесь, когда патруль уйдёт с дороги. Если нужна добыча, зачистите путь и заберите обоих вместе. Сначала убейте Тор'Рела, чтобы остановить накопление ожогов.",
    en: "To pass, wait for the patrol to move off the path. For loot, clear the approach and pull both together. Kill Tor'Rel first to stop the stacking burns.",
  },
};
