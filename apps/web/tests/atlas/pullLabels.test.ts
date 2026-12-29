import assert from "node:assert/strict";
import test from "node:test";

import mdt from "../../data/wow/mythic-reviews/mdt.json";
import { pullLabels, pullMapModel, pullPosition } from "../../components/wow/mythic/pullMapModel.ts";

for (const [slug, data] of Object.entries(mdt)) {
  test(slug + " keeps each pull target separate on narrow, wide and zoomed maps", () => {
    const anchors = pullMapModel(data).pulls.map((group) => {
      const { x, y } = pullPosition(group, group[0].floor)!;
      return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
    });
    for (const width of [640, 725.5, 850, 1024, 1920, 3400]) {
      const labels = pullLabels(anchors, width);
      assert.equal(labels.length, anchors.length);
      const positions = labels.map(({ x, y }) => ({ x: x * width / 100, y: y * width / 150 }));
      for (const [index, a] of positions.entries()) {
        assert.ok(a.x >= 22 && a.x <= width - 22 && a.y >= 22 && a.y <= width * 2 / 3 - 22);
        for (const [other, b] of positions.slice(0, index).entries()) {
          assert.ok(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) > 44, `pulls ${other + 1} and ${index + 1} at ${width}px`);
        }
      }
    }
  });
}
