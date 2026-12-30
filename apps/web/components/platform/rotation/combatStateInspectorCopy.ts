import { pluralRu } from "@gildra/atlas-ui/format";

/** Strings of CombatStateInspector.tsx in both languages. */
export const combatStateInspectorCopy = {
  en: {
    resourcesAt: (time: string) => `Resources at ${time}`,
    average: "Average",
    peak: "Peak",
    efficiency: "Efficiency",
    cooldowns: "Cooldowns",
    unitCd: "CD",
    unitS: "s",
    interval: "interval",
    singleUse: "single use",
    procsBuffs: "Procs and buffs",
    windows: (count: number) => count === 1 ? "window" : "windows",
  },
  ru: {
    resourcesAt: (time: string) => `Ресурсы на ${time}`,
    average: "Среднее",
    peak: "Пик",
    efficiency: "Эффективность",
    cooldowns: "Кулдауны",
    unitCd: "КД",
    unitS: "с",
    interval: "интервал",
    singleUse: "одно применение",
    procsBuffs: "Проки и баффы",
    windows: (count: number) => pluralRu(count, "окно", "окна", "окон"),
  },
};
