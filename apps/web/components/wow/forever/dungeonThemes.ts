import type { CSSProperties } from "react";
import type routes from "./map/routes.json";

type Weather = "rain" | "mist" | "snow" | "pollen" | "void" | "souls" | "sand" | "embers" | "bubbles" | "sparks";

function theme(accent: string, metal: string, corner: string, weather: Weather, drift: number, speed: number) {
  return { accent, metal, corner, weather, drift, speed };
}

const themes = {
  "hall-of-thanes": theme("#72beff", "#ebbc70", "M0 0 H84 L73 10 H49 V19 H29 V29 H19 V49 H10 V73 L0 84 Z", "snow", 28, 12),
  "city-of-dalaran": theme("#d6a1ff", "#ffda98", "M0 0 L99 -1 Q81 6 46 12 L64 13 Q31 28 27 38 L15 33 Q13 58 -4 88 Z", "void", -32, 16),
  "ruins-of-lordaeron": theme("#8eb2e8", "#dbd8cb", "M0 0 H86 L55 13 L38 12 L39 22 L22 39 L12 38 L13 55 L0 86 Z", "souls", 16, 23),
  "excavation-site": theme("#ffb85b", "#dfb180", "M0 0 H81 Q39 8 34 25 L25 25 Q8 40 0 80 Z", "sand", 125, 17),
  "alcaz-prison": theme("#85c7d8", "#c8d1d2", "M0 0 H76 L61 17 H28 V28 H17 V61 L0 76 Z", "rain", -61, 3),
  "blackmaw-hold": theme("#95d48c", "#e7b687", "M0 0 L95 2 Q61 3 35 35 L33 20 Q12 34 3 78 Z", "mist", 85, 29),
  "kroldok-stronghold": theme("#ff8c73", "#c5b39a", "M0 0 H61 L93 10 L51 15 L31 28 L15 51 L10 93 V61 Z", "sparks", -69, 8),
  "shapers-terrace": theme("#81ead6", "#f7d58c", "M0 0 H86 L76 9 H60 V17 H39 L17 39 V60 H9 L0 86 Z", "pollen", 40, 24),
  "the-drowned-city": theme("#69e4e6", "#f1d4a9", "M0 0 Q28 -3 96 4 Q57 3 48 18 Q43 26 28 24 Q23 25 22 36 Q13 64 0 75 Z", "bubbles", 23, 18),
  "blackfathom-deeps": theme("#9f9bff", "#90cdda", "M0 0 Q28 8 89 0 Q41 9 23 25 Q8 45 2 82 Z", "bubbles", -40, 25),
  "sunken-temple": theme("#6fd5a0", "#dec57e", "M0 0 H88 L59 14 H42 V26 H26 V42 H14 L0 88 Z", "mist", -63, 23),
  "wailing-caverns": theme("#91e884", "#acd7b1", "M0 0 Q28 0 88 4 Q61 7 37 25 Q16 38 6 80 Q0 37 0 0 Z", "pollen", -52, 18),
  "blackrock-depths": theme("#ffb35a", "#e6a56c", "M0 0 H82 L68 14 H46 L18 42 V65 L0 82 Z", "sparks", 27, 6),
  "blackrock-spire": theme("#ff7868", "#bcb2ac", "M0 0 H99 L45 14 L66 18 L28 28 L18 66 L14 45 L0 99 Z", "embers", -39, 13),
  "ragefire-chasm": theme("#ff793d", "#ebb178", "M0 0 Q43 11 89 0 L36 18 L48 24 L24 28 L16 60 L11 49 L1 88 Z", "embers", 57, 8),
  "the-deadmines": theme("#f89877", "#d0b38b", "M0 0 L87 2 L55 15 L47 9 L17 35 L15 54 L1 85 Z", "sparks", 53, 12),
  "dire-maul": theme("#acdf91", "#f3db9f", "M0 0 Q33 12 99 0 Q45 10 34 21 L43 23 Q13 32 0 89 Z", "pollen", 79, 19),
  "gnomeregan": theme("#70dafa", "#f7b466", "M0 0 H84 L76 12 H50 L41 21 H29 L21 29 V41 L12 50 V76 L0 84 Z", "sparks", -17, 5),
  "maraudon": theme("#e2a8ff", "#e3cce4", "M0 0 L80 6 L47 18 L34 14 L31 31 L14 34 L18 47 L6 80 Z", "pollen", -31, 14),
  "razorfen-downs": theme("#b2d578", "#dfc8a9", "M0 0 L91 1 Q50 8 32 32 L32 19 Q11 40 1 91 Z", "souls", -28, 14),
  "razorfen-kraul": theme("#e69863", "#e2cfad", "M0 0 L96 -1 Q50 8 44 27 L43 15 Q20 20 15 43 L27 44 Q8 50 -3 96 Z", "sand", -110, 21),
  "scarlet-monastery": theme("#ff8078", "#ffcf74", "M0 0 H90 C44 13 13 44 0 90 Z", "pollen", 14, 27),
  "scholomance": theme("#72e9b7", "#b9adcf", "M0 0 L101 4 L49 11 L43 20 L29 19 L19 29 L20 43 L11 49 L4 101 Z", "void", 18, 19),
  "shadowfang-keep": theme("#81b6e8", "#c4d2ec", "M-1 -1 L52 -2 L91 8 L42 15 L34 12 L30 30 L12 34 L15 42 L8 91 L-2 52 Z", "rain", -90, 2),
  "stratholme": theme("#ff965b", "#d2ac8e", "M0 0 L98 5 L58 12 L36 10 L34 29 L21 26 L10 60 L3 92 Z", "embers", 32, 11),
  "the-stockade": theme("#80aeff", "#ffcc7e", "M0 0 H78 L55 14 L40 12 L12 40 L14 55 L0 78 Z", "mist", 39, 31),
  "uldaman": theme("#7dd9ff", "#e7b979", "M0 0 H96 L82 8 H55 V16 H36 V25 H25 V36 H16 V55 H8 L0 96 Z", "sand", 68, 23),
  "zul-farrak": theme("#48e2cb", "#ffbd58", "M0 0 L88 1 L62 12 L37 14 L45 23 L23 23 L23 45 L14 37 L12 62 L1 88 Z", "sand", -155, 12),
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
