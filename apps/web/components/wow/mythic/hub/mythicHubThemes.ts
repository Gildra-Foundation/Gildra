import type { CSSProperties } from "react";
import type { DungeonSlug } from "@/lib/data/wow/mythic/dungeonRoutes";
import { dungeonArtDirections } from "@/lib/wow/dungeonArtDirection";

/** Presentation copy follows the existing route goals and each published scene. */
export const mythicHubThemes: Record<DungeonSlug, { motif: string; description: { ru: string; en: string } }> = {
  "ruby-life-pools": { motif: "ruby", description: { ru: "Красные арки, мерцающая вода и золото драконьего святилища. Пройдите омуты, победите трёх боссов и завершите зачистку до конца таймера.", en: "Red arches, shimmering pools and the gold of a dragon sanctuary. Make your way through the pools, defeat three bosses and complete the run before time runs out." } },
  "altar-of-fangs": { motif: "fangs", description: { ru: "Древний камень, зелёный туман и клыки над ритуальными залами. Остановите мутации и сорвите последний ритуал Зул’джана в глубине алтаря.", en: "Ancient stone, green mist and fangs above the ritual halls. Halt the mutations and put an end to Zul’jan’s final ritual in the depths of the altar." } },
  "murder-row": { motif: "elven", description: { ru: "Золочёные арки Луносвета скрывают переулки в лиловом свете. Зачистите подпольный квартал и остановите ритуал Литиэль Пепельной Ярости.", en: "Silvermoon’s gilded arches give way to alleys washed in violet light. Clear the city’s underworld district and stop Lithiel Cinderfury’s ritual." } },
  "den-of-nalorakk": { motif: "frost", description: { ru: "Снег ложится на ступени древнего храма, а холод скрывает дорогу к лоа. Соберите припасы, переживите вечную зиму и докажите свою силу Налоракку.", en: "Snow settles on the ancient temple steps, and frost veils the way to the loa. Gather supplies, survive the eternal winter and prove your strength to Nalorakk." } },
  "the-blinding-vale": { motif: "bloom", description: { ru: "Золотой свет пробивается сквозь корни Харандара, и в воздухе кружится пыльца. Проложите путь через Светоцвет и очистите долину от искажённых хранителей.", en: "Golden light filters through Harandar’s roots as pollen drifts through the air. Find a path through the Lightbloom and cleanse the vale of its corrupted guardians." } },
  "voidscar-arena": { motif: "void", description: { ru: "Обсидиановые уступы нависают над ареной, залитой светом Бездны. Выберите усиление, одолейте чемпионов и справьтесь с гравитацией в финальном бою.", en: "Obsidian ledges overlook an arena bathed in the light of the Void. Choose your power, defeat the champions and master gravity in the final encounter." } },
  "kings-rest": { motif: "royal", description: { ru: "Золото, резной камень и тихое свечение королевских усыпальниц. Пройдите древние залы, уничтожьте тени Зула и бросьте вызов первому королю.", en: "Gold, carved stone and the quiet glow of royal tombs. Cross the ancient halls, destroy Zul’s shadows and challenge the first king." } },
  "temple-of-sethraliss": { motif: "serpent", description: { ru: "Бирюзовый свет скользит по песчанику и бронзовым змеям храма. Верните Око Сетралисс, очистите святилище и восстановите силы павшего аватара.", en: "Turquoise light plays across sandstone and the temple’s bronze serpents. Return the Eye of Sethraliss, cleanse the sanctuary and restore the fallen avatar’s strength." } },
};

export const mythicHubMaterialCopy = {
  ru: { source: "Гайд и механики", mdt: "Маршрут MDT" },
  en: { source: "Guide and mechanics", mdt: "MDT route" },
} as const;

/** The dungeon's accent for its card. */
export function mythicHubFrameLayout(slug: DungeonSlug): CSSProperties {
  return { "--hub-card-accent": dungeonArtDirections[slug].accent } as CSSProperties;
}
