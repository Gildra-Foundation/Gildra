import approaches from "./dungeonApproaches.json";
import entries from "./dungeonEntry.json";
import continents from "./dungeonWorld.json";
import { foreverRaids, newDungeons, returningDungeonDetails } from "./instanceData";
import { approach } from "./raids/raidInfo";

const dungeons = [...newDungeons, ...returningDungeonDetails];

export function entranceTarget(slug: string | null) {
  const raid = foreverRaids.find(row => row.id === slug);
  if (raid) {
    const { gate, map } = approach[raid.id];
    const hyjal = map === "mount-hyjal";
    return { slug: raid.id, name: raid.name, map: hyjal ? 198 : 70, era: hyjal ? "cataclysm" : "vanilla",
      x: gate[0] / 100, y: gate[1] / 100, approximate: hyjal };
  }
  const dungeon = dungeons.find(row => row.slug === slug);
  if (!dungeon) return null;
  const key = dungeon.slug as keyof typeof entries;
  const { id } = approaches[key];
  const gate = entries[key];
  // Riverglades has no zone layer. Use the uncropped continent coordinates.
  const [continent, x, y] = continents[key];
  const river = id === "river";
  return { slug: key, name: dungeon.name, era: "vanilla", approximate: river,
    map: river ? continent : id === "classic-1416" ? 9000000 : Number(id),
    x: (river ? x : Number(gate.x)) / 100, y: (river ? y : Number(gate.y)) / 100 };
}
