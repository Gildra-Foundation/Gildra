import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { buildAtlasBundle, type AtlasMap } from "@/lib/wow/worldMap/bundle";
import type { EraRecord, MapRecord, PoiRecord } from "@/lib/wow/worldMap/types";
import { mapSet } from "@gildra/farsight/sets";
import { mapAddress, readAddress } from "@/components/wow/worldMap/viewer/address";
import { eraIndex } from "@/components/wow/worldMap/viewer/eraIndex";
import { childAt, leadsTo, listedPlaces, overviewOf, posterArea, trailOf, whereabouts } from "@/components/wow/worldMap/viewer/places";

const fixture = JSON.parse(readFileSync(new URL("../fixtures/world-map/engine.json", import.meta.url), "utf8")) as { maps: MapRecord[]; pois: PoiRecord[]; eras: EraRecord[] };
const bundle = buildAtlasBundle({ ...fixture, events: [] }, "en");
const base = mapSet("current", bundle.maps);
const COSMIC = 946, AZEROTH = 947, KALIMDOR = 12, DUROTAR = 1, ORGRIMMAR = 85;
const mapOf = (id: number) => base.maps.get(id) as AtlasMap;

describe("world map viewer", () => {
  it("reads a link and writes the same address", () => {
    const link = readAddress("?x=0.5&y=0.25&z=1.50&era=classic&event=e1&cmp=5.1.0");
    assert.deepEqual(link.view, { x: 0.5, y: 0.25, z: 1.5 });
    assert.ok(link.compare && link.compareAt !== null && link.at === null && link.entrance === null);
    assert.equal(mapAddress("/ru", mapOf(COSMIC), COSMIC, { view: link.view, era: link.era, at: null, event: link.event ?? undefined, compare: link.compareAt ?? undefined }),
      "/ru/wow/map?x=0.5000&y=0.2500&z=1.50&era=classic&event=e1&cmp=5.1.0");
    // A broken view or patch asks for nothing.
    const broken = readAddress("?x=0.5&y=zz&z=1&at=new&cmp=1");
    assert.ok(broken.view === null && broken.at === null && broken.compare && broken.compareAt === null);
  });

  it("restores a selected marker with its destination camera", () => {
    const view = { x: 0.4, y: 0.2, z: 1.8 };
    const address = mapAddress("", mapOf(ORGRIMMAR), COSMIC, { poi: "flight:42", view, era: null, at: null });
    const parsed = readAddress(new URL(address, "https://wowarcana.com").search);
    assert.deepEqual(parsed.view, view);
    assert.equal(parsed.poi, "flight:42");
  });

  it("locates a static indoor area on its parent poster without replacing regular page links", () => {
    const parent: AtlasMap = { ...mapOf(DUROTAR), frame: [2, 1, 6, 3] };
    const area: AtlasMap = { ...mapOf(ORGRIMMAR), page: false, parent: parent.id, box: [2.5, 2, 3.5, 3] };
    const maps = new Map([[parent.id, parent], [area.id, area]]);
    assert.equal(posterArea(maps, parent.id), null);
    assert.deepEqual(posterArea(maps, area.id), { type: "area", map: area, parent, center: { x: 25, y: 75 } });
    area.box = [0, 0, 1, 1];
    assert.equal(posterArea(maps, area.id)?.center, null);
  });

  it("tells the places around the map in view", () => {
    const { maps } = base, durotar = mapOf(DUROTAR), kalimdor = mapOf(KALIMDOR);
    assert.equal(whereabouts(maps, DUROTAR), "Durotar, Kalimdor");
    assert.equal(overviewOf(maps, durotar)?.id, KALIMDOR);
    assert.equal(overviewOf(maps, mapOf(AZEROTH)), null);
    const [x0, y0, x1, y1] = kalimdor.frame, [a, b, c, d] = durotar.box;
    const hit = childAt(maps, KALIMDOR, ((a + c) / 2 - x0) / (x1 - x0), ((b + d) / 2 - y0) / (y1 - y0));
    assert.ok(hit !== null && kalimdor.children.includes(hit));
    const names = listedPlaces(maps, kalimdor, "en").places.map(({ map }) => map.name);
    assert.ok(names.includes("Durotar"));
    assert.deepEqual(names, [...names].sort());
    const portal = { id: "p", map: DUROTAR, kind: "portal" as const, name: "", x: 0, y: 0, target: ORGRIMMAR };
    assert.equal(leadsTo(maps, portal), "Orgrimmar");
    assert.equal(leadsTo(maps, { ...portal, kind: "dungeon" }), undefined);
  });

  it("starts the trail at the site, through the map's own page when an era has no Cosmic map", () => {
    const labels = (chain: number[]) => trailOf(chain.map(mapOf), COSMIC, "en").map(({ mapId, href }) => [mapId, href]);
    assert.deepEqual(labels([COSMIC]), [[undefined, "/"], [COSMIC, "/wow/map"]]);
    assert.deepEqual(labels([AZEROTH]).slice(0, 2), [[undefined, "/"], [undefined, "/wow/map"]]);
  });

  it("leaves out points of maps that are not shown", () => {
    const all = eraIndex(bundle, base, base, new Set(), undefined), some = eraIndex(bundle, base, base, new Set([KALIMDOR]), undefined);
    assert.ok(all.poisByMap.has(KALIMDOR) && all.byId.has(KALIMDOR));
    assert.ok(!some.poisByMap.has(KALIMDOR) && !some.byId.has(KALIMDOR));
  });
});
