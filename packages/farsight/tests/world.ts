import { placeMaps, type MapSource } from "../src/placeMaps";

/** A small invented world: a chart of worlds, one world, its island with a coast, a port that lies in it, and a far land. */
export const CHART = 1, WORLD = 2, ISLE = 3, COAST = 4, PORT = 5, HILLS = 6, FAR = 7;
const art = (width: number, height: number, maxZoom: number) => ({ width, height, maxZoom, tileSize: 256, url: "/tiles/{id}/{z}/{x}_{y}.webp" });

export const sources: MapSource[] = [
  { id: CHART, type: "cosmic", name: "Chart", parentId: null, rectInParent: null, art: art(2000, 1333, 3) },
  { id: WORLD, type: "world", name: "World", parentId: CHART, rectInParent: [0.4, 0.3, 0.6, 0.6], art: art(2000, 1333, 3) },
  { id: ISLE, type: "continent", name: "Isle", parentId: WORLD, rectInParent: [0, 0.2, 0.4, 0.8], art: art(4000, 2666, 4) },
  { id: COAST, type: "zone", name: "Red Coast", parentId: ISLE, rectInParent: [0.5, 0.4, 0.65, 0.55], art: art(1000, 666, 2) },
  { id: PORT, type: "zone", name: "Port", parentId: ISLE, rectInParent: [0.55, 0.4, 0.6, 0.45], art: art(1000, 666, 2) },
  { id: HILLS, type: "zone", name: "Hills", parentId: ISLE, rectInParent: [0.45, 0.42, 0.6, 0.57], art: art(1000, 666, 2) },
  { id: FAR, type: "continent", name: "Far Land", parentId: WORLD, rectInParent: [0.4, 0.6, 0.6, 0.9], art: art(1000, 666, 2) },
];
export const world = () => placeMaps(sources);
