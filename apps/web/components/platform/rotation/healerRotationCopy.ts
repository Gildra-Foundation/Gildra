import type { LogMode } from "@/lib/platform/rotation/healerLogModel";
import type { RotationLabLocale } from "./rotationLabCopy";

export const healerRotationCopy = {
  en: {
    modesLabel: "Content", modes: { raid: "Raid", "mythic-plus": "Mythic+" },
    opener: "Opener", casts: "Main spells", cooldowns: "Cooldowns", healing: "Healing",
    ability: "Ability", perMinute: "Per minute", castShare: "Share of casts", every: "Every", first: "First use", healingShare: "Share of healing",
    empty: "No combat logs yet",
  },
  ru: {
    modesLabel: "Режим", modes: { raid: "Рейд", "mythic-plus": "Mythic+" },
    opener: "Начало боя", casts: "Основные заклинания", cooldowns: "Сильные способности", healing: "Исцеление",
    ability: "Способность", perMinute: "В минуту", castShare: "Доля применений", every: "Раз в", first: "Первое", healingShare: "Доля исцеления",
    empty: "Пока нет журналов боёв",
  },
} satisfies Record<RotationLabLocale, { modes: Record<LogMode, string> } & Record<string, unknown>>;
