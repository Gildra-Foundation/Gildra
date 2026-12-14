import { foreverRaids } from "../instanceData";

export type RaidId = typeof foreverRaids[number]["id"];
export const raidPath = (slug: RaidId) => "/wow/forever/raids/" + slug;

export const approach = {
  "barrow-deeps": {
    zone: "Mount Hyjal", map: "mount-hyjal", gate: [70,62], flight: [55.1,82.5],
    en: ["Meet at the Tainted Foothills flight point. Follow the road up Mount Hyjal to the prison entrance halfway up the mountain. The other approaches lead through Winterspring and Blackmaw Hold.",
      "Agree on one entrance before travelling. Assign a poison dispeller for Khalith and pick a target caller for Tangleclaw’s totems."],
    ru: ["Соберитесь у распорядителя полётов в Осквернённых предгорьях. Поднимайтесь по дороге к тюрьме на склоне Хиджала. Другие пути ведут через Зимние Ключи и Крепость Черночревов.",
      "Заранее выберите общий вход. Назначьте игрока, который будет снимать яд у Калит, и того, кто будет отмечать тотемы старейшины."],
  },
  "hyjal-summit": {
    zone: "Mount Hyjal", map: "mount-hyjal", gate: [85,33], flight: [68.6,44.1],
    en: ["From Winterspring, take Darkwhisper Gorge to Mount Hyjal. From the Summit of Eternity flight point, head northeast toward Nordrassil.",
      "Start with Bandalar. After the guardian, the raid can split its progression across several paths. Agree on a wing and assign tanks to the treants before pulling."],
    ru: ["Из Зимних Ключей пройдите через Теснину Зловещего Шёпота на Хиджал. От точки перелёта на Вершине Вечности двигайтесь на северо-восток к Нордрассилу.",
      "Начните с Бандалара. После победы над стражем откроется несколько путей. Выберите крыло и заранее назначьте танков для древней."],
  },
  "onyxias-lair": {
    zone: "Dustwallow Marsh", map: "dustwallow-marsh", gate: [52.9,78.2], flight: [67.5,51.2],
    en: ["The cave lies in the Wyrmbog. Ride southwest from Theramore or southeast from Brackenwall Village in Dustwallow Marsh.",
      "Bring the Drakefire Amulet from your faction’s quest chain. Keep it in your bags. Prepare fire resistance and assign a group to each side for the whelps."],
    ru: ["Пещера находится в Змеиных топях. Из Терамора двигайтесь на юго-запад, из деревни Гиблотопь — на юго-восток.",
      "Пройдите цепочку заданий своей фракции и положите амулет Пламени дракона в сумку. Подготовьте сопротивление огню и назначьте по группе с каждой стороны для дракончиков."],
  },
} as const;
