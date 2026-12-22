/** Blizzard's 12.1.5 announcement; overview only, no encounter strategy inferred.
 * The Russian names are those of the Russian client.
 * The scene is the original raid loading screen; the decorative kit is custom.
 */
export const kithixRaid = {
  slug: "the-unbinding-of-kithix" as const,
  names: { en: "The Unbinding of Kith’ix", ru: "Освобождение Кит’икса" },
  descriptions: {
    en: "Beneath the Venomous Abyss, Kith’ix breaks free of his ancient bonds. Stand with Lady Liadrin against the C’Thraxxi general in a single-boss raid.",
    ru: "Под Отравленной бездной Кит’икс освобождается от древних оков. Вместе с леди Лиадрин вам предстоит сразиться с генералом к’тракси в рейде на одного босса.",
  },
  location: { en: "Beneath the Venomous Abyss", ru: "Под Отравленной бездной" },
  artwork: "/assets/wow/raids/hub/stylized/scenes/kithix-loading-screen.webp",
  accent: "#d28a91",
  bosses: [{ slug: "kithix", anchor: "kithix", portrait: "/assets/wow/raids/kithix/kithix.webp", names: { en: "Kith’ix", ru: "Кит’икс" } }],
};
