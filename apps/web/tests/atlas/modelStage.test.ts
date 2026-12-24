import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { characterOptions, homeCamera, ModelStage, type ModelFrame } from "../../lib/wow/modelStage.ts";

const frame: ModelFrame = { base: { distance: 6, zenith: 1.5, azimuth: -1.57 }, fill: 0.74, minAspect: 0.76 };
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

test("the camera steps back for taller models and narrow stages, and keeps the base for a broken one", () => {
  const gnome = homeCamera({ translationFromModel: [0, -0.5] }, 1, frame), tauren = homeCamera({ translationFromModel: [0, -1.2] }, 1, frame);
  assert.ok(tauren.distance > gnome.distance * 2);
  assert.equal(homeCamera({ translationFromModel: [0, -0.5] }, 0.38, frame).distance, gnome.distance * 2);
  assert.equal(homeCamera({}, 1, frame), frame.base);
  assert.equal(homeCamera({ translationFromModel: [0, Number.NaN] }, 1, frame), frame.base);
});

test("only the choices the viewer knows are used, otherwise the first of every option", async () => {
  const answer = { Options: [{ Id: 1, Choices: [{ Id: 10 }, { Id: 11 }] }, { Id: 2, Choices: [] }, { Id: 3, Choices: [{ Id: 30 }] }] };
  const urls: string[] = [];
  globalThis.fetch = (async (url: string) => { urls.push(url); return new Response(JSON.stringify(answer)); }) as typeof fetch;
  assert.deepEqual(await characterOptions(1, { chosen: [{ optionId: 1, choiceId: 11 }, { optionId: 1, choiceId: 99 }, { optionId: 7, choiceId: 10 }] }), [{ optionId: 1, choiceId: 11 }]);
  assert.deepEqual(await characterOptions(2, { chosen: [{ optionId: 7, choiceId: 1 }], contentPath: "/models/classic/" }), [{ optionId: 1, choiceId: 10 }, { optionId: 3, choiceId: 30 }]);
  assert.deepEqual(urls, ["/api/wow-model/meta/charactercustomization/1.json", "/models/classic/meta/charactercustomization/2.json"]);
});

test("buttons, keys, a drag and a pinch move the camera within its limits", () => {
  const stage = new ModelStage({ zoomMin: 0.5, zoomMax: 2, zoomStep: 1.5, zoomInKeys: ["+"], zoomOutKeys: ["-"] });
  const renderer = { distance: 4, zenith: 1.5, azimuth: 0, zoom: { target: 3, current: 3 } };
  Object.assign(stage, { viewer: { renderer }, home: { distance: 4, zenith: 1.5, azimuth: 0 } });
  stage.spin(0.25);
  assert.equal(renderer.azimuth, 0.25);
  stage.rotate(1);
  stage.spin(0.25);
  assert.equal(renderer.azimuth, 0.25 + Math.PI / 8, "the turntable stops once the reader has moved the model");
  for (let index = 0; index < 5; index++) stage.zoom("out");
  assert.equal(renderer.distance, 8);

  const box = {};
  let prevented = 0;
  const key = (name: string, target: unknown = box) => stage.onKeyDown({ key: name, target, currentTarget: box, preventDefault: () => { prevented++; } } as never);
  key("Home");
  assert.deepEqual(renderer, { distance: 4, zenith: 1.5, azimuth: 0, zoom: { target: 1, current: 1 } });
  key("+", {});
  key("ArrowUp");
  assert.equal(renderer.distance, 4, "another control's key and a key of the page are left alone");
  key("+");
  assert.equal(renderer.distance, 4 / 1.5);
  assert.equal(prevented, 2);

  stage.reset();
  const at = (pointerId: number, clientX: number) => ({ pointerId, clientX, clientY: 0, currentTarget: { clientWidth: 200 } }) as never;
  stage.touch.onPointerDown(at(1, 0));
  stage.touch.onPointerMove(at(1, 50));
  assert.equal(renderer.azimuth, -Math.PI / 2);
  stage.touch.onPointerDown(at(2, 150));
  stage.touch.onPointerMove(at(2, 100));
  assert.equal(renderer.distance, 8);
  stage.touch.onPointerUp(at(2, 100));
  stage.touch.onPointerMove(at(3, 0));
  assert.equal(renderer.azimuth, -Math.PI / 2, "a pointer that never went down does nothing");
});
