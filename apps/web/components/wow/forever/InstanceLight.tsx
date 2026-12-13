import type { CSSProperties } from "react";
import manifest from "../../../public/images/wow/forever/scenes/manifest.json";
import styles from "./instanceLight.module.css";

// Coordinates and radii are percentages of the uncropped screenshot. The final byte is light intensity.
type Light = [x: number, y: number, rx: number, ry: number, color: string];
const lights: Record<keyof typeof manifest, Light[]> = {
  "razorfen-downs": [[51, 72, 35, 29, "#82ff982e"], [30, 21, 33, 24, "#9572ff29"]],
  "razorfen-kraul": [[65, 24, 31, 33, "#ff8c393e"], [39, 72, 14, 17, "#60e8ff2b"]],
  "wailing-caverns": [[24, 6, 43, 61, "#ffe89936"], [65, 66, 24, 22, "#b7f46c20"]],
  "blackmaw-hold": [[46, 22, 27, 56, "#98d3ff33"], [70, 47, 13, 16, "#ff92343d"]],
  "shapers-terrace": [[40, 29, 29, 54, "#acff9b2b"], [30, 71, 20, 21, "#ffd65b41"]],
  "ruins-of-lordaeron": [[52, 4, 45, 59, "#5ef5af30"], [31, 53, 14, 23, "#bad0ec20"]],
  "hall-of-thanes": [[50, 15, 17, 61, "#9ed5ff40"], [50, 55, 10, 14, "#ffb14d46"]],
  "excavation-site": [[62, 16, 42, 42, "#c8c0ff32"], [31, 62, 27, 33, "#f5b55728"]],
  "city-of-dalaran": [[43, 65, 16, 28, "#bd80fe4a"], [78, 5, 37, 46, "#ffd5a634"]],
  "blackrock-depths": [[21, 79, 37, 38, "#ff5a1954"], [54, 27, 16, 19, "#ffb04035"]],
  "blackrock-spire": [[41, 37, 18, 19, "#74ccff39"], [88, 14, 21, 34, "#ff874045"]],
  "ragefire-chasm": [[16, 22, 42, 50, "#ff622745"], [55, 61, 25, 16, "#ff91222b"]],
  "the-drowned-city": [[37, 37, 25, 45, "#ffefa53b"], [55, 84, 36, 16, "#6cf6ff2a"]],
  "kroldok-stronghold": [[52, 9, 28, 52, "#b4d7ff32"], [45, 59, 15, 21, "#ff9f4b39"]],
  "alcaz-prison": [[48, 55, 22, 27, "#ffb84f47"], [23, 55, 19, 26, "#89cf6532"]],
  "the-deadmines": [[15, 21, 35, 61, "#4ce0ec37"], [41, 60, 16, 22, "#ffc35939"]],
  "the-stockade": [[50, 48, 21, 23, "#85bef945"], [19, 53, 18, 24, "#f7b2643b"]],
  "gnomeregan": [[8, 36, 22, 26, "#cfff6050"], [61, 11, 42, 48, "#44f4cc39"]],
  "dire-maul": [[56, 32, 24, 32, "#5cfca737"], [26, 64, 21, 32, "#82caff31"]],
  "maraudon": [[84, 43, 22, 28, "#ef72ff51"], [20, 58, 18, 22, "#ba70ff45"]],
  "blackfathom-deeps": [[46, 53, 25, 33, "#5cdcfb42"], [72, 7, 24, 39, "#a29eff33"]],
  "shadowfang-keep": [[27, 13, 27, 43, "#88bfff40"], [66, 69, 16, 22, "#ff963832"]],
  "scholomance": [[48, 44, 27, 20, "#94ea743a"], [81, 41, 13, 20, "#ffc38438"]],
  "stratholme": [[49, 24, 35, 44, "#ff76384c"], [82, 34, 15, 19, "#ffb85437"]],
  "scarlet-monastery": [[14, 26, 16, 44, "#90dcff40"], [52, 39, 18, 32, "#ff672841"]],
  "barrow-deeps": [[53, 51, 29, 27, "#59afff3a"], [61, 73, 21, 20, "#76e5ff29"]],
  "hyjal-summit": [[51, 46, 32, 45, "#ffce9941"], [78, 15, 28, 33, "#ffa7ca25"]],
  "sunken-temple": [[59, 4, 24, 65, "#bdeeff44"], [50, 62, 35, 16, "#67dfff2b"]],
  "zul-farrak": [[33, 12, 41, 46, "#fff5b135"], [60, 74, 30, 18, "#ffb84721"]],
  "uldaman": [[50, 38, 21, 37, "#ff8e3451"], [52, 72, 30, 16, "#ffb45225"]],
  "onyxias-lair": [[71, 48, 24, 29, "#ff682152"], [30, 70, 22, 27, "#ff933033"]],
};

export function InstanceLight({ slug }: { slug: string }) {
  const key = slug as keyof typeof manifest;
  const art = manifest[key];
  if (!art) return null;
  const style = {
    "--ratio": art.width / art.height,
    "--focus": art.position.split(" ")[0],
    "--light": lights[key].map(([x, y, rx, ry, color]) =>
      `radial-gradient(ellipse ${rx}% ${ry}% at ${x}% ${y}%, ${color}, transparent)`).join(","),
  } as CSSProperties;
  return <span aria-hidden="true" className={styles.light} data-scene-light={slug} style={style} />;
}
