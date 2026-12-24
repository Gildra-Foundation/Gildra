/** Farsight, the map engine: what a page needs. The rest of `src/` is its inside. */
export { Farsight } from "./Farsight";
export { placeMaps, type MapSource, type PlaceOptions } from "./placeMaps";
export { chainUp, composeSet, mapSet, transferCamera, type MapSet } from "./sets";
export { pictureTiles, type PictureTile } from "./tiles";
export { labelBoxes } from "./painted";
export type { Box, Camera } from "./camera";
export type { AtlasMap, MapArt, MapEra, MapTerrain, MapType, Rect } from "./maps";
export type { DrawnMap, EngineEvents, EngineOptions, FrameInfo, Insets, MapEffect } from "./types";
