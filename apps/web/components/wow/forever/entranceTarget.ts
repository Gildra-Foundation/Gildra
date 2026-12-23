import approaches from "./dungeonApproaches.json";
import entries from "./dungeonEntry.json";
import { foreverRaids, newDungeons, returningDungeonDetails } from "./instanceData";
import { approach } from "./raids/raidInfo";

const dungeons = [...newDungeons, ...returningDungeonDetails];

export function entranceTarget(slug: string | null) {
  const raid = foreverRaids.find(row => row.id === slug);
  if (raid) {
    const { gate, map } = approach[raid.id];
    const hyjal = map === "mount-hyjal";
    return { kind: "raids", slug: raid.id, name: raid.name, map: hyjal ? 198 : 70, era: hyjal ? "cataclysm" : "vanilla",
      x: gate[0] / 100, y: gate[1] / 100, approximate: hyjal };
  }
  const dungeon = dungeons.find(row => row.slug === slug);
  if (!dungeon) return null;
  const key = dungeon.slug as keyof typeof entries;
  const { id } = approaches[key];
  const gate = entries[key];
  return { kind: "dungeons", slug: key, name: dungeon.name, era: "vanilla", approximate: false,
    map: id === "river" ? 2548 : id === "classic-1416" ? 9000000 : Number(id),
    x: Number(gate.x) / 100, y: Number(gate.y) / 100 };
}
