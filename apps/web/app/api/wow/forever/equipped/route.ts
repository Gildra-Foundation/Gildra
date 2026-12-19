import { foreverRecord } from "@/lib/forever/database/server";

export async function GET(request: Request) {
  const ids = new URL(request.url).searchParams.get("items")?.split(",").map(Number);
  if (!ids?.length || ids.length > 17 || ids.some(id => !Number.isSafeInteger(id) || id <= 0))
    return new Response(null,{status:400});
  const names = await Promise.all([...new Set(ids)].map(async id => {
    const record = await foreverRecord("item",id);
    if (!record) return [id,null];
    const {name,icon,localIcon,quality,level,attributes,requiredLevel} = record;
    return [id,{...name,icon,localIcon,quality,level,attributes,requiredLevel}];
  }));
  return Response.json(Object.fromEntries(names),{headers:{"Cache-Control":"private, no-store"}});
}
