import frames from "./map/frames.json";
import type { CSSProperties } from "react";
import type routes from "./map/routes.json";

type Weather = "rain" | "mist" | "snow" | "pollen" | "void" | "souls" | "sand" | "embers" | "bubbles" | "sparks";

function theme(accent: string, metal: string, weather: Weather, drift: number, speed: number) {
  return { accent, metal, weather, drift, speed };
}

const themes = {
  "hall-of-thanes": theme("#72beff", "#ebbc70", "snow", 28, 12),
  "city-of-dalaran": theme("#d6a1ff", "#ffda98", "void", -32, 16),
  "ruins-of-lordaeron": theme("#8eb2e8", "#dbd8cb", "souls", 16, 23),
  "excavation-site": theme("#ffb85b", "#dfb180", "sand", 125, 17),
  "alcaz-prison": theme("#85c7d8", "#c8d1d2", "rain", -61, 3),
  "blackmaw-hold": theme("#95d48c", "#e7b687", "mist", 85, 29),
  "kroldok-stronghold": theme("#ff8c73", "#c5b39a", "sparks", -69, 8),
  "shapers-terrace": theme("#81ead6", "#f7d58c", "pollen", 40, 24),
  "the-drowned-city": theme("#69e4e6", "#f1d4a9", "bubbles", 23, 18),
  "blackfathom-deeps": theme("#9f9bff", "#90cdda", "bubbles", -40, 25),
  "sunken-temple": theme("#6fd5a0", "#dec57e", "mist", -63, 23),
  "wailing-caverns": theme("#91e884", "#acd7b1", "pollen", -52, 18),
  "blackrock-depths": theme("#ffb35a", "#e6a56c", "sparks", 27, 6),
  "blackrock-spire": theme("#ff7868", "#bcb2ac", "embers", -39, 13),
  "ragefire-chasm": theme("#ff793d", "#ebb178", "embers", 57, 8),
  "the-deadmines": theme("#f89877", "#d0b38b", "sparks", 53, 12),
  "dire-maul": theme("#acdf91", "#f3db9f", "pollen", 79, 19),
  "gnomeregan": theme("#70dafa", "#f7b466", "sparks", -17, 5),
  "maraudon": theme("#e2a8ff", "#e3cce4", "pollen", -31, 14),
  "razorfen-downs": theme("#b2d578", "#dfc8a9", "souls", -28, 14),
  "razorfen-kraul": theme("#e69863", "#e2cfad", "sand", -110, 21),
  "scarlet-monastery": theme("#ff8078", "#ffcf74", "pollen", 14, 27),
  "scholomance": theme("#72e9b7", "#b9adcf", "void", 18, 19),
  "shadowfang-keep": theme("#81b6e8", "#c4d2ec", "rain", -90, 2),
  "stratholme": theme("#ff965b", "#d2ac8e", "embers", 32, 11),
  "the-stockade": theme("#80aeff", "#ffcc7e", "mist", 39, 31),
  "uldaman": theme("#7dd9ff", "#e7b979", "sand", 68, 23),
  "zul-farrak": theme("#48e2cb", "#ffbd58", "sand", -155, 12),
} satisfies Record<keyof typeof routes, ReturnType<typeof theme>>;

export function dungeonTheme(slug: string) {
  const d = themes[slug as keyof typeof themes];
  if (!d) return;
  const crest = `/images/wow/forever/crests/${slug}.webp`;
  // Stretch the straight rails only. The inner map stays at 3:2 while corner caps retain their native proportions.
  const { w, h, bands } = frames[slug as keyof typeof frames];
  const x = Math.floor(w * .4), y = Math.floor(h * .46);
  const cqw = (px: number) => `${px * .055}cqw`;
  const [top, right, bottom, left] = bands.map(n => n * .055);
  return { ...d, crest, style: {
    "--dungeon-frame": `url("/images/wow/forever/frames/${slug}.webp")`,
    "--pull-medallion": `url("/images/wow/forever/medallions/${slug}.webp")`,
    "--dungeon-slice": `${y} ${x}`,
    "--dungeon-border": `${cqw(y)} ${cqw(x)}`,
    "--dungeon-window": bands.map(cqw).join(" "),
    "--dungeon-ratio": 100 / ((100 - left - right) / 1.5 + top + bottom),
    "--crest-top": `${top - 5.8}cqw`,
    "--panel-border": `${y * .21}px ${x * .21}px`,
    "--panel-inset": bands.map(n => `${-n * .105}px`).join(" "),
    "--dungeon-crest": `url("${crest}")`, "--metal": d.metal,
    "--atlas-accent": d.accent, "--atlas-accent-strong": `color-mix(in srgb, ${d.accent} 66%, white)`,
    "--atlas-accent-glow": `color-mix(in srgb, ${d.accent} 22%, transparent)`,
    "--drift": `${d.drift}px`, "--period": `${d.speed}s`,
  } as CSSProperties };
}
