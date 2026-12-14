"use client";
export { useDungeonLocation } from "../../shared/dungeons/useDungeonLocation";
export function readDungeonLocation(location: string) {
  const [search, hash = ""] = location.split("#");
  const floor = new URLSearchParams(search).get("mapFloor");
  return {
    floor: floor && /^[1-9]\d*$/.test(floor) ? Number(floor) : undefined,
    encounter: /^encounter-[1-9]\d*$/.test(hash) ? Number(hash.slice(10)) : undefined,
    mapFloor: /^map-floor-[1-9]\d*$/.test(hash) ? Number(hash.slice(10)) : undefined,
    route: /^route-[1-9]\d*$/.test(hash) ? Number(hash.slice(6)) : undefined,
  };
}
export { navigateDungeon } from "../../shared/dungeons/navigateDungeon";
