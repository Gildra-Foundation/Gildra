export type Pull = { enemies: string[]; floor?: number; en: string; ru: string };
export const dungeonPulls: Record<string, Pull[]> = {
  "hall-of-thanes": [
    { enemies: ["Magmatus", "Dark Iron Summoner"], en: "Enter the Dark Iron cave east of the main hall. Pull the summoner around the corner and kill it first.", ru: "Из главного зала идите на восток в пещеру Чёрного Железа. Заведите призывателя за угол и убейте первым." },
    { enemies: ["Lesser Stone Golem", "Dark Iron Looter", "Dark Iron Summoner"], en: "Before Durgen, polymorph the Summoner and kill the Looter and Golem.", ru: "Перед Дургеном дайте «Превращение» в призывателя и убейте мародёра с големом." },
    { enemies: ["Durgen Dirgehammer", "2 × Lesser Stone Golem"], en: "Clear the edges before the fear. Pick up both golems.", ru: "Зачистите края зала до страха. Заберите обоих големов." },
  ],
  "ruins-of-lordaeron": [
    { enemies: ["Witherfang"], en: "Pull the patrol with both escorts and focus Witherfang.", ru: "Заберите патруль с двумя спутниками. Сначала убейте Сухожвала." },
    { enemies: ["Skeletal Soldiers · Skeletal Mages"], en: "Stop short of the Baron. Pull the nearest soldiers back along the cleared path and check for a roaming mage before moving closer.", ru: "Остановитесь перед Бароном. Вытяните ближайших солдат на зачищенную дорожку. Перед следующим пулом проверьте, где патрулирует маг." },
    { enemies: ["Ragged Ghoul · Ghoul"], en: "On the way north to Bjork, pull the closest group back toward the cleared room. Focus the Ragged Ghoul and leave the next group alone.", ru: "По пути на север к Бьорку отведите ближайшую группу в зачищенный зал. Первым убейте оборванного вурдалака, чтобы бойцы не пошли за следующей группой." },
  ],
  "city-of-dalaran": [
    { enemies: ["3 × Kirin Tor Necromancer"], en: "Pick off the necromancers while Atrexis patrols away.", ru: "Разберите некромантов, пока патрулирующий Атрейксис отошёл." },
  ],
  "kroldok-stronghold": [
    { enemies: ["3 × Twilight Outrider"], en: "Watch the bend before Grox. Wait until the riders are clear of the boss, then pull them back toward the entrance. Check how many follow before moving up. The marker shows a recorded fight, and the patrol size is approximate.", ru: "Следите за поворотом перед Гроксом. Дождитесь, пока всадники отойдут от босса, и отведите их к входу. Прежде чем идти дальше, проверьте, сколько всадников увязалось за вами. Метка показывает место боя, численность патруля примерная." },
  ],
  "alcaz-prison": [
    { enemies: ["2 × Strashaz Enchantress"], en: "This is the opening of the Ca’zass fight. Mark the two enchantresses in the south room before engaging. Control one away from area damage and focus the other.", ru: "Это начало боя с Ка’засс. В южном зале до пула отметьте обеих чародеек. Одну держите в контроле вне зоны массовых атак, вторую убейте первой." },
    { enemies: ["Katerina the Cleaner", "2 × Alcaz Chaplains"], en: "Control one chaplain and interrupt the other’s heals.", ru: "Держите одного капеллана в контроле, второму сбивайте лечение." },
  ],
  "shapers-terrace": [
    { enemies: ["Ravasaur Stalker"], en: "Look for groups of two or three in stealth before pulling nearby enemies.", ru: "До пула проверьте свободное место рядом. Там могут скрываться 2–3 охотника." },
    { enemies: ["Ravasaur Juvenile"], en: "Let the patrol of three or four pass or take it on its own.", ru: "Пропустите патруль из 3–4 детёнышей или заберите его отдельно." },
  ],
  "the-deadmines": [
    { enemies: ["Goblin Engineer"], en: "Control the engineer with Gilnid. Killing it also removes its constructs.", ru: "На Гилниде контролируйте инженера. После его гибели исчезнут и механизмы." },
    { enemies: ["Defias Blackguards"], en: "Kill VanCleef’s first guards before pushing his health down.", ru: "Убейте первую группу телохранителей Ван Клифа до перехода к следующей волне." },
  ],
  "shadowfang-keep": [
    { enemies: ["Wailing Guardsman"], en: "Kill Springvale’s guard first. Keep the healer out of the silence.", ru: "Сначала убейте стражника Спрингвейла. Лекарю нужно держаться вне зоны немоты." },
  ],
  "razorfen-kraul": [
    { enemies: ["Razorfen Spearhides"], en: "Pick up the whole group and kill the escorts before Ramtusk.", ru: "Заберите всю группу. Сначала убейте охрану, затем Таранного Клыка." },
  ],
  "scarlet-monastery": [
    { enemies: ["Scarlet Torturer", "Scarlet Scryer"], en: "Vishas brings one of these two enemies. Kill the escort first.", ru: "С Вишасом выходит один из этих двух противников. Первым убейте спутника." },
    { enemies: ["Scarlet Tracking Hounds"], en: "Control one hound and kill the rest before Loksey.", ru: "Держите одну гончую в контроле. Убейте остальных до Локси." },
  ],
  uldaman: [
    { enemies: ["Stonevault Geomancer", "Stonevault Brawler", "Jadespine Basilisk"], en: "All three join Grimlok. Assign control before the pull.", ru: "Все трое вступают в бой с Гримлоком. Распределите контроль до пула." },
  ],
  "blackrock-spire": [
    { enemies: ["Chromatic Elite Guards"], en: "Face Drakkisath away from the party and kill the guards first.", ru: "Отверните Драккисата от группы и сначала убейте стражников." },
  ],
  "ragefire-chasm": [
    { enemies: ["Oggleflint"], en: "Clear the surrounding troggs separately. Turn the boss away from the party.", ru: "Уберите троггов отдельными пулами. Отверните босса от группы." },
    { enemies: ["Jergosh the Invoker"], en: "Tank all three and focus Jergosh before his two escorts.", ru: "Танк забирает всех троих. Сначала убейте Джергоша, затем двух спутников." },
  ],
  "wailing-caverns": [
    { enemies: ["Lord Pythas", "Druid of the Fang", "Deviate Shambler"], en: "Control one escort and kill the other. Interrupt healing.", ru: "Дайте контроль одному спутнику и убейте второго. Прерывайте лечение." },
  ],
  "blackfathom-deeps": [
    { enemies: ["Lady Sarevess"], en: "Control one of the two guards and tank the other. Interrupt lightning.", ru: "Одного из двух стражников держите в контроле, второго отдайте танку. Сбивайте молнию." },
  ],
  "the-stockade": [
    { enemies: ["Targorr the Dread"], en: "Check the cell first. Pick up the prisoners together with Targorr.", ru: "Осмотрите камеру. Заберите заключённых вместе с Таргорром." },
    { enemies: ["Dextren Ward"], en: "Pull back to the cleared corridor before the fear.", ru: "До страха выведите босса в зачищенный коридор." },
  ],
  "gnomeregan": [
    { enemies: ["Mobile Alert System"], floor: 2, en: "On the way to the Launch Bay, wait at the bend until the alarm bot leaves its escorts behind. Focus it before it calls for help.", ru: "По пути к пусковой установке остановитесь на повороте. Дождитесь, пока робот отойдёт от группы, и убейте его до сигнала тревоги." },
    { enemies: ["Mobile Alert System"], floor: 3, en: "Watch the south side of the Engineering Labs. Catch the alarm bot on the cleared side of the room so you can finish it without pulling the next pack.", ru: "Следите за южной стороной инженерной лаборатории. Перехватите робота на зачищенной стороне комнаты, чтобы убить его до тревоги и не зацепить следующую группу." },
    { enemies: ["Mobile Alert System"], floor: 4, en: "At the top of the ramp to Tinkers’ Court, check for both the alarm bot and the Ambassador. Let them separate, then kill the bot before following the ramp down.", ru: "У спуска во Двор Механиков проверьте, где робот и посол. Дождитесь, пока они разойдутся, убейте робота до сигнала тревоги и только потом спускайтесь." },
  ],
  "razorfen-downs": [
    { enemies: ["Tuten'kash"], en: "Start spider waves one at a time. Let the tank pick them up and recover mana between waves.", ru: "Запускайте волны пауков по одной. Дайте танку собрать их и восполните ману до следующей волны." },
  ],
  "zul-farrak": [
    { enemies: ["Theka the Martyr"], en: "Keep area attacks away from the scarabs around Theka.", ru: "Не зацепите скарабеев вокруг Теки массовыми атаками." },
  ],
  "maraudon": [
    { enemies: ["Lord Vyletongue"], en: "Separate the escorts before engaging the boss.", ru: "До боя с боссом отведите его охрану отдельно." },
    { enemies: ["Princess Theradras"], en: "Clear room for fear. Keep area attacks away from the turtles.", ru: "Оставьте место для страха. Не зацепите черепах массовыми атаками." },
  ],
  "sunken-temple": [
    { enemies: ["Shade of Eranikus"], en: "Clear the dragonkin first or they will join the fight.", ru: "Сначала зачистите драконидов, иначе они присоединятся к бою." },
  ],
  "blackrock-depths": [
    { enemies: ["Hurley Blackbreath"], en: "Control the escorts before focusing Hurley. Keep them off the healer.", ru: "Сначала дайте контроль охране, затем переключитесь на Хёрли. Не подпускайте охрану к лекарю." },
  ],
  "dire-maul": [
    { enemies: ["Tendris Warpwood"], en: "Kill the nearby ancients separately before pulling the boss.", ru: "До пула босса отдельно убейте ближайших древней." },
  ],
  "stratholme": [
    { enemies: ["Cannon Master Willey", "Crimson Riflemen"], en: "Assign someone to deal with the riflemen while the tank holds Willey.", ru: "Пока танк держит Вилли, выделите игрока на стрелков." },
  ],
  "scholomance": [
    { enemies: ["Lord Alexei Barov"], en: "Control or kill both guards first. Keep ranged players outside the aura.", ru: "Сначала обезвредьте обоих стражников. Бойцам дальнего боя лучше стоять вне ауры." },
  ],
  "excavation-site": [
    { enemies: ["Shadetooth"], en: "Clear the patrol path and leave room for fear away from hidden raptors.", ru: "Расчистите путь патруля, чтобы во время страха не задеть скрытых ящеров." },
  ],
  "the-drowned-city": [
    { enemies: ["Var’Taka"], en: "Control both Brinescale Priestesses and turn the boss away from the party.", ru: "Держите обеих жриц Соленой Чешуи в контроле и отверните босса от группы." },
  ],
  "blackmaw-hold": [
    { enemies: ["Elder Shaman Bloodmane"], en: "Clear the devotees first. Leave both summoned wolves to the tank before using area attacks.", ru: "Сначала убейте послушников. Дайте танку забрать обоих призванных волков до массовых атак." },
  ],
};

export const extraSkills: Record<string, { name: string; icon: string; ru: string; en: string }[]> = {
  "Sandfury Shadowhunter": [
    { name: "Hex", icon: "/images/wow/forever/icons/136071.webp", ru: "Прерывайте «Сглаз», чтобы не потерять контроль над персонажем.", en: "Interrupt Hex to keep party members in control." },
  ],
  "Alcaz Chaplains": [
    { name: "Heal", icon: "/images/wow/forever/icons/135915.webp", ru: "Сбивайте лечение раненых союзников.", en: "Interrupt heals on wounded allies." },
    { name: "Holy Smite", icon: "/images/wow/forever/abilities/spell_holy_holysmite.jpg", ru: "Сохраните одно прерывание на лечение.", en: "Keep one interrupt ready for Heal." },
  ],
  "Brinescale Priestess": [
    { name: "Heal", icon: "/images/wow/forever/icons/135915.webp", ru: "Сначала убейте жриц или держите их в контроле. Сбивайте лечение босса.", en: "Focus or control the priestesses and interrupt heals on the boss." },
  ],
};

export const scarabWarning = {
  en: { label: "Scarabs", advice: "Keep area damage away from neutral scarabs." },
  ru: { label: "Скарабеи", advice: "Не задевайте нейтральных скарабеев массовыми атаками." },
};
