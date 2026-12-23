import type { RaidId } from "./raidInfo";
import { raidEncounters } from "../instanceData.ts";

type Floor = { art: string; builtInFrame?: boolean; overlay?: number; en: string; ru: string };
export const floors: Record<RaidId, Floor[]> = {
  "barrow-deeps": [{ art: "barrowdeeps.webp", overlay: 1030521, en: "The prison", ru: "Узилище" }],
  "hyjal-summit": [
    { art: "hyjalsummit.webp", overlay: 1029811, en: "Summit", ru: "Вершина" },
    { art: "hyjalsummit_undergrove.webp", overlay: 1029812, en: "The Undergrove", ru: "Подземная роща" },
    { art: "hyjalsummit_rootspire.webp", overlay: 1029813, en: "The Rootspire", ru: "Корневой шпиль" },
    { art: "hyjalsummit_pinnacle.webp", en: "Dreambound Pinnacle", ru: "Пик сновидений" },
  ],
  "onyxias-lair": [{ art: "onyxia.jpg", builtInFrame: true, overlay: 248, en: "Onyxia’s Lair", ru: "Логово Ониксии" }],
};

// Keep existing ?boss= links stable. The route uses the recorded run order.
// Coordinates are percentages of each floor, not the outdoor zone.
type Stop = [journalIndex: number, floor: number, x: number, y: number];
export const stops: Record<RaidId, Stop[]> = {
  "barrow-deeps": [[2,0,44,24.8],[4,0,55.3,50.5],[0,0,45.7,52.1],[1,0,57.5,75.9],[3,0,31.3,38.5]],
  "hyjal-summit": [
    [0,0,40.5,50.9],[1,0,55.5,50.9],[2,0,66.1,50.9],[3,0,78.2,50.7],
    [4,0,46.7,34.3],[5,1,37,37.3],[6,1,74.8,73.9],[7,0,35.1,66],[8,0,29.8,83.9],[9,0,22.2,79.8],
    [10,2,37.9,54.3],[11,2,25,53.3],[12,3,49.8,83],
  ],
  "onyxias-lair": [[0,0,67.2,31]],
};
type Link = [floor: number, x: number, y: number, destination: number];
export const connections: Link[] = [[0,52.4,36.3,1],[1,29.9,28,0],[2,86.8,54.7,0]];

/** Journal indexes in the order the bosses are met; bosses without a confirmed place come last. */
export function bossOrder(raid: RaidId): number[] {
  const met = stops[raid].map(([index]) => index);
  return [...met, ...raidEncounters[raid].map((_, index) => index).filter(index => !met.includes(index))];
}
