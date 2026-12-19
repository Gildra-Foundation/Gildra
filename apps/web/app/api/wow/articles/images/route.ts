import { role, origin } from "@/lib/articles/access";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
const limit = 6 * 1024 * 1024;
export async function POST(request: Request) {
  if (request.headers.get("origin") !== origin || !(await role()))
    return new Response(null, { status: 403 });
  const size = Number(request.headers.get("content-length"));
  if (!size || size > limit) return new Response(null, { status: 413 });
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(
      request.headers.get("content-type") || "",
    )
  )
    return new Response(null, { status: 415 });
  let bytes: Buffer;
  try {
    const raw = Buffer.from(await request.arrayBuffer());
    if (raw.length > limit) return new Response(null, { status: 413 });
    const img = sharp(raw, { limitInputPixels: 24000000 });
    const info = await img.metadata();
    if (
      !["jpeg", "png", "webp"].includes(info.format || "") ||
      (info.pages ?? 1) > 1
    )
      return new Response(null, { status: 415 });
    bytes = await img
      .rotate()
      .resize({
        width: 2000,
        height: 2000,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 86 })
      .toBuffer();
  } catch {
    return new Response(null, { status: 415 });
  }
  const dir = join(process.env.ARTICLE_DIR!, "images");
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const id = randomUUID() + ".webp";
  await writeFile(join(dir, id), bytes, { flag: "wx", mode: 0o600 });
  return Response.json({ url: origin + "/api/wow/articles/images/" + id });
}
