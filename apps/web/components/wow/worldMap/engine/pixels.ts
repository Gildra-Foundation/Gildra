/** The pictures of the map as bitmaps and pixels: the one place the engine fetches files of its own. */

/** Decoded off the main thread (options to createImageBitmap can send the browser down a slower decode path). */
export async function loadBitmap(url: string, signal?: AbortSignal): Promise<ImageBitmap> {
  // eslint-disable-next-line no-restricted-globals -- a picture, not JSON; tiles are cancelled by the view that left them, not by a deadline
  const response = await fetch(url, { signal, cache: "force-cache" });
  if (!response.ok) throw new Error(String(response.status));
  return createImageBitmap(await response.blob());
}

/**
 * A picture on a small canvas, to read its pixels. `crop`: the picture's real size (a tile may carry empty padding
 * past it); `size`: how big to draw it, from that size.
 */
export async function drawPicture(url: string, size: (w: number, h: number) => readonly [number, number], crop?: readonly [number, number]) {
  const bitmap = await loadBitmap(url);
  const sw = Math.min(bitmap.width, crop?.[0] ?? bitmap.width), sh = Math.min(bitmap.height, crop?.[1] ?? bitmap.height);
  const [w, h] = size(sw, sh);
  const canvas: HTMLCanvasElement | OffscreenCanvas = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(w, h) : Object.assign(document.createElement("canvas"), { width: w, height: h });
  const ctx = canvas.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  ctx?.drawImage(bitmap, 0, 0, sw, sh, 0, 0, w, h);
  bitmap.close?.();
  if (!ctx) throw new Error("2d");
  return { canvas, ctx, w, h, image: ctx.getImageData(0, 0, w, h) };
}
