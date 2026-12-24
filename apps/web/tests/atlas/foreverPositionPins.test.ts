import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import routes from "../../components/wow/forever/map/routes.json" with { type: "json" };
import media from "../../components/wow/forever/dungeonMedia.json" with { type: "json" };
import { positionPins } from "../../components/wow/shared/dungeons/foreverMap/positionPins.ts";

const asset = (path: string) => assert.ok(existsSync(new URL("../../public" + path, import.meta.url)), path);
test("portraits and ability art resolve locally", () => {
  for (const file of Object.values(media.units)) asset("/images/wow/forever/units/" + file);
  for (const file of Object.values(media.abilities)) asset(file.startsWith("/") ? file : "/images/wow/forever/abilities/" + file);
});

type Route = { credit?: unknown; associations: { encounter: number; floor: number; x: number; y: number }[]; maps: { src: string; width: number; height: number; lines: string[] }[] };
for (const [slug, { credit, maps, associations }] of Object.entries(routes as unknown as Record<string, Route>)) {
  test(slug + " maps have routes and separate encounter targets", () => {
    assert.ok(associations.length);
    assert.equal(new Set(associations.map(pin => pin.encounter)).size, associations.length);
    for (const { floor, x, y } of associations) {
      assert.ok(maps[floor - 1] && x >= 0 && x <= 100 && y >= 0 && y <= 100);
    }
    maps.forEach((map, i) => {
      if (i === 0) asset(`/images/wow/forever/medallions/${slug}.webp`);
      asset(map.src);
      if (credit) {
        assert.ok(map.src.includes("/illustrated/"));
        assert.deepEqual([map.width, map.height], [3000, 2000]);
        assert.deepEqual(map.lines, []);
      } else assert.ok(map.lines.some(line => line.includes(" ")));
      const pins = associations.filter(pin => pin.floor === i + 1);
      for (const available of [225, 304, 740]) {
        const width = Math.min(available, 576 * map.width / map.height);
        const height = width * map.height / map.width;
        const placed = positionPins(pins, width, height);
        placed.forEach(({ x, y }, j) => {
          assert.ok(x >= 14 && y >= 14 && x <= width - 14 && y <= height - 14);
          for (const other of placed.slice(j + 1)) assert.ok(Math.hypot(x - other.x, y - other.y) >= 28);
        });
      }
    });
  });
}

test("dungeon portrait windows stay within their source images", async () => {
  const { default: sharp } = await import("sharp");
  const { default: focus } = await import("../../components/wow/shared/dungeons/portraitFocus.json", { with: { type: "json" } });
  for (const [file, [x, y, side]] of Object.entries(focus as unknown as Record<string, [number, number, number]>)) {
    const src = ["portraits", "units"].map(dir => new URL("../../public/images/wow/forever/" + dir + "/" + file, import.meta.url)).find(url => existsSync(url));
    assert.ok(src, file);
    const { width, height } = await sharp(src.pathname).metadata();
    assert.ok(side > 0 && x >= side / 2 && y >= side / 2, file);
    assert.ok(x + side / 2 <= width! / height! * 100 && y + side / 2 <= 100, file);
  }
});

test("Hyjal approach and summit targets fit a narrow map without collisions", () => {
  const markers = [[40.5,50.9],[55.5,50.9],[66.1,50.9],[78.2,50.7],[46.7,34.3],[35.1,66],[29.8,83.9],[22.2,79.8],[52.4,36.3],[31,50]];
  for (const width of [200,240,300,440,900]) {
    const radius = Math.max(15, Math.min(23, width * .027));
    const points = positionPins(markers.map(([x,y]) => ({x,y})), width, width / 1.5, radius + 1);
    points.forEach(({x,y}, i) => {
      assert.ok(x >= radius && x <= width - radius && y >= radius && y <= width / 1.5 - radius);
      for (const other of points.slice(0,i)) assert.ok(Math.hypot(x-other.x,y-other.y) >= 2*radius);
    });
  }
});
