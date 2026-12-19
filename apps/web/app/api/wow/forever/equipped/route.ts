import { foreverRecord } from "@/lib/forever/database/server";

export async function GET(request: Request) {
  const ids = new URL(request.url).searchParams.get("items")?.split(",").map(Number);
  if (!ids?.length || ids.length > 17 || ids.some(id => !Number.isSafeInteger(id) || id <= 0))
    return new Response(null,{status:400});
  const names = await Promise.all(ids.map(async id => [id, (await foreverRecord("item",id))?.name]));
  return Response.json(Object.fromEntries(names),{headers:{"Cache-Control":"private, no-store"}});
}
