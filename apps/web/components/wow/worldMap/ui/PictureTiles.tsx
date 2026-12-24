import type { ComponentProps } from "react";
import type { PictureTile } from "@/components/wow/worldMap/engine/tiles";

/** A map's picture as plain image tiles. They overlap by a pixel: scaled, their edges would leave hairline seams. */
export function PictureTiles({ tiles, ...img }: { tiles: PictureTile[] } & Pick<ComponentProps<"img">, "loading" | "fetchPriority">) {
  return tiles.map((tile) => (
    // eslint-disable-next-line @next/next/no-img-element -- map tiles: exact pixel grid, no optimizer
    <img key={tile.src} src={tile.src} alt="" decoding="async" draggable={false} {...img}
      style={{ left: `${tile.left * 100}%`, top: `${tile.top * 100}%`, width: `calc(${tile.width * 100}% + 1px)`, height: `calc(${tile.height * 100}% + 1px)` }} />
  ));
}
