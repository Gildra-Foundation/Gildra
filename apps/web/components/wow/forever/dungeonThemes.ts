import { instanceArt, instanceFilter } from "./instanceArt";
import frames from "./map/frames.json";
import type { CSSProperties } from "react";
import type routes from "./map/routes.json";

type Weather = "rain" | "mist" | "snow" | "pollen" | "void" | "souls" | "sand" | "embers" | "bubbles" | "sparks";

function theme(accent: string, metal: string, shadow: string, weather: Weather, drift: number, speed: number) {
  return { accent, metal, shadow, weather, drift, speed };
}

const themes = {
  "hall-of-thanes": theme("#72beff", "#ebbc70", "#091932", "snow", 28, 12),
  "city-of-dalaran": theme("#d6a1ff", "#ffda98", "#241036", "void", -32, 16),
  "ruins-of-lordaeron": theme("#8eb2e8", "#dbd8cb", "#111c2c", "souls", 16, 23),
  "excavation-site": theme("#ffb85b", "#dfb180", "#241609", "sand", 125, 17),
  "alcaz-prison": theme("#85c7d8", "#c8d1d2", "#091f28", "rain", -61, 3),
  "blackmaw-hold": theme("#ffae60", "#e7b687", "#2a180d", "mist", 85, 29),
  "kroldok-stronghold": theme("#ff8c73", "#c5b39a", "#261021", "sparks", -69, 8),
  "shapers-terrace": theme("#81ead6", "#f7d58c", "#092626", "pollen", 40, 24),
  "the-drowned-city": theme("#69e4e6", "#f1d4a9", "#04252a", "bubbles", 23, 18),
  "blackfathom-deeps": theme("#9f9bff", "#90cdda", "#0a1630", "bubbles", -40, 25),
  "sunken-temple": theme("#6fd5a0", "#dec57e", "#042316", "mist", -63, 23),
  "wailing-caverns": theme("#91e884", "#acd7b1", "#092614", "pollen", -52, 18),
  "blackrock-depths": theme("#ffb35a", "#e6a56c", "#2b130b", "sparks", 27, 6),
  "blackrock-spire": theme("#ff7868", "#bcb2ac", "#290f14", "embers", -39, 13),
  "ragefire-chasm": theme("#ff793d", "#ebb178", "#300e06", "embers", 57, 8),
  "the-deadmines": theme("#ffbe70", "#d0b38b", "#0b1c28", "sparks", 53, 12),
  "dire-maul": theme("#acdf91", "#f3db9f", "#112412", "pollen", 79, 19),
  "gnomeregan": theme("#70dafa", "#f7b466", "#052232", "sparks", -17, 5),
  "maraudon": theme("#e2a8ff", "#e3cce4", "#221339", "pollen", -31, 14),
  "razorfen-downs": theme("#65e8ea", "#dfc8a9", "#04222a", "souls", -28, 14),
  "razorfen-kraul": theme("#e69863", "#e2cfad", "#32180e", "sand", -110, 21),
  "scarlet-monastery": theme("#ff8078", "#ffcf74", "#370d10", "pollen", 14, 27),
  "scholomance": theme("#72e9b7", "#b9adcf", "#1c102f", "void", 18, 19),
  "shadowfang-keep": theme("#81b6e8", "#c4d2ec", "#09172c", "rain", -90, 2),
  "stratholme": theme("#ff965b", "#d2ac8e", "#2b100b", "embers", 32, 11),
  "the-stockade": theme("#80aeff", "#ffcc7e", "#10182c", "mist", 39, 31),
  "uldaman": theme("#7dd9ff", "#e7b979", "#281d0e", "sand", 68, 23),
  "zul-farrak": theme("#ffd178", "#ffbd58", "#31200c", "sand", -155, 12),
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
    "--dungeon-art-filter": instanceFilter(instanceArt(slug)),
    "--dungeon-shadow": d.shadow,
    "--atlas-accent-wash": `color-mix(in srgb, ${d.accent} 12%, transparent)`,
    "--atlas-accent-wash-strong": `color-mix(in srgb, ${d.accent} 24%, transparent)`,
    "--atlas-ember": d.metal,
    "--atlas-frame-horizon": d.shadow,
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
