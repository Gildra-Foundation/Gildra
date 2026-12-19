// Run with Node 22 in the Dev web container after opening the articles page. Existing slugs are skipped.
const { DatabaseSync } = require("node:sqlite"),
  { randomUUID } = require("node:crypto");
const origin = "https://dev.wowarcana.com";
if (
  process.env.GILDRA_STAGING !== "1" ||
  process.env.SITE_PUBLIC_ORIGIN !== origin ||
  !process.env.ARTICLE_DIR
)
  throw Error("Dev only");
const extras = {
  "ru/demo-holy-priest":
    "\n\n## Репетиция перед рейдом\n\nНаведите курсор на название или нажмите на значок глаза. Сравните время применения заклинания и условия использования зелья.\n\n[Божественный гимн](/ru/library/spells/14df237d-71ae-475b-8005-d73de90fa20a/divine-hymn) · [Зелье маны](/ru/library/items/4541edfb-2a61-4ed2-9ab4-f02efec4a27a/mana-potion)\n\nПереключайте ветки и выбирайте таланты, чтобы прочитать описание. Это пример для знакомства с калькулятором.\n\n[holy-priest](/ru/talents/holy-priest?import=CEQAR03Gt7xPmcDNOjs2Zlb3yyYAAAAAAAMzMmlxMjZGDzALzMzMAAAAGmlZYmZmhZMzAYmCgZWwQYMLDwYgFjZWA0MmZMGMDwMzMwA)\n\n## Где собрать группу\n\nНачните у Штормграда. Выберите вторую метку для встречи в Златоземье и третью для тренировки у лесопилки.\n\n[Элвиннский лес](/ru/wow/map/37-elwynn-forest?pin=30.1%2C38.9%2C%D0%A8%D1%82%D0%BE%D1%80%D0%BC%D0%B3%D1%80%D0%B0%D0%B4%2C+%D0%AD%D0%BB%D0%B2%D0%B8%D0%BD%D0%BD%D1%81%D0%BA%D0%B8%D0%B9+%D0%BB%D0%B5%D1%81&pin=41.8%2C64.6%2C%D0%97%D0%BB%D0%B0%D1%82%D0%BE%D0%B7%D0%B5%D0%BC%D1%8C%D0%B5%2C+%D0%AD%D0%BB%D0%B2%D0%B8%D0%BD%D0%BD%D1%81%D0%BA%D0%B8%D0%B9+%D0%BB%D0%B5%D1%81&pin=81.9%2C66.4%2C%D0%9B%D0%B5%D1%81%D0%BE%D0%BF%D0%B8%D0%BB%D0%BA%D0%B0+%D0%92%D0%BE%D1%81%D1%82%D0%BE%D1%87%D0%BD%D0%BE%D0%B9+%D0%B4%D0%BE%D0%BB%D0%B8%D0%BD%D1%8B)",
  "ru/demo-eversong":
    "\n\n## Три остановки в лесу\n\nПеред прогулкой проверьте, где привязан ваш [Камень возвращения](/ru/library/items/9d3fc6c8-564c-4c2b-ab1a-e333fc7a5954/hearthstone). Для короткого рывка разбойнику пригодится [Спринт](/ru/library/spells/0871b67a-3be9-4fe6-8016-c45285c2a9fc/sprint).\n\n[Леса Вечной Песни](/ru/wow/map/94-eversong-woods?pin=44.0%2C69.9%2C%D0%94%D0%B5%D1%80%D0%B5%D0%B2%D0%BD%D1%8F+%D0%9B%D0%B5%D0%B3%D0%BA%D0%B8%D0%B9+%D0%92%D0%B5%D1%82%D0%B5%D1%80%D0%BE%D0%BA%2C+%D0%BB%D0%B5%D1%81%D0%B0+%D0%92%D0%B5%D1%87%D0%BD%D0%BE%D0%B9+%D0%9F%D0%B5%D1%81%D0%BD%D0%B8&pin=46.3%2C46.9%2C%D0%9F%D0%BB%D0%BE%D1%89%D0%B0%D0%B4%D1%8C+%D0%A1%D0%BE%D0%BA%D0%BE%D0%BB%D0%B8%D0%BD%D1%8B%D1%85+%D0%9A%D1%80%D1%8B%D0%BB%D1%8C%D0%B5%D0%B2%2C+%D0%BB%D0%B5%D1%81%D0%B0+%D0%92%D0%B5%D1%87%D0%BD%D0%BE%D0%B9+%D0%9F%D0%B5%D1%81%D0%BD%D0%B8&pin=34.4%2C22.6%2C%D0%9E%D1%81%D1%82%D1%80%D0%BE%D0%B2+%D0%A1%D0%BE%D0%BB%D0%BD%D0%B5%D1%87%D0%BD%D0%BE%D0%B3%D0%BE+%D0%A1%D0%BA%D0%B8%D1%82%D0%B0%D0%BB%D1%8C%D1%86%D0%B0)",
  "ru/demo-raid-notes":
    "\n\n## Пример назначения для воина\n\nПервое прерывание — [Зуботычина](/ru/library/spells/0120f262-c619-45a4-959f-0ebd1ec44702/pummel). Запас на случай урона — [Лечебное зелье](/ru/library/items/f12ecbaf-3b82-4c80-950b-dea7a74d5f80/healing-potion).\n\n[fury-warrior](/ru/talents/fury-warrior?import=CgEASWsDSHNyPDXnbxuIhH3ZdDAAAAAAgGDjxMzmZmZmZmZMzMzMzMzDsMjxMjZzMzMAAQMW2GYBMBzwEYG2AmZYAAAmZYMLDjBjB)",
  "ru/demo-forever-road":
    "\n\n## Путевые заметки\n\n[Камень возвращения](/ru/library/items/9d3fc6c8-564c-4c2b-ab1a-e333fc7a5954/hearthstone) · [Лечебное зелье](/ru/library/items/f12ecbaf-3b82-4c80-950b-dea7a74d5f80/healing-potion)\n\n[Дун Морог](/ru/wow/map/27-dun-morogh?pin=24.9%2C37.2%2C%D0%93%D0%BD%D0%BE%D0%BC%D1%80%D0%B5%D0%B3%D0%B0%D0%BD&pin=53.7%2C52.7%2C%D0%9A%D0%B0%D1%80%D0%B0%D0%BD%D0%BE%D1%81%2C+%D0%94%D1%83%D0%BD+%D0%9C%D0%BE%D1%80%D0%BE%D0%B3&pin=37.9%2C42.9%2C%D0%9D%D0%BE%D0%B2%D1%8B%D0%B9+%D0%93%D0%BE%D1%80%D0%BE%D0%B4+%D0%9C%D0%B5%D1%85%D0%B0%D0%BD%D0%B8%D0%BA%D0%BE%D0%B2)",
  "ru/demo-wardrobe":
    "\n\n## Легендарное оружие для сравнения\n\n- [Громовая Ярость, благословенный клинок Искателя Ветра](/ru/library/items/d190d7eb-c2ac-4020-b9a7-1035619c7f81/thunderfury-blessed-blade-of-the-windseeker)\n- [Испепелитель](/ru/library/items/60125805-7524-41ed-b0cd-8cc4b3b1101f/ashbringer)\n- [Атиеш, великий посох Хранителя](/ru/library/items/c3254917-2bdd-4b9f-a675-724ab73814fb/atiesh-greatstaff-of-the-guardian)",
  "ru/demo-route":
    "\n\n## Входы на Чёрной горе\n\nСверьте название входа со списком под картой. Для тренировки прерываний отметьте в плане заклинание [Ледяная стрела](/ru/library/spells/5bd47e99-872c-41da-ae85-7f05570513ab/frostbolt).\n\n[Пылающие степи](/ru/wow/map/36-burning-steppes?pin=27.7%2C25.8%2C%D0%9D%D0%B8%D0%B6%D0%BD%D1%8F%D1%8F+%D1%87%D0%B0%D1%81%D1%82%D1%8C+%D0%BF%D0%B8%D0%BA%D0%B0+%D0%A7%D0%B5%D1%80%D0%BD%D0%BE%D0%B9+%D0%B3%D0%BE%D1%80%D1%8B&pin=27.2%2C23.3%2C%D0%92%D0%B5%D1%80%D1%85%D0%BD%D1%8F%D1%8F+%D1%87%D0%B0%D1%81%D1%82%D1%8C+%D0%BF%D0%B8%D0%BA%D0%B0+%D0%A7%D0%B5%D1%80%D0%BD%D0%BE%D0%B9+%D0%B3%D0%BE%D1%80%D1%8B&pin=27.5%2C27.8%2C%D0%9F%D0%B5%D1%89%D0%B5%D1%80%D1%8B+%D0%A7%D0%B5%D1%80%D0%BD%D0%BE%D0%B9+%D0%B3%D0%BE%D1%80%D1%8B)",
  "ru/demo-raid-review":
    "\n\n## Момент усиления\n\nСравните время начала опасной фазы с моментом применения одной из способностей.\n\n[Героизм](/ru/library/spells/179a7995-8c07-4e5a-a232-e251544e13b8/heroism) · [Жажда крови](/ru/library/spells/010054cb-8f6d-4961-b1f4-fce106a740c1/bloodlust)\n\n[Перевал Мертвого Ветра](/ru/wow/map/42-deadwind-pass?pin=46.4%2C70.7%2C%D0%92%D0%BE%D0%B7%D0%B2%D1%80%D0%B0%D1%89%D0%B5%D0%BD%D0%B8%D0%B5+%D0%B2+%D0%9A%D0%B0%D1%80%D0%B0%D0%B6%D0%B0%D0%BD)",
  "en/demo-holy-priest":
    "\n\n## Raid rehearsal\n\nHover over a name or tap the eye. Compare the spell cast time with the conditions for using the potion.\n\n[Divine Hymn](/library/spells/14df237d-71ae-475b-8005-d73de90fa20a/divine-hymn) · [Mana Potion](/library/items/4541edfb-2a61-4ed2-9ab4-f02efec4a27a/mana-potion)\n\nSwitch trees and select talents to read their descriptions. This sample illustrates how the calculator works.\n\n[holy-priest](/talents/holy-priest?import=CEQAR03Gt7xPmcDNOjs2Zlb3yyYAAAAAAAMzMmlxMjZGDzALzMzMAAAAGmlZYmZmhZMzAYmCgZWwQYMLDwYgFjZWA0MmZMGMDwMzMwA)\n\n## Where to meet\n\nStart near Stormwind. Select the second marker to meet in Goldshire and the third for practice at the logging camp.\n\n[Elwynn Forest](/wow/map/37-elwynn-forest?pin=30.1%2C38.9%2CStormwind%2C+Elwynn&pin=41.8%2C64.6%2CGoldshire%2C+Elwynn&pin=81.9%2C66.4%2CEastvale+Logging+Camp%2C+Elwynn)",
  "en/demo-eversong":
    "\n\n## Three stops in the woods\n\nBefore the walk, check the destination of your [Hearthstone](/library/items/9d3fc6c8-564c-4c2b-ab1a-e333fc7a5954/hearthstone). For a quick burst of speed, rogues can use [Sprint](/library/spells/0871b67a-3be9-4fe6-8016-c45285c2a9fc/sprint).\n\n[Eversong Woods](/wow/map/94-eversong-woods?pin=44.0%2C69.9%2CFairbreeze+Village%2C+Eversong+Woods&pin=46.3%2C46.9%2CFalconwing+Square%2C+Eversong+Woods&pin=34.4%2C22.6%2CSunstrider+Isle)",
  "en/demo-raid-notes":
    "\n\n## Example warrior assignment\n\nFirst interrupt — [Pummel](/library/spells/0120f262-c619-45a4-959f-0ebd1ec44702/pummel). Keep this in reserve — [Healing Potion](/library/items/f12ecbaf-3b82-4c80-950b-dea7a74d5f80/healing-potion).\n\n[fury-warrior](/talents/fury-warrior?import=CgEASWsDSHNyPDXnbxuIhH3ZdDAAAAAAgGDjxMzmZmZmZmZMzMzMzMzDsMjxMjZzMzMAAQMW2GYBMBzwEYG2AmZYAAAmZYMLDjBjB)",
  "en/demo-forever-road":
    "\n\n## Travel notes\n\n[Hearthstone](/library/items/9d3fc6c8-564c-4c2b-ab1a-e333fc7a5954/hearthstone) · [Healing Potion](/library/items/f12ecbaf-3b82-4c80-950b-dea7a74d5f80/healing-potion)\n\n[Dun Morogh](/wow/map/27-dun-morogh?pin=24.9%2C37.2%2CGnomeregan&pin=53.7%2C52.7%2CKharanos%2C+Dun+Morogh&pin=37.9%2C42.9%2CNew+Tinkertown)",
  "en/demo-wardrobe":
    "\n\n## Legendary weapons to compare\n\n- [Thunderfury, Blessed Blade of the Windseeker](/library/items/d190d7eb-c2ac-4020-b9a7-1035619c7f81/thunderfury-blessed-blade-of-the-windseeker)\n- [Ashbringer](/library/items/60125805-7524-41ed-b0cd-8cc4b3b1101f/ashbringer)\n- [Atiesh, Greatstaff of the Guardian](/library/items/c3254917-2bdd-4b9f-a675-724ab73814fb/atiesh-greatstaff-of-the-guardian)",
  "en/demo-route":
    "\n\n## Blackrock Mountain entrances\n\nMatch the entrance with the list below the map. To practise interrupts, mark this spell in your plan — [Frostbolt](/library/spells/5bd47e99-872c-41da-ae85-7f05570513ab/frostbolt).\n\n[Burning Steppes](/wow/map/36-burning-steppes?pin=27.7%2C25.8%2CLower+Blackrock+Spire&pin=27.2%2C23.3%2CUpper+Blackrock+Spire&pin=27.5%2C27.8%2CBlackrock+Caverns)",
  "en/demo-raid-review":
    "\n\n## Timing a raid buff\n\nCompare the start of the dangerous phase to the cast time of either ability.\n\n[Heroism](/library/spells/179a7995-8c07-4e5a-a232-e251544e13b8/heroism) · [Bloodlust](/library/spells/010054cb-8f6d-4961-b1f4-fce106a740c1/bloodlust)\n\n[Deadwind Pass](/wow/map/42-deadwind-pass?pin=46.4%2C70.7%2CReturn+to+Karazhan)",
};

const examples = [
  [
    "eversong",
    "prey-eversong-20261106",
    "/wow/map",
    [
      "Мир",
      "Вечная Песня без спешки",
      "Прогулка по лесу для тех, кто обычно пролетает его по прямой. Три остановки и маленькое задание для путешественника.",
      "## От ворот к деревьям\n\nНачните у выхода из Луносвета. Уберите интерфейс для первого снимка, а затем повернитесь в сторону леса. Выберите дерево, которое выделяется на горизонте. До него идите пешком.\n\n## Три кадра\n\n1. Найдите место, откуда видны и городские шпили, и кроны.\n2. Подойдите к воде и поймайте отражение.\n3. Вернитесь к воротам на закате и повторите первый снимок.\n\n> Попробуйте пройти обратно без мини-карты. Что помогло узнать дорогу?",
      "Карта Азерота",
    ],
    [
      "World",
      "A slow walk through Eversong",
      "Three stops for anyone who usually flies straight past the trees outside Silvermoon.",
      "## Leave the gate on foot\n\nTake a picture facing Silvermoon. Turn around and pick a tree on the horizon as your destination.\n\n## Three frames\n\n1. Frame the city spires between the branches.\n2. Find a reflection near the water.\n3. Return at sunset and repeat the first shot.\n\n> Try walking back without the minimap. Which landmark did you recognise first?",
      "Map of Azeroth",
    ],
  ],
  [
    "holy-priest",
    "talents-hall-20261106-768",
    "/talents/holy-priest",
    [
      "Гайды",
      "Жрец «Свет» в ключах: как сравнить два билда",
      "Сначала определяем, где группе не хватает лечения. Затем меняем один талант и повторяем маршрут.",
      "## Начните с конкретного момента\n\nВспомните последнюю сложную пачку. Урон прошёл сразу по всей группе или пришлось спасать одного игрока? Запишите, какие заклинания были доступны.\n\n## Проверка за два захода\n\n- Сохраните исходные таланты и подпишите билд названием подземелья.\n- Поменяйте **один** талант и заранее выберите момент для его применения.\n- После следующего захода сравните этот же отрезок.\n\nОбщий объём лечения зависит от полученного группой урона. Важнее понять, удалось ли пережить опасный момент.\n\n[Рейтинг жрецов «Свет»](/ru/wow/mythic-plus/leaderboard/holy-priest) поможет подобрать варианты для проверки.",
      "Калькулятор талантов",
    ],
    [
      "Guides",
      "Holy Priest in keys: comparing two builds",
      "Identify the pull that strains your healing, change one talent and try the same route again.",
      "## Pick a difficult moment\n\nDid the entire group lose health together, or did one player need saving? Note which spells were ready.\n\n## Test across two runs\n\n- Save the original build under the dungeon name.\n- Change **one** talent and decide when to use it.\n- Compare the same pull on the next run.\n\nHealing totals depend on incoming damage. Look at who survived and what cooldowns you still had.\n\nCheck the [Holy Priest leaderboard](/wow/mythic-plus/leaderboard/holy-priest) for ideas.",
      "Talent calculator",
    ],
  ],
  [
    "raid-notes",
    "raid-wow-optimized",
    "/wow/raids",
    [
      "Рейды",
      "Одна минута перед пулом",
      "Что сказать рейду перед первой попыткой, чтобы все запомнили свои задачи.",
      "## Назовите ориентир\n\nВстаньте у точки сбора и покажите, куда уходить с опасным эффектом. Вместо длинного рассказа дайте одно правило движения.\n\n## Распределите задачи\n\n- **Танки** договариваются о смене.\n- **Лекари** выбирают порядок защитных способностей.\n- **Бойцы** проверяют приоритетную цель.\n\nПосле попытки обсудите первый момент, когда план перестал работать. Измените одну команду и повторите.",
      "Атлас рейдов",
    ],
    [
      "Raids",
      "One minute before the pull",
      "A short briefing for a first attempt, with a clear job for each role.",
      "## Pick a landmark\n\nStand at the meeting point and show where to move with a dangerous effect. Give one movement rule.\n\n## Assign jobs\n\n- **Tanks** agree on swaps.\n- **Healers** plan defensive cooldowns.\n- **Damage dealers** check the priority target.\n\nAfter the first attempt, identify where the plan broke down. Change one call before trying again.",
      "Raid atlas",
    ],
  ],
  [
    "forever-road",
    "forever-old-road-20261111-768",
    "/wow/forever/dungeons",
    [
      "Forever",
      "Дорога в первое подземелье",
      "Небольшой список дел для группы, которая собирается в дорогу впервые.",
      "## Пока собираются пятеро\n\nУточните, откуда стартуют участники группы. Отметьте место встречи и выберите того, кто знает дорогу от него до входа.\n\n## Перед выходом\n\n1. Освободите место в сумках.\n2. Проверьте прочность экипировки.\n3. Сверьте задания и договоритесь о дополнительных боссах.\n\nОставьте время на обратную дорогу и сдачу заданий.",
      "Подземелья Forever",
    ],
    [
      "Forever",
      "The road to your first dungeon",
      "A packing list and a meeting plan for a group heading out together.",
      "## While the party forms\n\nCheck everyone’s starting point. Mark a meeting spot and choose someone who knows the way to the entrance.\n\n## Before leaving\n\n1. Clear bag space.\n2. Repair your gear.\n3. Compare quests and agree on optional bosses.\n\nAllow time to return and hand in quests.",
      "Forever dungeons",
    ],
  ],
  [
    "wardrobe",
    "transmog-wardrobe-20261106",
    "/library",
    [
      "Мир",
      "Гардероб из одной находки",
      "Как собрать цельный образ вокруг любимого наплечника, даже если у вас нет полного комплекта.",
      "## Выберите главную деталь\n\nВозьмите один заметный предмет и найдите в его текстуре два цвета. Один оставьте для крупных поверхностей, вторым подчеркните пояс или перчатки.\n\n## Сравните силуэт\n\nСделайте два снимка с одинакового расстояния, с плащом и без него. Посмотрите на персонажа со спины. Именно этот ракурс вы будете видеть чаще всего.",
      "Библиотека предметов",
    ],
    [
      "World",
      "A wardrobe built around one drop",
      "Turn a favourite shoulder piece into a coherent outfit without collecting an entire set.",
      "## Choose a focal point\n\nPick two colours from the texture of one memorable item. Use the first on large surfaces and the second on a belt or gloves.\n\n## Compare silhouettes\n\nTake two pictures from the same distance, with and without a cloak. Check the back view you see most often while playing.",
      "Item library",
    ],
  ],
  [
    "route",
    "dungeon",
    "/wow/mythic-plus/routes",
    [
      "Гайды",
      "Маршрут для незнакомой группы",
      "Где поставить паузу, как обозначить опасную пачку и что делать после случайного лишнего пула.",
      "## Три отметки на маршруте\n\nОтметьте первую большую пачку, место для восстановления маны и участок, где легко задеть патруль. Проговорите их до старта.\n\n## Если план изменился\n\nПосле случайного пула сверьте оставшийся маршрут. Назовите следующую цель и дождитесь подтверждения от лекаря.\n\n> Договоритесь об одном коротком сигнале для остановки.",
      "Маршруты Mythic+",
    ],
    [
      "Guides",
      "Planning a route for a pickup group",
      "Where to pause, which pull to call out and what to do if a patrol joins.",
      "## Mark three points\n\nIdentify the first large pull, a place to recover mana and a risky patrol. Mention all three before the start.\n\n## When the plan changes\n\nAfter an accidental pull, review the remaining path. Call the next target and check that the healer is ready.\n\n> Agree on one short call for stopping.",
      "Mythic+ routes",
    ],
  ],
  [
    "raid-review",
    "tier-lists-war-room-20261106",
    "/wow/raids",
    [
      "Рейды",
      "После вайпа: с чего начать разбор",
      "Восстанавливаем события за десять секунд до первой смерти и выбираем одну правку для следующего пула.",
      "## Найдите начало цепочки\n\nПосмотрите на позицию игрока, направление движения босса и доступные защитные способности. Первой ошибкой могло быть неверное перемещение за несколько секунд до получения урона.\n\n## Сформулируйте действие\n\nВместо «двигайтесь раньше» предложите конкретный сигнал. Например, **после первой волны собираемся у синей метки**.\n\nНа следующем пуле проверьте, все ли успели к метке.",
      "Журнал рейдов",
    ],
    [
      "Raids",
      "After a wipe: where to start",
      "Reconstruct the ten seconds before the first death and choose one adjustment for the next pull.",
      "## Find the start of the chain\n\nCheck positioning, boss movement and available defensives. The first mistake may have happened seconds before the damage landed.\n\n## Name an action\n\nReplace a vague movement call with a specific signal. For example, **stack on blue after the first wave**.\n\nOn the next pull check who reached the marker in time.",
      "Raid journal",
    ],
  ],
];
const db = new DatabaseSync(process.env.ARTICLE_DIR + "/articles.sqlite", {
  open: false,
});
db.open();
db.exec("PRAGMA busy_timeout=3000;BEGIN IMMEDIATE");
try {
  const add = db.prepare(
    "INSERT INTO posts(id,lang,slug,revision,draft,live,firstPublished) VALUES (?,?,?,1,?,?,?) ON CONFLICT(lang,slug) DO NOTHING",
  );
  let n = 0;
  for (const [i, [name, art, path, ru, en]] of examples.entries()) {
    for (const lang of ["ru", "en"]) {
      const [category, title, summary, text, link] = lang === "ru" ? ru : en;
      const slug = "demo-" + name;
      const fields = {
        title,
        summary,
        category,
        slug,
        body:
          text +
          "\n\n[" +
          link +
          "](" +
          (lang === "ru" ? "/ru" : "") +
          path +
          ")" +
          extras[lang + "/" + slug],
        author: lang === "ru" ? "Демо" : "Demo",
        cover: origin + "/assets/wow/loading/" + art + ".webp",
        seo: "",
        description: "",
      };
      const published = new Date(Date.now() - i * 1000).toISOString();
      n += add.run(
        randomUUID(),
        lang,
        slug,
        JSON.stringify(fields),
        JSON.stringify({ ...fields, lang, published, modified: published }),
        published,
      ).changes;
    }
  }
  db.exec("COMMIT");
  console.log("New examples", n);
} finally {
  if (db.isTransaction) db.exec("ROLLBACK");
  db.close();
}
