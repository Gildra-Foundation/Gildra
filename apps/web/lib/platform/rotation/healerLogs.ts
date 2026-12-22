import "server-only";
import { unstable_cache } from "next/cache";
import { graphql, rateLimit, Skip, warcraftLogsConfigured } from "@/lib/games/wow/warcraftLogsClient";
import {
  chooseFights, healerEncounters, healerLogSpecs, healerProfile, rankedFights, summarizeFight,
  type FightLog, type HealerProfile, type LogAbility, type LogMode, type RankedFight,
} from "./healerLogModel";

/**
 * The healers' rotation from the logs of their best players: the simulation has no healers. The best ranked fight of
 * each dungeon and raid boss of the season is read once (a finished fight never changes) and kept for 30 days; the
 * specialization's average lives in memory for a day and is renewed behind the visitor's back.
 */
export type HealerLogs = Partial<Record<LogMode, HealerProfile>>;

const timeoutMs = 15_000, parallel = 4;
const day = 24 * 60 * 60_000, retry = 10 * 60_000;

async function rankings(slug: string, mode: LogMode): Promise<RankedFight[]> {
  const spec = healerLogSpecs[slug], encounters = healerEncounters[mode];
  const ask = async (options: string) => {
    const fields = encounters.map(({ id }) => `e${id}:encounter(id:${id}){characterRankings(className:"${spec.className}",specName:"${spec.specName}",page:1${options})}`);
    const data = await graphql<{ worldData: Record<string, { characterRankings?: unknown } | null> }>(`{worldData{${fields.join(" ")}} ${rateLimit}}`, {}, timeoutMs);
    return encounters.map(({ id }) => rankedFights(id, data.worldData[`e${id}`]?.characterRankings).slice(0, 12));
  };
  if (mode === "mythic-plus") return chooseFights(await ask(""));
  const mythic = await ask(",metric:hps,difficulty:5");
  // A boss no healer of the specialization has a public Mythic log of yet: Heroic.
  const heroic = mythic.some((fights) => !fights.length) ? await ask(",metric:hps,difficulty:4") : [];
  return chooseFights(mythic.map((fights, index) => (fights.length ? fights : heroic[index] ?? [])));
}

const fightQuery = `query($c:String!,$f:[Int]!){reportData{report(code:$c){
  fights(fightIDs:$f){startTime endTime}
  masterData(translate:true){abilities{gameID name icon} actors(type:"Player"){id name server subType}}
}} ${rateLimit}}`;
const castsQuery = `query($c:String!,$f:[Int]!,$s:Int!){reportData{report(code:$c){
  casts:events(dataType:Casts,fightIDs:$f,sourceID:$s,limit:10000){data}
  healing:table(dataType:Healing,fightIDs:$f,sourceID:$s)
}} ${rateLimit}}`;

const readFight = unstable_cache(async (fight: RankedFight, className: string): Promise<FightLog | null> => {
  type Head = { fights?: Array<{ startTime: number; endTime: number }>; masterData?: { abilities?: LogAbility[]; actors?: Array<{ id: number; name: string; server?: string; subType?: string }> } };
  const variables = { c: fight.code, f: [fight.fightId] };
  const head = (await graphql<{ reportData: { report: Head | null } }>(fightQuery, variables, timeoutMs)).reportData.report;
  const times = head?.fights?.[0];
  const namesakes = (head?.masterData?.actors ?? []).filter((actor) => actor.name === fight.player && (!actor.subType || actor.subType === className));
  const actor = namesakes.find((entry) => entry.server === fight.server) ?? namesakes[0];
  if (!times || !actor) return null;
  const body = (await graphql<{ reportData: { report: { casts?: { data?: unknown }; healing?: unknown } | null } }>(castsQuery, { ...variables, s: actor.id }, timeoutMs)).reportData.report;
  return summarizeFight(fight, times, head?.masterData?.abilities ?? [], body?.casts?.data, body?.healing);
}, ["healer-rotation-fight", "v1"], { revalidate: 30 * 24 * 60 * 60, tags: ["healer-rotation"] });

async function readMode(slug: string, mode: LogMode): Promise<{ profile: HealerProfile | null; complete: boolean }> {
  const log = (error: unknown) => { if (!(error instanceof Skip)) console.error(`Healer logs unavailable (${slug}, ${mode})`, error); };
  let chosen: RankedFight[];
  try { chosen = await rankings(slug, mode); } catch (error) { log(error); return { profile: null, complete: false }; }
  const fights = new Array<FightLog | null>(chosen.length).fill(null);
  let cursor = 0, complete = true;
  await Promise.all(Array.from({ length: parallel }, async () => {
    while (cursor < chosen.length) {
      const index = cursor++;
      try { fights[index] = await readFight(chosen[index], healerLogSpecs[slug].className); } catch (error) { log(error); complete = false; }
    }
  }));
  return { profile: healerProfile(fights.filter((fight): fight is FightLog => Boolean(fight))), complete };
}

type Entry = { value: HealerLogs | null; expires: number };
const known = new Map<string, Entry>();
const running = new Map<string, Promise<HealerLogs | null>>();

async function refresh(slug: string): Promise<HealerLogs | null> {
  const [dungeons, raid] = [await readMode(slug, "mythic-plus"), await readMode(slug, "raid")];
  const fresh: HealerLogs = { ...(dungeons.profile ? { "mythic-plus": dungeons.profile } : {}), ...(raid.profile ? { raid: raid.profile } : {}) };
  // What failed this time keeps its last answer.
  const value = { ...known.get(slug)?.value, ...fresh };
  const answer = Object.keys(value).length ? value : null;
  known.set(slug, { value: answer, expires: Date.now() + (dungeons.complete && raid.complete ? day : retry) });
  return answer;
}

/** Whether the page has something to show: closed to search engines without the logs. Never waits for them. */
export const healerLogsOpen = (slug: string) => warcraftLogsConfigured() && known.get(slug)?.value !== null;

/** The specialization's casts from real fights, or null when no log can be read. */
export async function loadHealerLogs(slug: string): Promise<HealerLogs | null> {
  if (!Object.hasOwn(healerLogSpecs, slug) || !warcraftLogsConfigured()) return null;
  const entry = known.get(slug);
  if (entry && entry.expires > Date.now()) return entry.value;
  const request = running.get(slug) ?? refresh(slug).finally(() => running.delete(slug));
  running.set(slug, request);
  return entry?.value ?? request;
}
