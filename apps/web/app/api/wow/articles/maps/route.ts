import { requireArticles } from "@/lib/articles/access";
import { worldMapBundle } from "@/lib/wow/worldMap/data.server";
export const dynamic = "force-dynamic";
export function GET(req: Request) {
  requireArticles();
  const params = new URL(req.url).searchParams;
  const lang = params.get("lang") === "ru" ? "ru" : "en";
  const id = Number(params.get("id"));
  const maps = worldMapBundle(lang).maps.filter((m) => m.art && m.page);
  if (!id)
    return Response.json(
      maps
        .map(({ id, name, slug }) => ({ id, name, slug }))
        .sort((a, b) => a.name.localeCompare(b.name, lang)),
      { headers: { "Cache-Control": "public,max-age=3600" } },
    );
  const map = maps.find((m) => m.id === id);
  if (!map?.art) return new Response(null, { status: 404 });
  const { width, height, tileSize, maxZoom, url } = map.art;
  return Response.json(
    {
      id,
      name: map.name,
      slug: map.slug,
      art: { width, height, tileSize, maxZoom, url },
    },
    { headers: { "Cache-Control": "public,max-age=3600" } },
  );
}
