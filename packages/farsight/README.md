# Farsight

A WebGL engine for painted maps that lie inside one another. The reader scrolls from a chart of worlds into a continent, a zone
and the lanes of a town without a single page load: each picture fades in at its own place, and what is around it goes softly out
of focus. TypeScript, no dependencies, 35 KB gzipped.

![Four steps of one zoom: a chart of two worlds, a world, a continent, a zone with its town](docs/zoom.webp)

It was written for the world map of [wowarcana.com](https://wowarcana.com/wow/map). The world in the picture is invented and
painted by a script in this repository.

## Try it

```sh
git clone https://github.com/Gildra-Foundation/farsight.git
cd farsight
npm install
npm run dev
```

The first run paints the demo world (about 20 seconds). Drag, scroll, pinch, double-click; right-click goes one map up. The
whole page around the engine is [`demo/main.ts`](demo/main.ts).

## Use it

```sh
npm install github:Gildra-Foundation/farsight
```

```html
<div id="stage" tabindex="0" style="position: relative; height: 80vh; touch-action: none">
  <canvas id="map" style="width: 100%; height: 100%"></canvas>
</div>
```

```ts
import { Farsight, mapSet, placeMaps } from "@gildra/farsight";

const tiles = (id: number) => ({ width: 3840, height: 2560, tileSize: 256, maxZoom: 4, url: `/maps/${id}/{z}/{x}_{y}.webp` });

const maps = placeMaps([
  { id: 1, type: "continent", name: "Hollowmere", parentId: null, rectInParent: null, art: tiles(1) },
  { id: 2, type: "zone", name: "Ember Reach", parentId: 1, rectInParent: [0.55, 0.3, 0.8, 0.55], art: tiles(2), mask: "/maps/2/mask.png" },
]);

const engine = new Farsight(canvas, stage, mapSet("today", maps.values()), {
  focus: (chain) => showBreadcrumbs(chain),
  frame: ({ focus }) => focus.children.forEach((id) => moveLabel(id, engine.screenBox(engine.maps.get(id)!.frame))),
});
engine.jumpToMap(1);
```

The package is one ES module for a bundler or a browser. Labels, markers and buttons are your own HTML: the engine tells you
where everything is. Give panels that lie over the map the attribute `data-map-ui`, so that a click on them stays theirs.

## The data

| Field | Meaning |
| --- | --- |
| `id`, `name` | A number and the name you show |
| `type` | `cosmic` (worlds on it open through a round portal), `world`, `continent`, `zone`; `micro` and `orphan` for floors and caves that zooming never opens; `dungeon` is left out of the atlas |
| `parentId`, `rectInParent` | The wider map and the place in it: `[x0, y0, x1, y1]`, 0–1 of the parent's picture |
| `art` | The picture as a pyramid of tiles. Level 0 is the whole picture in one tile, level `maxZoom` its native size; `url` takes `{z}`, `{x}`, `{y}` and `{id}` |
| `mask` | Optional picture, white where the map's own land is. A zone then has the shape of its borders, not a rectangle |
| `terrain` | Optional second pyramid, such as an aerial view, drawn once the painted picture runs out of detail |
| `art.paintedLabels`, `art.decor` | Boxes of words and ornaments painted into the picture: they give way when a place opens over them |

`placeMaps` turns the list into boxes of one plane, `mapSet` makes a moment of the timeline from them. All types are in
[`src/maps.ts`](src/maps.ts).

## The engine

| Call | What it does |
| --- | --- |
| `jumpToMap(id)`, `flyToMap(id)` | Shows a map whole, at once or on a flight |
| `jumpToPoint(id, x, y, zoom?)`, `flyToPoint(…)` | Goes to a point of a map, 0–1 of its picture |
| `zoomBy(factor)`, `panBy(dx, dy)`, `up()`, `showWhole()` | Buttons of a page |
| `setMapSet(set)` | Another moment: loads the new picture, then fades it in; the reader stays at the same place. `composeSet` builds a moment from what differs |
| `setCompare({ left, at })` | Two moments side by side with a divider at `at` (0–1) |
| `setEffects(list)`, `highlight(id)` | Glowing places; one child marked as if the pointer were over it |
| `project(x, y)`, `screenBox(box)`, `mapPoint(map, x, y)` | From the plane to the screen, for your labels |
| `setOptions({ alive, reducedMotion, insets })` | Clouds and water, no motion at all, the room your panels take |
| `destroy()` | Frees the GPU memory and every listener |

Events, all optional: `focus` (the way to the map in view), `frame` (every drawn frame), `hover`, `settle` (a good moment to
save the address), `background` (a tap on nothing), `resident` (the first view is complete), `set` (another moment is shown).

Mouse, trackpad, touch and keyboard work on their own: arrows, `+`, `−`, `Home`, `Backspace`.

## Inside

| Part | Files in `src/` |
| --- | --- |
| Frames, the public class | `Farsight.ts` |
| Camera, flights, limits, input | `movingView.ts`, `camera.ts`, `cameraLimits.ts`, `motion.ts`, `gestures.ts` |
| Which maps a frame shows and how sharp | `collect.ts`, `lod.ts`, `focus.ts`, `compose.ts` |
| Drawing | `scenePainter.ts`, `artPainter.ts`, `ground.ts`, `gl.ts`, `shaders.ts` |
| Tiles: order, memory budget, uploads | `tiles.ts`, `terrainIndex.ts`, `pixels.ts` |
| The calm backdrop, colours, masks | `wash.ts`, `tone.ts`, `grade.ts`, `area.ts`, `paper.ts` |

The rules (what is drawn, where the camera may go, when the map in view changes) are pure functions with tests: `npm test`.

## Changes

This repository is generated from the site's own, so a pull request is taken over there by hand and comes back with the next
sync. Issues are welcome.

MIT licence. No game art is included.
