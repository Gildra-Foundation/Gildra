import { foreverTalents, talentClass } from "@/lib/forever/talents/data";

// Only send the selected class. No character data is required for the tree definitions.
export function GET(request: Request) {
  const cls = talentClass(new URL(request.url).searchParams.get("class") ?? "");
  if (!cls) return new Response(null, { status: 404 });
  return Response.json({ cls, snapshot: foreverTalents.snapshot }, {
    headers: { "Cache-Control": "public, max-age=300" },
  });
}
