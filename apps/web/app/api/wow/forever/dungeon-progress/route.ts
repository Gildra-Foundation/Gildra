import entrances from "@/data/wow/mythic-reviews/entrances.json";
import { auth } from "@/auth";
import { gearOwner } from "@/lib/wow/gear/owner";
import { withDungeonStore } from "@/lib/wow/dungeonStorage";
import entries from "@/components/wow/forever/dungeonEntry.json";

const reply = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

function ids(value: unknown, limit: number) {
  return Array.isArray(value) && value.length <= 512 && new Set(value).size === value.length &&
    value.every(id => Number.isSafeInteger(id) && id >= 0 && id < limit);
}
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
    (origin && (!URL.canParse(origin) || new URL(origin).host !== host))) return reply({}, 403);
  const owner = gearOwner(await auth());
  if (!owner) return reply({}, 401);
  if (!request.headers.get("content-type")?.startsWith("application/json") ||
      Number(request.headers.get("content-length")) > 262144) return reply({}, 400);
  const raw = await request.text();
  if (raw.length > 262144) return reply({}, 413);
  try {
    const { slug, version, run, collected } = JSON.parse(raw) ?? {};
    const retail = typeof slug === "string" && slug.startsWith("midnight-season-2:") && Object.hasOwn(entrances, slug.slice("midnight-season-2:".length));
    if (typeof slug !== "string" || (!retail && !Object.hasOwn(entries, slug))) return reply({}, 400);
    return withDungeonStore(owner, slug, (saved, save) => {
      const now = Date.now();
      const current = saved ?? { version: null };
      if (run === undefined) return reply(current);
      const time = (t: number) => Number.isSafeInteger(t) && t > 0 && t <= now + 300000;
      if (!ids(run?.done, 512) || !ids(collected, 10000000) ||
          ((run.started !== undefined || run.done.length) && !time(run.started)) ||
          (run.finished !== undefined && (!time(run.finished) || !run.started || run.finished < run.started))) return reply({}, 400);
      if (version !== current.version) return reply({}, 409);
      const { started, finished, done, history = [] } = run;
      if (!Array.isArray(history) || history.length > 8000 || !history.every(h =>
        Array.isArray(h) && h.length === 2 && time(h[0]) && time(h[1]) && h[1] >= h[0])) return reply({}, 400);
      save({ run: { started, finished, done, history }, collected, savedAt: now, version: crypto.randomUUID() });
      return reply({ ok: true });
    });
  } catch (error) { return reply({}, error instanceof SyntaxError ? 400 : 503); }
}
