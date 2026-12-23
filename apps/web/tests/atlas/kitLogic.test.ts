import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { countdownParts, secondsLeft } from "../../../../packages/atlas-ui/src/countdown.ts";
import { fillRows } from "../../../../packages/atlas-ui/src/fillRows.ts";
import { formatAtlasDate, formatClock, moneyParts } from "../../../../packages/atlas-ui/src/format.ts";
import { atlasTreeHolds, nodeTowards, stepRank, type AtlasTreeNode } from "../../../../packages/atlas-ui/src/nodeTree.ts";
import { pageRange } from "../../../../packages/atlas-ui/src/pageRange.ts";
import { moveTierItem, POOL, tierPool, tierStep } from "../../../../packages/atlas-ui/src/tierOrder.ts";

describe("talent tree", () => {
  //      root
  //   left   right(2)
  //      crown          loop ⇄ back
  const nodes: AtlasTreeNode[] = [
    { id: "root", name: "Root", x: 50, y: 10 },
    { id: "left", name: "Left", x: 20, y: 50, after: ["root"] },
    { id: "right", name: "Right", x: 80, y: 50, maxRank: 2, after: ["root"] },
    { id: "crown", name: "Crown", x: 50, y: 90, after: ["left", "right"] },
    { id: "loop", name: "Loop", x: 10, y: 90, after: ["left", "back"] },
    { id: "back", name: "Back", x: 10, y: 98, after: ["loop"] },
  ];
  const node = (id: string) => nodes.find((other) => other.id === id)!;

  it("holds while full nodes lead to every chosen one", () => {
    assert.ok(atlasTreeHolds(nodes, {}));
    assert.ok(atlasTreeHolds(nodes, { root: 1, right: 2, crown: 1 }), "one of two ways is enough");
    assert.ok(!atlasTreeHolds(nodes, { root: 1, right: 1, crown: 1 }), "a half-filled node opens nothing");
    assert.ok(!atlasTreeHolds(nodes, { left: 1 }), "the start is empty");
  });
  it("does not let two nodes hold each other in the air", () => {
    assert.ok(atlasTreeHolds(nodes, { root: 1, left: 1, loop: 1, back: 1 }));
    assert.ok(!atlasTreeHolds(nodes, { root: 1, loop: 1, back: 1 }));
  });
  it("adds a rank only to an open node, within its limit and the points", () => {
    assert.deepEqual(stepRank(nodes, {}, node("root"), 1), { root: 1 });
    assert.equal(stepRank(nodes, {}, node("left"), 1), null, "locked");
    assert.equal(stepRank(nodes, { root: 1 }, node("root"), 1), null, "full");
    assert.equal(stepRank(nodes, { root: 1, left: 1 }, node("right"), 1, 2), null, "no points left");
  });
  it("takes a rank back unless later nodes stand on it", () => {
    const build = { root: 1, left: 1, right: 2, crown: 1 };
    assert.deepEqual(stepRank(nodes, build, node("right"), -1), { root: 1, left: 1, right: 1, crown: 1 }, "the crown still stands on the left");
    assert.equal(stepRank(nodes, { root: 1, left: 1, crown: 1 }, node("left"), -1), null);
    assert.equal(stepRank(nodes, build, node("root"), -1), null);
    assert.deepEqual(stepRank(nodes, { root: 1 }, node("root"), -1), {}, "an emptied node leaves the build");
    assert.equal(stepRank(nodes, {}, node("root"), -1), null, "nothing to take");
  });
  it("takes points back even when the build is over the limit", () => {
    assert.deepEqual(stepRank(nodes, { root: 1, left: 1, right: 2 }, node("left"), -1, 1), { root: 1, right: 2 });
  });
  it("walks to the nearest node on the side of the arrow", () => {
    assert.equal(nodeTowards(nodes, node("left"), "ArrowRight")?.id, "right");
    assert.equal(nodeTowards(nodes, node("crown"), "ArrowUp")?.id, "root");
    assert.equal(nodeTowards(nodes, node("root"), "ArrowUp"), null);
    assert.equal(nodeTowards(nodes, node("root"), "Enter"), null);
  });
});

describe("tier list", () => {
  const tiers = [{ id: "s" }, { id: "a" }];
  const items = ["mage", "monk", "druid", "rogue", "priest"].map((id) => ({ id }));
  const order = { s: ["mage", "monk"], a: ["druid"] };
  const rows = [{ id: "s", ids: order.s }, { id: "a", ids: order.a }, { id: POOL, ids: ["rogue", "priest"] }];

  it("keeps items without a tier in the pool, in the order they were given", () => {
    assert.deepEqual(tierPool(items, tiers, order), ["rogue", "priest"]);
    assert.deepEqual(tierPool(items, tiers, {}), items.map((item) => item.id));
  });
  it("puts an item in front of another one or at the end", () => {
    assert.deepEqual(moveTierItem(order, tiers, "druid", "s", "monk"), { s: ["mage", "druid", "monk"], a: [] });
    assert.deepEqual(moveTierItem(order, tiers, "mage", "s"), { s: ["monk", "mage"], a: ["druid"] });
    assert.deepEqual(moveTierItem(order, tiers, "rogue", "a", "gone"), { s: ["mage", "monk"], a: ["druid", "rogue"] });
  });
  it("sends an item to the pool and leaves the given order as it was", () => {
    assert.deepEqual(moveTierItem(order, tiers, "monk", POOL), { s: ["mage"], a: ["druid"] });
    assert.deepEqual(order, { s: ["mage", "monk"], a: ["druid"] });
  });
  it("moves by one place with the arrows and stops at the edges", () => {
    const walk = (id: string, key: string) => {
      const step = tierStep(rows, id, key);
      return step && moveTierItem(order, tiers, id, step.to, step.before);
    };
    assert.deepEqual(walk("mage", "ArrowRight"), { s: ["monk", "mage"], a: ["druid"] });
    assert.deepEqual(walk("monk", "ArrowLeft"), { s: ["monk", "mage"], a: ["druid"] });
    assert.deepEqual(walk("mage", "ArrowDown"), { s: ["monk"], a: ["mage", "druid"] });
    assert.deepEqual(walk("monk", "ArrowDown"), { s: ["mage"], a: ["druid", "monk"] }, "a shorter row takes it at the end");
    assert.deepEqual(walk("druid", "ArrowDown"), { s: ["mage", "monk"], a: [] });
    assert.deepEqual(walk("priest", "ArrowUp"), { s: ["mage", "monk"], a: ["druid", "priest"] });
    for (const [id, key] of [["mage", "ArrowLeft"], ["mage", "ArrowUp"], ["monk", "ArrowRight"], ["rogue", "ArrowDown"], ["rogue", "ArrowRight"]]) assert.equal(walk(id, key), null, `${id} ${key}`);
  });
});

describe("countdown", () => {
  const read = (left: number | null, locale: "en" | "ru" = "en") => countdownParts(left, locale).map(({ value, unit }) => `${value} ${unit}`).join(" ");
  it("shows the two largest parts", () => {
    assert.equal(read(2 * 86_400 + 5 * 3600 + 59 * 60), "2 d 05 h");
    assert.equal(read(86_399), "23 h 59 min");
    assert.equal(read(3600), "1 h 00 min");
    assert.equal(read(3599), "59 min 59 s");
    assert.equal(read(7, "ru"), "0 мин 07 с");
  });
  it("keeps the places of the numbers until the clock of the reader is known", () => {
    assert.equal(read(null), "– h – min");
  });
  it("counts a started second as a whole one and never goes below zero", () => {
    assert.deepEqual([secondsLeft(5001, 1000), secondsLeft(1000, 1000), secondsLeft(0, 1000)], [5, 0, 0]);
  });
});

describe("kit formats", () => {
  it("writes the clock of a fight", () => {
    assert.deepEqual([0, 5, 65, 59.6, 119.7, 600].map(formatClock), ["0:00", "0:05", "1:05", "1:00", "2:00", "10:00"]);
  });
  it("splits copper into coins and rounds an average up", () => {
    assert.deepEqual(moneyParts(12_403_50), { gold: 124, silver: 3, copper: 50 });
    assert.deepEqual(moneyParts(99.2), { gold: 0, silver: 1, copper: 0 });
    assert.deepEqual(moneyParts(-5), { gold: 0, silver: 0, copper: 0 });
  });
  it("writes a date in both languages and leaves an unreadable one alone", () => {
    assert.equal(formatAtlasDate("2026-09-13", "en"), "13 September 2026");
    assert.equal(formatAtlasDate("2026-09-13T23:30:00Z", "ru"), "13 сентября 2026 г.");
    assert.equal(formatAtlasDate("soon", "en"), "soon");
  });
  it("keeps the row of page numbers one length once pages are left out", () => {
    assert.deepEqual(pageRange(3, 5), [1, 2, 3, 4, 5]);
    assert.deepEqual(pageRange(1, 20), [1, 2, 3, 4, 5, "end-ellipsis", 20]);
    assert.deepEqual(pageRange(10, 20), [1, "start-ellipsis", 9, 10, 11, "end-ellipsis", 20]);
    assert.deepEqual(pageRange(20, 20), [1, "start-ellipsis", 16, 17, 18, 19, 20]);
    for (let page = 1; page <= 20; page++) {
      const range = pageRange(page, 20);
      assert.equal(range.length, 7);
      assert.ok(range.includes(page));
    }
  });
  it("shares cards out evenly, at most one fewer in a row", () => {
    assert.deepEqual(fillRows(13, 1000, 300, 12), [3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 2, 2]);
    assert.deepEqual(fillRows(2, 1440, 200, 12), [2, 2], "two cards fill the row");
    assert.deepEqual(fillRows(5, 1440, 200, 12, 4), [3, 3, 3, 2, 2]);
    assert.deepEqual(fillRows(3, 200, 280, 12), [1, 1, 1], "narrower than one card");
    assert.deepEqual(fillRows(0, 1000, 280, 12), []);
  });
});
