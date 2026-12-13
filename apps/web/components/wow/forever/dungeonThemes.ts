import type { CSSProperties } from "react";
import type routes from "./map/routes.json";

type Weather = "rain" | "mist" | "snow" | "pollen" | "void" | "souls" | "sand" | "embers" | "bubbles" | "sparks";
type Cut = "arch" | "step" | "thorn" | "wing" | "spire" | "wave" | "shield";

function theme(accent: string, metal: string, cut: Cut, weather: Weather, drift: number, speed: number) {
  return { accent, metal, cut, weather, drift, speed };
}

const themes = {
  "hall-of-thanes": theme("#72beff", "#ebbc70", "step", "snow", 28, 12),
  "city-of-dalaran": theme("#d6a1ff", "#ffda98", "wing", "void", -32, 16),
  "ruins-of-lordaeron": theme("#8eb2e8", "#dbd8cb", "shield", "souls", 16, 23),
  "excavation-site": theme("#ffb85b", "#dfb180", "arch", "sand", 125, 17),
  "alcaz-prison": theme("#85c7d8", "#c8d1d2", "step", "rain", -61, 3),
  "blackmaw-hold": theme("#95d48c", "#e7b687", "thorn", "mist", 85, 29),
  "kroldok-stronghold": theme("#ff8c73", "#c5b39a", "spire", "sparks", -69, 8),
  "shapers-terrace": theme("#81ead6", "#f7d58c", "step", "pollen", 40, 24),
  "the-drowned-city": theme("#69e4e6", "#f1d4a9", "wave", "bubbles", 23, 18),
  "blackfathom-deeps": theme("#9f9bff", "#90cdda", "wave", "bubbles", -40, 25),
  "sunken-temple": theme("#6fd5a0", "#dec57e", "step", "mist", -63, 23),
  "wailing-caverns": theme("#91e884", "#acd7b1", "wave", "pollen", -52, 18),
  "blackrock-depths": theme("#ffb35a", "#e6a56c", "step", "sparks", 27, 6),
  "blackrock-spire": theme("#ff7868", "#bcb2ac", "wing", "embers", -39, 13),
  "ragefire-chasm": theme("#ff793d", "#ebb178", "thorn", "embers", 57, 8),
  "the-deadmines": theme("#f89877", "#d0b38b", "shield", "sparks", 53, 12),
  "dire-maul": theme("#acdf91", "#f3db9f", "wing", "pollen", 79, 19),
  "gnomeregan": theme("#70dafa", "#f7b466", "step", "sparks", -17, 5),
  "maraudon": theme("#e2a8ff", "#e3cce4", "arch", "pollen", -31, 14),
  "razorfen-downs": theme("#b2d578", "#dfc8a9", "thorn", "souls", -28, 14),
  "razorfen-kraul": theme("#e69863", "#e2cfad", "thorn", "sand", -110, 21),
  "scarlet-monastery": theme("#ff8078", "#ffcf74", "arch", "pollen", 14, 27),
  "scholomance": theme("#72e9b7", "#b9adcf", "spire", "void", 18, 19),
  "shadowfang-keep": theme("#81b6e8", "#c4d2ec", "spire", "rain", -90, 2),
  "stratholme": theme("#ff965b", "#d2ac8e", "spire", "embers", 32, 11),
  "the-stockade": theme("#80aeff", "#ffcc7e", "shield", "mist", 39, 31),
  "uldaman": theme("#7dd9ff", "#e7b979", "step", "sand", 68, 23),
  "zul-farrak": theme("#48e2cb", "#ffbd58", "wing", "sand", -155, 12),
} satisfies Record<keyof typeof routes, ReturnType<typeof theme>>;

export function dungeonTheme(slug: string) {
  const d = themes[slug as keyof typeof themes];
  if (!d) return;
  const crest = `/images/wow/forever/crests/${slug}.webp`;
  return { ...d, crest, style: {
    "--dungeon-crest": `url("${crest}")`, "--metal": d.metal,
    "--atlas-accent": d.accent, "--atlas-accent-strong": `color-mix(in srgb, ${d.accent} 66%, white)`,
    "--atlas-accent-glow": `color-mix(in srgb, ${d.accent} 22%, transparent)`,
    "--drift": `${d.drift}px`, "--period": `${d.speed}s`,
  } as CSSProperties };
}
