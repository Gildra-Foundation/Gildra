import type { Lang } from "@/lib/i18n-paths";

// Wayfinding follows the public route. Pull boundaries are conservative recommendations,
// not fixed spawn coordinates or claims about a mandatory boss order.
export const approaches: Record<string, Record<Lang, [string, string]>> = {
  "Khalith the Dreadspinner": {
    ru: ["На карте путь начинается у юго-западного входа из Зимних Ключей. Идите на север через Мерцающую пещеру, мимо подъёма к Колодцу скорби. В Грибном лесу сверните на восток и спуститесь по извилистой тропе в круглое гнездо.",
      "Оставьте рейд за последним поворотом. Танк стреляет в ближайшую группу пауков и отходит за угол. Первой убейте прядильщицу Deepfrost Webspinner из-за ядовитых брызг. Второй танк держит матриарха боком к группе. После её рывка снимите яд. Не начинайте бой с боссом, пока не освободили круг для погони."],
    en: ["This route starts at the southwest Winterspring entrance. Head north through the Shimmering Cavern, past the climb to the Well. Turn east in the Fungi Forest and follow the winding descent into the round nest.",
      "Leave the raid behind the last bend. Shoot the closest spider group and step out of sight. Focus the Deepfrost Webspinner to stop repeated Poison Sprays. The second tank holds the Matriarch away from the stack. Cleanse after her charge. Clear the entire kite lane before engaging the pair."],
  },
  "Amethrax": {
    ru: ["Выйдите из гнезда по той же тропе. Держитесь верхней дороги на восток до большого зала над тюрьмой. Внизу видны ворота, но проход к боссу идёт поверху.",
      "По одной группе вытягивайте противников с края зала в уже пустой коридор. Если среди них есть громила Deepscar Brute, разверните его в стену. Второй танк стоит сбоку, чтобы не получить рассекающий удар. Перед пулом освободите два соседних участка стены для смены позиции после выброса кристаллов."],
    en: ["Backtrack out of the nest. Stay on the high eastern path into the great hall above the prison. The gate below is on a different level.",
      "Bring one group at a time from the lip of the hall into the cleared passage. Face any Deepscar Brute into the wall. The spare tank stays on the flank to avoid Cleave. Clear two adjacent stretches of wall so both tanks can move the boss after crystal expulsions."],
  },
  "Chillhowl": {
    ru: ["Из верхнего зала вернитесь через северный проход. Не прыгайте с балкона. Ледяной Вой стоит в центре Мерцающей пещеры у широкой лестницы к вратам.",
      "Вендиго вытяните дальним ударом на ровную площадку, подальше от лестницы. Танк принимает морозное дыхание лицом к стене, бойцы заходят с боков. Если подошёл охотник, второй танк подхватывает его до того, как кровотечение ляжет на лекаря. Очистите путь отхода от босса минимум на 20 м."],
    en: ["Take the northern passage back down from the upper hall. Do not drop from the balcony. Chillhowl stands by the broad prison stairs in the middle of the Shimmering Cavern.",
      "Pull a Wendigo back onto level ground away from the steps. Face its Frost Breath into the wall. If a Hunter joins, the spare tank catches it before Rend Flesh lands on a healer. Clear a retreat lane at least 20 yards long for the boss."],
  },
  "Elder Tangleclaw": {
    ru: ["От лестницы к тюрьме идите на юг в берлогу Черночревов, затем поверните на восток в логово провидца. Из Крепости Черночревов можно начать с этого крыла.",
      "Остановите группу на широком месте до входа в зал. Дождитесь, пока ближайший патруль отойдёт от следующей группы, и выманите его назад. Громилу держите спиной к рейду, охотника добейте первым. Дождитесь окончания топота и восстановления здоровья танка. В зале освободите обе стороны для переключения на тотемы."],
    en: ["Head south from the prison stairs into Blackmaw Den, then turn east into the Lair of the Seer. Groups entering from Blackmaw Hold can start in this wing.",
      "Stop at the wider section before the doorway. Wait for separation from the next group and bring any patrol back. Point the Brute away and kill the Hunter first. Wait out War Stomp and top the tank before advancing. Clear both flanks of the room for totem swaps."],
  },
  "Well of Sorrow": {
    ru: ["Вернитесь через центр к Грибному лесу. Колодец виден на юго-западном возвышении, но подъём начинается с севера. Если вошли с Хиджала, можно начать здесь.",
      "Сначала зачистите низ подъёма. Танк по одному паку спускает противников к рейду, чтобы лекари видели его за перегибом. Только после этого поднимитесь все вместе. Освободите края площадки для усиленных игроков и оставьте проход для второго танка со слезами."],
    en: ["Return through the central cave to the Fungi Forest. The Well is on the southwestern rise, accessible from the north. Groups entering from Mount Hyjal can start here.",
      "Clear the foot of the incline first. Pull one pack down at a time to keep the tank in healer sight over the crest. Move up together. Clear the rim for empowered players and leave a path for the tank bringing Tears."],
  },
  "Ravus and Darlissa": {
    ru: ["Спуститесь по широкой лестнице у Ледяного Воя к вратам Вор’данаара. Для прохода нужна брошь Стражей. Назначьте одного сборщика до первого убийства, поскольку осколки привязываются при получении.",
      "Соберите на одном персонаже осколки пяти внешних боссов. Объедините их и начните задание с самоцвета. Сдайте его Тере в лагере Стражей в Зимних Ключах (52,8 · 40,4). Для боя с парой пока нет подтверждённого порядка целей."],
    en: ["Descend the broad stairs near Chillhowl to the Vord’anaar gate. The Brooch of the Wardens opens it. Designate one collector before the first kill because the shards bind on pickup.",
      "Collect a shard from each outer boss on one character. Combine them and start the quest from the gemstone. Turn it in to Thera in the Watchers camp in Winterspring (52.8, 40.4). Target order for the pair remains unverified."],
  },
  "Del’lynar Songwood": {
    ru: ["Встреча за вратами Вор’данаара. Для изготовления ключа сборщику нужна репутация «Уважение» у Стражей. До «Дружелюбия» выгодно зачищать обычных противников.",
      "Приберегите нетронутую статуэтку совы для сдачи после «Дружелюбия». Дальше репутацию дают боссы. Не считайте номер в списке порядком боя за дверью. По маршруту к Дел’линару пока нет подтверждённых логов."],
    en: ["This encounter is behind the Vord’anaar gate. The key holder needs Honored with The Watchers. Clear ordinary enemies for reputation until Friendly.",
      "Save the Unsullied Owl Statuette turn-in until Friendly. Bosses continue to grant reputation. The roster number is not a verified kill order beyond the door. No confirmed pull route to Del’lynar is available."],
  },
  "Sonya Darkhallow": {
    ru: ["Соня находится в закрытой части тюрьмы. После «Уважения» купите у Неланны в лагере Стражей филигрань за 200 золотых для продолжения задания.",
      "Подготовьте два арканитовых слитка и одну великую вечную субстанцию. Вернитесь с материалами к Тере, затем с брошью к воротам. После победы воскресите Соню, чтобы открыть дополнительный бой с Умбринотом (Umbrinoth). Для прохождения восьми основных боссов этот бой не требуется."],
    en: ["Sonya is in the sealed prison. At Honored buy the Intricate Filigree for 200 gold from Nelanna in the Watchers camp to advance the quest.",
      "Bring two Arcanite Bars and one Greater Eternal Essence to Thera, then return to the gate with the brooch. After defeating Sonya, resurrect her to unlock Umbrinoth. This optional fight is separate from the eight main encounters."],
  },
  "Bandalar": {
    ru: ["От западных ворот выйдите к круглой площадке. Бандалар открывает развилку. Здесь маршрут сначала ведёт на восток, затем к северному озеру и в южные горы. Крылья можно менять местами.",
      "Соберите рейд перед воротами и вытяните к ним ближайшую группу. Не забегайте сразу на платформу. После зачистки отметьте край для меток и место сбора древней за спиной стража. Босса начинает основной танк, второй остаётся между рейдом и лекарями."],
    en: ["Approach the circular platform from the western gate. Bandalar unlocks the junction. This route goes east, then north to the lake, then south into the peaks. The wings can be reordered.",
      "Wait inside the gate and bring the closest group back to it. Do not rush the platform. Mark the outside for debuffs and a treant stack behind the guardian. The main tank engages first while the spare tank stands between the raid and healers."],
  },
  "Ancient of Decay": {
    ru: ["С площадки Бандалара идите на восток по дорожке между руинами. Первый ориентир — открытая площадь перед рекой.",
      "Пулите из-за угла руин. Отметьте ближайшего заклинателя, прервите первое чтение и спрячьтесь за стеной, чтобы он подошёл. Второй танк перехватывает тех, кто сорвался на лечение. Не начинайте бой, пока не очистили дугу вдоль площади для грибов."],
    en: ["Take the east path between the ruins from Bandalar. Stop at the open square before the river.",
      "Pull from a corner of the ruins. Mark the nearest caster, interrupt and break sight to draw it in. The second tank intercepts anything chasing healers. Clear an arc along the square for mushroom movement before engaging the Ancient."],
  },
  "Time-Lost Battalion": {
    ru: ["После площади переплывите реку через пролом в каменном кольце. Поднимитесь по короткому склону во двор с круговой дорогой.",
      "Не затягивайте врагов в воду. Дайте последнему лекарю выйти на берег, затем стрелой выманите ближайшую группу к подножию склона. Зачистите край двора в одну сторону и оставьте свободной середину для уклонения от валунов."],
    en: ["Swim through the break in the stone ring. Take the short incline into the walled courtyard with a circular road.",
      "Keep combat out of the water. Let the last healer reach shore, then pull the closest group down the slope. Clear one side of the courtyard at a time and leave the middle open for boulder dodges."],
  },
  "Sylvestris Dusksong": {
    ru: ["Выходите из двора на север и обогните стену до дальней восточной площадки. Линия к боссу через надвратное здание не совпадает с проходом по земле.",
      "Оставьте группу у внешнего угла. Танк выходит за ближайшим паком и возвращается за стену. Когда все противники подойдут, дайте урон по площади. Заранее найдите колонну для отбрасывания и расчистите путь от неё в обе стороны."],
    en: ["Exit the courtyard to the north. Follow the outside wall to the far eastern platform rather than cutting through the gatehouse.",
      "Hold the raid at the outer corner. The tank tags the nearest pack and returns behind the wall. Wait for the whole group to arrive before using area damage. Find a pillar for knockbacks and clear an escape lane on each side."],
  },
  "Old Gloomlurker": {
    ru: ["Вернитесь к Бандалару и сверните на север. Спуститесь к озеру. После боя ищите спуск в Подземную рощу к юго-востоку от воды.",
      "Разберите берег по одной группе, вытягивая патрули обратно на сушу. Не заходите глубже ради добивания одиночной цели. Перед боссом стяните рейд в радиус лечения и освободите две точки, между которыми танк сможет уводить босса от ужаса."],
    en: ["Return to Bandalar and take the northern path down to the lake. After the fight look southeast of the lake for the descent into the Undergrove.",
      "Work along the shore one group at a time, bringing patrols back onto dry land. Do not chase stragglers deeper. Stack in healing range and clear two tank positions so the boss can be moved away from each Horror."],
  },
  "Gharalis the Abyssal": {
    ru: ["Переключите карту на Подземную рощу. После спуска через шахту соберитесь у северо-западного края затопленной пещеры. Цель — круглый островок над водой.",
      "Дождитесь выхода обоих танков и лекарей. Подтяните ближайших врагов на сухую кромку, не цепляя середину. Переведите группу на остров только после зачистки. Отметьте место для кислоты, чтобы она не перекрыла выход из воды."],
    en: ["Switch to the Undergrove floor. Regroup at the northwest edge of the flooded chamber after descending the shaft. Look for the round island above the water.",
      "Wait for both tanks and healers. Pull nearby enemies onto the dry lip without touching the centre. Cross to the platform together after the coast is clear. Reserve an acid drop spot away from the exit from the water."],
  },
  "Kathris the Haunted": {
    ru: ["От острова двигайтесь на юго-восток по узким пещерам до погребального зала. На обратном пути выйдите к шахте через затопленную пещеру.",
      "Перед каждым поворотом оставляйте лекарей на прямом участке, а танк возвращает к ним одну группу. Берегите массовые оглушения к переходу на боссе. Расчистите боковые дорожки, чтобы игроки с разрывом души не бежали навстречу друг другу."],
    en: ["Follow the narrow caves southeast from the island into the Burial Chamber. Return through the flooded cavern to the shaft afterwards.",
      "Keep healers on a straight stretch before each corner. Have the tank bring one group back into their sight. Save area stuns for intermissions. Clear the sides so Soul Rip targets can run apart."],
  },
  "Anara Chillwind": {
    ru: ["Вернитесь к центральной площадке на верхнем уровне. Выберите южную тропу и идите до круглого помоста в мелком озере.",
      "Пулы с ближнего берега принимайте на тропе. Не переходите воду, пока противники на вашей стороне живы. На помосте расчистите наружное кольцо целиком. Оно понадобится отмеченным игрокам, иначе при рассеивании звёзды останутся среди рейда."],
    en: ["Return to the central platform on the surface. Follow the southern trail to a circular platform in a shallow pool.",
      "Pull the near shore back onto the trail. Clear your side before crossing. Free the outer ring for marked players or dispels will leave stars in the group."],
  },
  "Elder Minderel": {
    ru: ["Идите по трём мостам к ледяному полю южнее озера. Последний отрезок вдоль восточного берега на карте приблизительный.",
      "Снежного великана вытягивайте на ближнюю сторону моста. Не берите второго одновременно. До залпа поднимите здоровье рейда, после ледяной вспышки освободите танка и отойдите от следующего пака. На островке найдите дружественного древня Ала’ро до начала боя."],
    en: ["Cross three bridges toward the ice field south of the lake. The final leg along the eastern shore is approximate.",
      "Pull a Snow Giant to your end of the bridge. Never combine two volleys. Top the raid before Frostbolt Volley, clear roots from the tank after Frost Nova and stay clear of the next pack. Locate the friendly ancient Ala’ro before engaging."],
  },
  "Tracker Stillwind": {
    ru: ["С ледяного поля поднимайтесь по серпантину на юго-западное плато. Соберите рейд у последнего изгиба перед открытым снегом.",
      "Сначала вытяните вниз противников с поворота. Убейте великана отдельно, если он стоит у подъёма. Не начинайте бой на склоне. Лекари должны видеть танка, а за спиной у рейда нужен запас места для отхода от ловушек."],
    en: ["Take the winding climb southwest from the ice field. Regroup at the last bend before the open snow.",
      "Bring enemies on the bend downhill first. Isolate any giant by the slope. Start the boss on level ground with the tank in clear sight of healers and room behind the group to leave traps."],
  },
  "Council of Thorns": {
    ru: ["После трёх крыльев вернитесь на площадку Бандалара. Спуститесь под неё по рампе и на уровне Корневого шпиля пройдите на запад в Изумрудный предзал.",
      "Зачистите коридор до порога. Не задевайте одного советника случайной атакой. Раздайте цели танкам, назначьте основное и запасное прерывание на Мейв. По отсчёту танки одновременно разводят цели, оставляя проход между группами."],
    en: ["After the three wings, return to Bandalar. Take the ramp under the platform and follow the Rootspire corridor west into the Emerald Antechamber.",
      "Clear the passage up to the threshold. Avoid tagging an isolated councillor. Assign tanks and two interrupters to cover Mave. On a countdown, separate the targets together and leave a lane between groups."],
  },
  "Nythus the Dreambound": {
    ru: ["Пройдите в дальнюю западную часть предзала. Босс стоит уступом ниже Совета. Проверьте, что все спустились с верхней кромки.",
      "Если на уступе остались противники, вытяните их к месту спуска. Только после зачистки расставьте дальников дугой с промежутками. Слишком широкая расстановка мешает быстро разбить путы, слишком плотная усиливает молнию."],
    en: ["Continue to the far west end of the antechamber, one ledge below the Council. Check that nobody remains on the upper lip.",
      "Pull any remaining enemies back to the descent. Fan ranged players out with gaps once it is clear. Leave enough distance to limit lightning jumps but stay close enough to free allies from brambles."],
  },
  "The Wild King": {
    ru: ["Откройте карту Пика сновидений. Финальная площадка отделена от Корневого шпиля. Способ перехода после Нитуса по доступным данным не подтверждён, поэтому линия между уровнями не проведена.",
      "Дождитесь всех на площадке. Отметьте центр для танков и внешнюю дугу для дальников. До пула назначьте группу на диких духов и того, кто будет объявлять смену танков. Не ведите босса по внешнему краю, где игроки будут уводить духов."],
    en: ["Open Dreambound Pinnacle. This arena is separate from the Rootspire. The transition after Nythus is unverified, so no connecting line is drawn.",
      "Wait for everyone on the platform. Mark the centre for tanks and an outer arc for ranged. Assign spirit damage and a tank-swap caller before pulling. Keep the outside clear for fixated players."],
  },
  "Onyxia": {
    ru: ["Вход на северо-западе. Следуйте по изгибам тоннеля на юг и затем поверните на север к драконице. Справа и слева в зале находятся кладки яиц.",
      "Стражей Ониксии разбирайте по одному. Танк стреляет с поворота и отводит стража к предыдущему изгибу лицом от рейда. Лекари стоят на пределе дальности. Ближний бой ждёт первую огненную вспышку, затем заходит сбоку. Зачистите тоннель полностью и заведите всех за порог до пула."],
    en: ["Enter in the northwest. Follow the bends south, then turn north toward Onyxia. Egg chambers line both sides of the room.",
      "Take one Onyxian Warder at a time. Tag from the bend and pull back to the previous corner, facing away from the raid. Healers stay at range. Melee wait for the first Fire Nova and enter from the side. Clear the tunnel and bring everyone across the threshold before pulling."],
  },
};
