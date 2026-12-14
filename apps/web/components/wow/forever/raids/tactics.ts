type Tactic = { ru: string; notes?: [string, string][]; client?: boolean };

// Each pair is a short callout for the same mechanic in English and Russian.
export const tactics: Record<string, Tactic> = {
  "Chillhowl": { ru: "Ледяной Вой", notes: [
    ["Leave five yards between players so the stalagmites hit only their targets.", "Держите дистанцию в пять метров, чтобы сталагмиты не задевали соседей."],
    ["After the squall, clear the impact zone and lead the boss along the edge of the ice.", "После шквала выйдите из зоны удара и ведите босса вдоль края льда."],
  ] },
  "Elder Tangleclaw": { ru: "Старейшина Криволап", notes: [
    ["Spread for Chain Lightning. Free trapped melee players before switching to totems.", "Рассредоточьтесь перед цепной молнией. Сначала освободите бойцов ближнего боя из водяной ловушки."],
    ["Focus fire and wind totems first. Save burst damage for the new wave at 30%.", "Первыми уничтожайте тотемы огня и ветра. Приберегите усиления для новой волны на 30% здоровья."],
  ] },
  "Khalith the Dreadspinner": { ru: "Калит Прядильщица Ужаса", notes: [
    ["Keep Arrax on a tank. Balance damage so the two spiders die together.", "Танк удерживает Арракса. Выровняйте здоровье пауков и добейте обоих одновременно."],
    ["Use mitigation for Dreadful Pierce and cleanse the poison promptly.", "Включайте защиту перед пронзающим ударом и сразу снимайте яд."],
  ] },
  "Well of Sorrow": { ru: "Колодец скорби", notes: [
    ["Frost resistance helps tanks survive Hydraulic Press.", "Сопротивление льду снижает урон по танку от гидравлического пресса."],
    ["When empowered, move eight yards away from allies and use your damage cooldowns.", "Получив усиление, отойдите на восемь метров от союзников и используйте способности на урон."],
  ] },
  "Amethrax": { ru: "Аметракс", notes: [
    ["Tank against the wall. Crystal Breaker resets threat, so the other tank must taunt immediately.", "Встаньте спиной к стене. После раскола кристалла угроза сбрасывается, второй танк сразу перехватывает босса."],
    ["Move everyone away from unstable amethysts as soon as they appear.", "Уводите группу от нестабильных аметистов сразу после их появления."],
  ] },
  "Del’lynar Songwood": { ru: "Дел’линар Песнь Леса" },
  "Ravus and Darlissa": { ru: "Равус и Дарлисса" },
  "Sonya Darkhallow": { ru: "Соня Даркхоллоу" },
  "Bandalar": { ru: "Бандалар", notes: [
    ["Face Wild Slash away from the group. Leave that sector clear for the tank.", "Разверните Бандалара лицом от рейда. В секторе удара должен стоять только танк."],
    ["Bring treants to the boss so area attacks hit every target.", "Подведите древней к боссу, чтобы атаки по площади задевали всех противников."],
  ] },
  "Ancient of Decay": { ru: "Древень гниения", notes: [
    ["Swap after one or two breaths. Each stack reduces the healing the tank receives.", "Меняйтесь после одного или двух выдохов. Каждый эффект уменьшает получаемое танком исцеление."],
    ["Watch the players with Mycosis and coordinate dispels before the next breath.", "Следите за здоровьем игроков с микозом и согласуйте снятие эффекта до следующего выдоха."],
  ] },
  "Time-Lost Battalion": { ru: "Затерянный во времени батальон", notes: [
    ["The free tank gathers reinforcements at the boss and takes the next commander.", "Свободный танк собирает подкрепление у босса и принимает следующего командира."],
    ["Keep Vaelorian moving during Chaos Brand. Clear a path before the cast.", "Во время клейма хаоса ведите Ваэлориана за собой. Заранее освободите путь танку."],
  ] },
  "Sylvestris Dusksong": { ru: "Сильвестрис Песнь Сумерек", notes: [
    ["Use a pillar to stop the knockback. The second tank taunts while Charged Shot is being cast.", "Встаньте спиной к колонне. Второй танк забирает босса во время подготовки заряженного выстрела."],
    ["Move the boss out of Rain of Arrows to keep melee in range.", "Уводите босса из дождя стрел, чтобы бойцы ближнего боя могли продолжать атаку."],
  ] },
  "Old Gloomlurker": { ru: "Старый Сумрачник", notes: [
    ["Start in the centre. Pull the boss away from the horror in the mist to prevent healing.", "Начните в центре. Отводите босса от чудовища из тумана, чтобы он не восстановил здоровье."],
    ["Have the second tank ready to take over for Mournful Blow.", "Перед скорбным ударом второй танк готовится перехватить босса."],
  ] },
  "Gharalis the Abyssal": { ru: "Гаралис Бездонный", notes: [
    ["Keep Gharalis near the water. His defeat gives the raid 30 seconds to attack Kathris.", "Держите Гаралиса у воды. После его гибели у рейда есть 30 секунд на атаку Катрис."],
    ["Save burst damage for Kathris. Repeat the cycle until she reaches 40% health.", "Берегите усиления для Катрис. Повторяйте цикл, пока у неё не останется 40% здоровья."],
  ] },
  "Kathris the Haunted": { ru: "Катрис Одержимая", notes: [
    ["Interrupt Shriek to prevent a raid-wide silence. Tanks swap after each Shrouding Bolt.", "Прерывайте визг, иначе весь рейд лишится возможности читать заклинания. Меняйте танка после каждой окутывающей стрелы."],
    ["Step away during Soul Tether. Run to the far edge if targeted by Soul Rip.", "Отойдите от Катрис во время связи душ. Если она вырывает вашу душу, бегите к дальнему краю площадки."],
  ] },
  "Anara Chillwind": { ru: "Анара Хладный Ветер", notes: [
    ["Move marked players to the agreed dispel point. Move together after Starfall.", "Игроки с меткой отходят в условленную точку для рассеивания. После звездопада сместитесь всем рейдом."],
    ["Swap tanks for Umbral Fire and move the affected tank away before dispelling.", "При теневом огне смените танка. Снимайте эффект, когда он отойдёт от рейда."],
  ] },
  "Elder Minderel": { ru: "Старейшина Миндерел", client: true, notes: [
    ["Crystallize increases fire damage taken. Time fire spells for the freeze.", "Кристаллизация повышает уязвимость к огню. Используйте огненные заклинания во время заморозки."],
  ] },
  "Tracker Stillwind": { ru: "Следопыт Тихий Ветер", client: true, notes: [
    ["Keep the frontal volley on the tank. Save defensive abilities for Enrage.", "Встаньте сбоку, чтобы под залп попал только танк. Приберегите защиту на время исступления."],
  ] },
  "Council of Thorns": { ru: "Совет шипов", client: true, notes: [
    ["Assign curse removal for Enfeeble and cleanse Bloom before the roots take hold.", "Назначьте игроков для снятия проклятия ослабления. Снимайте яд цветения до появления корней."],
  ] },
  "Nythus the Dreambound": { ru: "Нитус Скованный Сном", client: true, notes: [
    ["Unstable Dream boosts both damage dealt and damage taken. Plan healing for this window.", "Нестабильный сон увеличивает и наносимый, и получаемый урон. Подготовьте массовое исцеление к этому моменту."],
  ] },
  "The Wild King": { ru: "Дикий король", client: true, notes: [
    ["Switch to wild spirits as they spawn. Move out of their blast radius if one survives.", "Сразу переключайтесь на диких духов. Если дух выжил, отбегите из зоны взрыва."],
  ] },
  "Onyxia": { ru: "Ониксия", notes: [
    ["Ground · Face her north with the tank against the wall. Attack from the sides to avoid her breath and tail.", "На земле · Танк встаёт спиной к северной стене. Атакуйте с боков, чтобы не попасть под дыхание и удар хвоста."],
    ["Air · Gather whelps on both sides, clear them with area damage and watch the direction of Deep Breath.", "В воздухе · Соберите дракончиков с обеих сторон, уничтожьте их атаками по площади и следите за направлением глубокого дыхания."],
    ["Landing · Wait for the tank to regain threat. Prepare fear protection and stay clear of lava cracks.", "После посадки · Дайте танку набрать угрозу. Подготовьте защиту от страха и отойдите от трещин с лавой."],
  ] },
};
