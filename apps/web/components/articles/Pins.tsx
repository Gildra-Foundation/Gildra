"use client";
import { useEffect, useRef, useState } from "react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import {
  levelSize,
  levelTiles,
  tileUrl,
} from "@/components/wow/worldMap/engine/tiles";
import type { MapArt } from "@/lib/wow/worldMap/types";
import { p, type Lang } from "@/lib/i18n-paths";
import s from "./blocks.module.css";

export type Pin = { x: number; y: number; name: string };
export type Location = { id: number; name: string; slug: string };
export function mapLink(lang: Lang, map: Location, pins: Pin[]) {
  const params = new URLSearchParams();
  for (const pin of pins)
    params.append("pin", [pin.x, pin.y, pin.name].join(","));
  return (
    p(lang, "/wow/map/" + map.id + "-" + map.slug) +
    "?" +
    params.toString().replaceAll("(", "%28").replaceAll(")", "%29")
  );
}
export function readPins(params: URLSearchParams): Pin[] {
  return params
    .getAll("pin")
    .slice(0, 12)
    .flatMap((v) => {
      const [x, y, ...rest] = v.split(",");
      if (!x || !y || !(+x >= 0 && +x <= 100 && +y >= 0 && +y <= 100))
        return [];
      return [{ x: +x, y: +y, name: rest.join(",").slice(0, 90) }];
    });
}
export function Pins({
  lang,
  id,
  pins,
  add,
}: {
  lang: Lang;
  id: number;
  pins: Pin[];
  add?: (x: number, y: number) => void;
}) {
  const ru = lang === "ru";
  const [map, setMap] = useState<Location & { art: MapArt }>();
  const [failed, fail] = useState(false);
  const [zoom, scale] = useState(1);
  const [active, focus] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/wow/articles/maps?lang=" + lang + "&id=" + id, {
      signal: controller.signal,
    })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(setMap)
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [id, lang]);
  const selected = pins[active] ?? pins[0];
  function center(i: number, z: number) {
    focus(i);
    scale(z);
    requestAnimationFrame(() => {
      const b = box.current,
        point = pins[i];
      if (!b || !point) return;
      b.scrollTo({
        left: (b.scrollWidth * point.x) / 100 - b.clientWidth / 2,
        top: (b.scrollHeight * point.y) / 100 - b.clientHeight / 2,
      });
    });
  }
  if (failed) return <p>{ru ? "Карта недоступна" : "Map unavailable"}</p>;
  if (!map)
    return <p role="status">{ru ? "Загрузка карты…" : "Loading map…"}</p>;
  const { art } = map;
  let z = art.maxZoom;
  while (z > 0 && levelSize(art, z)[0] > 1600) z--;
  const [w, h] = levelSize(art, z),
    [cols, rows] = levelTiles(art, z),
    size = art.tileSize;
  return (
    <section className={s.block} aria-label={map.name}>
      <div className={s.row}>
        <a href={p(lang, "/wow/map/" + id + "-" + map.slug)}>{map.name}</a>
        {[1, 2, 3].map((n) => (
          <AtlasButton
            key={n}
            size="sm"
            aria-pressed={zoom === n}
            onClick={() => center(active, n)}
          >
            {n}×
          </AtlasButton>
        ))}
      </div>
      <div
        className={s.viewport}
        ref={box}
        style={{ aspectRatio: w + "/" + h }}
      >
        <div
          className={s.plane}
          data-edit={add ? true : undefined}
          style={{ width: zoom * 100 + "%", aspectRatio: w + "/" + h }}
          onClick={(e) => {
            if (!add) return;
            const rect = e.currentTarget.getBoundingClientRect();
            add(
              Math.round(((e.clientX - rect.left) * 1000) / rect.width) / 10,
              Math.round(((e.clientY - rect.top) * 1000) / rect.height) / 10,
            );
          }}
        >
          {Array.from({ length: cols * rows }, (_, i) => {
            const x = i % cols,
              y = Math.floor(i / cols);
            return (
              <img
                key={i}
                alt=""
                draggable={false}
                src={tileUrl(art, id, z, x, y)}
                style={{
                  left: (x * size * 100) / w + "%",
                  top: (y * size * 100) / h + "%",
                  width: (Math.min(size, w - x * size) * 100) / w + "%",
                  height: (Math.min(size, h - y * size) * 100) / h + "%",
                }}
              />
            );
          })}
          {pins.map((pt, i) => (
            <button
              type="button"
              className={s.pin}
              key={i}
              style={{ left: pt.x + "%", top: pt.y + "%" }}
              aria-label={i + 1 + ". " + pt.name}
              aria-pressed={pt === selected}
              onClick={(e) => {
                e.stopPropagation();
                center(i, zoom);
              }}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>
      {selected && (
        <div className={s.row}>
          <strong>{selected.name}</strong>
          <span>
            {selected.x} · {selected.y}
          </span>
        </div>
      )}
      {pins.length > 1 && (
        <div className={s.row}>
          {pins.map((pt, i) => (
            <AtlasButton
              size="sm"
              key={i}
              aria-pressed={pt === selected}
              onClick={() => center(i, zoom)}
            >
              {i + 1}. {pt.name}
            </AtlasButton>
          ))}
        </div>
      )}
    </section>
  );
}
