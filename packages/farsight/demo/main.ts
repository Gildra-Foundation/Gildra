import { composeSet, Farsight, mapSet, placeMaps, type AtlasMap, type FrameInfo, type MapArt, type MapSource } from "../src";

/** The whole of a page around the engine: names on the map, the way back up, zoom buttons, another moment of the timeline. */
const at = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const stage = at("stage"), names = at("names"), way = at("way"), eraButton = at<HTMLButtonElement>("era");
const zoomIn = at<HTMLButtonElement>("in"), zoomOut = at<HTMLButtonElement>("out");

type World = { maps: MapSource[]; before: Array<{ id: number; art: MapArt }> };

async function start() {
  const answer = await fetch("world/maps.json");
  if (!answer.ok) throw new Error("The world is not painted yet: run `npm run world`.");
  const { maps, before } = (await answer.json()) as World;

  // Today's maps, and the same places before the sea rose: only the pictures that differ.
  const today = mapSet("today", placeMaps(maps).values());
  const own = before.map(({ id, art }) => ({ ...(today.maps.get(id) as AtlasMap), art }));
  const past = composeSet("before", today, [{ only: null, own }]);

  const engine = new Farsight(at<HTMLCanvasElement>("map"), stage, today, { focus: showWay, frame: follow }, {
    reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
    insets: { top: 60, right: 12, bottom: 12, left: 12 },
  });
  // #10 opens map 10 at once; the first map otherwise.
  const asked = Number(location.hash.slice(1));
  engine.jumpToMap(today.maps.has(asked) ? asked : 1);

  zoomIn.onclick = () => engine.zoomBy(2);
  zoomOut.onclick = () => engine.zoomBy(0.5);
  eraButton.onclick = () => {
    const back = eraButton.getAttribute("aria-pressed") !== "true";
    eraButton.setAttribute("aria-pressed", String(back));
    engine.setMapSet(back ? past : today);
  };

  function showWay(chain: AtlasMap[]) {
    way.replaceChildren(...chain.map((map, i) => {
      const button = document.createElement("button");
      button.textContent = map.name;
      button.onclick = () => engine.flyToMap(map.id);
      if (i === chain.length - 1) button.setAttribute("aria-current", "location");
      return button;
    }));
  }

  /** Every place one level down keeps its name at its middle while there is room for it. */
  const labels = new Map<number, HTMLSpanElement>();
  function follow({ focus, room, width, height }: FrameInfo) {
    zoomIn.disabled = room !== undefined && room.in < 0.01;
    zoomOut.disabled = room !== undefined && room.out < 0.01;
    const shown = new Set(focus.children);
    for (const [id, label] of labels) if (!shown.has(id)) { label.remove(); labels.delete(id); }
    for (const id of shown) {
      const map = engine.maps.get(id);
      if (!map) continue;
      let label = labels.get(id);
      if (!label) {
        label = document.createElement("span");
        label.textContent = map.name;
        names.append(label);
        labels.set(id, label);
      }
      const [x0, y0, x1, y1] = engine.screenBox(map.frame), x = (x0 + x1) / 2, y = (y0 + y1) / 2;
      label.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      label.classList.toggle("on", x > 0 && y > 0 && x < width && y < height && x1 - x0 > 20);
    }
  }
}

start().catch((error: Error) => {
  at("trouble").textContent = error.message;
  at("trouble").hidden = false;
});
