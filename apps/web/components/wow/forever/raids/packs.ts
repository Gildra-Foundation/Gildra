import type { Display } from "../modelAppearance";
import type { Lang } from "@/lib/i18n-paths";
import type { RaidId } from "./raidInfo";

type Pack = Record<Lang, [name: string, pull: string, priority: string]> & { displays: Display[] };

// Conditional advice by enemy type. Do not assign fixed spawn positions to these packs.
export const packs: Record<RaidId, Pack[]> = {
  "barrow-deeps": [
    {
      displays: [520, 1091],
      ru: ["Пауки · прядильщица и матриарх", "За поворотом дождитесь прядильщицу, затем разойдитесь больше чем на десять метров. Второй танк забирает матриарха и не ведёт его вслед за жертвой рывка.", "Убейте прядильщицу первой, чтобы прекратить ядовитые брызги. После рывка матриарха проверьте яд на цели и соседях. До снятия яда следующий пак не берите."],
      en: ["Deepfrost Webspinner and Matriarch", "Wait for the Webspinner around the corner, then spread over ten yards apart. Have the second tank hold the Matriarch without chasing the charge target.", "Focus the Webspinner to stop Poison Spray. After a charge check the target and nearby players for poison. Cleanse before moving on."],
    },
    {
      displays: [927, 1076],
      ru: ["Провидец, громила и вендиго", "Выманите провидца за угол и отметьте его первой целью. Второй танк отворачивает громилу и вендиго к стене. Лекари держатся за пределами топота, иначе потеряют пять секунд лечения.", "Сбивайте провидцу восстановление здоровья. Пока он жив, группа бьёт быстрее. Громила задевает до трёх целей и добивает при 20% здоровья. Держите танка выше этого порога с запасом."],
      en: ["Deepscar Seer, Brute and Wendigo", "Break line of sight to bring the Seer in. Mark it first. The second tank faces the Brute and Wendigo into a wall. Healers stand clear of the five-second War Stomp stun.", "Interrupt Regrowth. The Seer also hastes the group. The Brute cleaves three targets and can execute below or at 20% health, so keep a generous buffer on the tank."],
    },
    {
      displays: [1010, 6746],
      ru: ["Фурболги · шаман, тотемист и медведь", "Остановите шамана прерыванием и отведите к танку. Медведя забирает второй танк. Не объединяйте группы, иначе ускорение фурболгов совпадёт с нарастающими ударами медведя.", "Одного бойца оставьте на прерывании волны исцеления. Остальные сразу ломают исцеляющий идол и огненный тотем, затем убивают шамана. При росте урона смените танка медведя."],
      en: ["Blackmaw Shaman, Totemic and Ursa", "Interrupt the Shaman to draw it in. Give the Ursa to a separate tank. Avoid double pulls because melee haste compounds the Ursa’s escalating hits.", "Keep one player interrupting Healing Wave. Everyone else breaks Healing Ward and Fire Nova Totem immediately, then finishes the Shaman. Swap the Ursa off its tank as damage builds."],
    },
    {
      displays: [1693],
      ru: ["Грибное поганище", "Дождитесь, пока патруль отойдёт. Вытяните поганище отдельно, подальше от остальных врагов, которых оно лечит спорами. До контакта полностью вылечите танка.", "Танк включает защиту заранее. Вблизи поганища лечение не проходит даже на танка. Дальний бой сразу отдаёт усиления, остальные держатся вне ауры. Если защита кончается, смените танка и отведите первого под лечение."],
      en: ["Fungal Abomination", "Wait for patrols to leave. Isolate the abomination so its spores cannot heal other enemies. Top the tank before contact.", "Use mitigation before entering the aura. Even the tank cannot receive healing in it. Ranged use burst immediately while others stay clear. If mitigation runs out, swap and move the first tank outside for heals."],
    },
  ],
  "hyjal-summit": [
    {
      displays: [1461],
      ru: ["Древень со стальной корой", "Вытяните на край поляны. Танк стоит один у ствола, остальные держатся за пределами удара по земле. Назначьте мага или чернокнижника на огонь.", "Огнём ослабьте кору, которая поглощает урон. Затем подключается весь рейд. На «Разбивание» ближний бой отходит, возвращается только после удара."],
      en: ["Steelbark Ancient", "Pull to the edge of the clearing. Only the tank stands at the trunk. Assign a mage or warlock to open with fire.", "Strip the protective bark with fire before committing raid cooldowns. Melee step out for Smash and return after the hit."],
    },
    {
      displays: [4211, 2281],
      ru: ["Друид-медведь", "Разведите патрули по времени. Заберите друида на зачищенную площадку отдельно и оставьте второго танка свободным для перехвата.", "При превращении следите за рёвом или берсерком. Рёв удваивает скорость атак на 30 секунд. Начните с личной защиты, затем попросите внешнюю. Не начинайте следующий пул во время усиления."],
      en: ["Druid of the Claw", "Wait for patrols to separate. Pull the druid onto cleared ground alone and leave a second tank available to take over.", "On the bear shift watch for Roar or Berserk. Roar doubles attack speed for 30 seconds. Chain personal and external protection. Do not start another pull during the buff."],
    },
    {
      displays: [480],
      ru: ["Подземная роща · противники в тумане", "Встаньте перед изгибом прохода. Танк выводит врагов из-за угла к лекарям. Сначала найдите источник тумана и отметьте его.", "Убейте его первым. Туман скрывает игроков от лекарей, пока по группе проходит залп тьмы. Если танк пропал из виду, он отходит по зачищенному пути к рейду."],
      en: ["Undergrove · Seeping Wretch", "Wait on the near side of a bend. Bring enemies back into healer sight. Identify and mark the Wretch creating the mist.", "Kill it first. The mist obscures players while Shadow Bolt Volley hits the group. If healers lose the tank, retreat along the cleared path toward the raid."],
    },
    {
      displays: [{ retail: 40543 }],
      ru: ["Подземная роща · разоритель", "Подтяните разорителя к группе на прямом участке прохода. Если рядом источник тумана, сначала уберите его. Лекари заранее делят группы для наблюдения за «Гниющим туманом».", "Отметьте всех поражённых гнилью. Урон от тьмы продолжается до минуты, в том числе после смерти врага. Перед следующим пулом проверьте здоровье этих игроков и запас маны."],
      en: ["Undergrove · Mistborn Ravager", "Pull the Ravager back on a straight stretch. Clear any mist source first. Divide Mistrot coverage between healers by group.", "Track every affected player. Shadow damage can persist for a minute, even after the kill. Check their health and healer mana before the next pull."],
    },
    {
      displays: [6209],
      ru: ["Южные вершины · снежный великан", "Дождитесь, пока великан отойдёт от соседей. Выстрелом отведите его на свой берег. Лекари остаются на расстоянии от ледяной вспышки, второй великан должен остаться на месте.", "Залп бьёт до десяти игроков и замедляет на четыре секунды. Не начинайте переход во время залпа. После вспышки освободите обездвиженных лекарей, затем танка и только потом двигайтесь."],
      en: ["Southern Peaks · Snow Giant", "Wait for the giant to separate. Tag it from range and bring it to your bank. Healers stay outside Frost Nova range. Leave the second giant alone.", "Volley hits up to ten players and slows them for four seconds. Hold the crossing during the cast. After Nova free rooted healers, then the tank, before moving on."],
    },
  ],
  "onyxias-lair": [
    {
      displays: [12649],
      ru: ["Стражи в тоннеле и нижней пещере", "Проверьте две пары стражей, одну на середине пути, другую ниже. Вытягивайте по одному. Если пришли оба, второй танк отводит своего в сторону. Лекари и дальний бой стоят дальше 20 метров от обоих.", "Снимайте огненный хлыст, он снижает сопротивление огню. При пробитии брони танк теряет 75% брони на 20 секунд. Включите защиту и дождитесь восстановления брони перед следующей целью."],
      en: ["Warders in the tunnel and lower cave", "Check for two pairs, one halfway down and one below. Pull singly. If both come, separate them with the second tank. Keep healers and ranged over 20 yards from both.", "Dispel Flame Lash to restore fire resistance. Pierce Armor removes 75% armour for 20 seconds. Use mitigation and let armour recover before engaging the next target."],
    },
    {
      displays: [387],
      ru: ["Дракончики у боковых кладок", "Проходите по центру между кладками. Поставьте по метке у выхода из каждого гнезда. Не заходите внутрь даже за одним дракончиком, приближение к яйцам вызывает новых.", "Танки подбирают дракончиков на выходах. После захвата бейте по площади. Если дракончик сел на лекаря, лекарь приводит его к танку вдоль свободной стороны, подальше от яиц."],
      en: ["Whelps at the side nests", "Walk between the nests. Mark the mouth of each one. Do not chase a stray whelp inside because proximity hatches more eggs.", "Catch whelps at the exits before using area damage. A healer with aggro should bring the whelp to the tank along the clear side, away from eggs."],
    },
  ],
};
