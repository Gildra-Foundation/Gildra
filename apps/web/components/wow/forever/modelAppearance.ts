// Display IDs belong to one catalogue. A raid can mix Classic and Retail actors.
export type Display = number | { retail: number };

export function modelThumbnail(display: Display) {
  const key = typeof display === "number" ? `classic-${display}` : `retail-${display.retail}`;
  return `/images/wow/forever/actors/${key}.webp`;
}

export function modelAppearance(displays: Display[], reference = true) {
  return {
    reference,
    variants: displays.map((display, index) => ({
      id: typeof display === "number" ? display : display.retail,
      live: typeof display !== "number",
      // The guide portrait represents the first form only.
      portrait: index ? modelThumbnail(display) : undefined,
    })),
  };
}
