import assert from "node:assert/strict";
import test from "node:test";
import { sketchPoints } from "../../components/wow/raid/sketchPoints";

test("invalid or unbounded saved paths cannot add off-map markers", () => {
  assert.deepEqual(sketchPoints(null), []);
  assert.deepEqual(sketchPoints("not json"), []);
  assert.deepEqual(sketchPoints('{"x":2}'), []);
  assert.deepEqual(sketchPoints('[null,{"x":-1,"y":5},{"x":20,"y":101},{"x":"2","y":3},{"x":0,"y":100}]'), [{ x: 0, y: 100 }]);
  assert.equal(sketchPoints(JSON.stringify(Array.from({ length: 100 }, () => ({ x: 50, y: 50 })))).length, 40);
});
