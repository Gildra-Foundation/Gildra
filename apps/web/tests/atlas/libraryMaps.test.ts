import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { it } from "node:test";
import { recordMaps } from "@/lib/library/recordMaps";
import { buildAtlasBundle } from "@/lib/wow/worldMap/bundle";
import type { MapRecord } from "@/lib/wow/worldMap/types";

const maps = JSON.parse(readFileSync(new URL("../../data/wow/map/maps.json", import.meta.url), "utf8")) as MapRecord[];
const pages = buildAtlasBundle({ maps, pois: [], eras: [], events: [] }, "en").maps.filter(map => map.page);

it("uses the published Silvermoon page for a phase sharing its picture in either language", () => {
  for (const lang of ["en", "ru"] as const) {
    const result = recordMaps([2605, 2605, 2393], maps, pages, lang);
    assert.equal(result.length, 1);
    assert.equal(result[0].href, (lang === "ru" ? "/ru" : "") + "/wow/map/2393-silvermoon-city");
    assert.equal(result[0].art.url.includes("/ru/"), lang === "ru");
  }
});

it("keeps the distinct raid floor pictures without links to missing pages", () => {
  const floors = recordMaps([2669, 2670], maps, pages, "ru");
  assert.equal(floors.length, 2);
  assert.ok(floors.every(floor => !floor.href && floor.art.url.startsWith("/maps/tiles/ru/")));
  assert.deepEqual(recordMaps([999999], maps, pages, "en"), []);
  assert.deepEqual(recordMaps(undefined, maps, pages, "en"), []);
});

it("identifies each prison plan from the actual UI map rather than the order returned by the API", () => {
  for (const lang of ["en", "ru"] as const) {
    const [hall, cave] = recordMaps([2670, 2669], maps, pages, lang);
    assert.match(hall.name, lang === "en" ? /Hall and corridor/ : /Зал и коридор/);
    assert.match(cave.name, lang === "en" ? /Cavern/ : /Пещера/);
    assert.match(hall.art.url, /2670/);
    assert.match(cave.art.url, /2669/);
  }
});
