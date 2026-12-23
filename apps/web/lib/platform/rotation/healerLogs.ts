import "server-only";
import { unstable_cache } from "next/cache";
import { after } from "next/server";
import snapshot from "@/data/wow/rotation/healers.json";
import { graphql, rateLimit, Skip, warcraftLogsConfigured, warcraftLogsRoom, warcraftLogsSpent } from "@/lib/games/wow/warcraftLogsClient";
import { getMidnightTalentData } from "@/lib/talentCalculatorData";
import { getTalentSpecTheme } from "@/lib/talentSpecThemes";
import {
  chooseFights, healerEncounters, healerLogSpecs, healerProfile, rankedFights, summarizeFight,
  type FightLog, type HealerProfile, type LogAbility, type LogMode, type RankedFight,
} from "./healerLogModel";
import { withDeadline } from "@/lib/withDeadline";

/**
 * The healers' rotation from the logs of their best players: the simulation has no healers. The best ranked fight of
 * each dungeon and raid boss of the season is read once (a finished fight never changes) and kept for 30 days. A
 * visitor gets the committed answer (data/wow/rotation/healers.json, written by scripts/snapshot-healer-rotations.mjs)
 * at once; when it is older than three days a new one is read after the response and lives in memory.
 */
export type HealerLogs = Partial<Record<LogMode, HealerProfile>>;

const timeoutMs = 15_000, parallel = 4;
/** Renewing an answer nobody waits for leaves half of the hour's points to the run pages. */
const backgroundShare = 0.5;
const fresh = 3 * 24 * 60 * 60_000, retry = 60 * 60_000, retryEmpty = 5 * 60_000;
/** Reports get deleted or closed: so many unreadable fights of eight still make a full answer. */
const unreadable = 2;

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
}, ["healer-rotation-fight", "v2"], { revalidate: 30 * 24 * 60 * 60, tags: ["healer-rotation"] });

/** English names of the passive talents, both hero trees. */
async function passiveTalents(slug: string): Promise<Set<string>> {
  const theme = getTalentSpecTheme(slug), active = new Set<string>(), passive = new Set<string>();
  for (const path of theme?.heroPaths ?? []) {
    const { trees } = await getMidnightTalentData(slug, path.id, "en");
    for (const choice of Object.values(trees).flatMap((tree) => tree.nodes).flatMap((node) => node.choices)) (choice.talentType === "passive" ? passive : active).add(choice.name);
  }
  for (const name of active) passive.delete(name);
  return passive;
}

async function readMode(slug: string, mode: LogMode, passive: ReadonlySet<string>, share: number): Promise<{ profile: HealerProfile | null; complete: boolean }> {
  const log = (error: unknown) => { if (!(error instanceof Skip)) console.error(`Healer logs unavailable (${slug}, ${mode})`, error); };
  let chosen: RankedFight[];
  const room = () => { if (!warcraftLogsRoom(share)) throw new Skip("Warcraft Logs points left to the visitors"); };
  try { room(); chosen = await rankings(slug, mode); } catch (error) { log(error); return { profile: null, complete: false }; }
  const fights = new Array<FightLog | null>(chosen.length).fill(null);
  let cursor = 0, failed = 0, skipped = false;
  await Promise.all(Array.from({ length: parallel }, async () => {
    while (cursor < chosen.length) {
      const index = cursor++;
      try { room(); fights[index] = await readFight(chosen[index], healerLogSpecs[slug].className); } catch (error) {
        log(error);
        if (error instanceof Skip) skipped = true;
        else failed += 1;
      }
    }
  }));
  return { profile: healerProfile(fights.filter((fight): fight is FightLog => Boolean(fight)), passive), complete: !skipped && failed <= unreadable };
}

type Entry = { value: HealerLogs | null; readAt: number; expires: number };
type Snapshot = Record<string, { readAt: string; logs: HealerLogs }>;
// One store for the process: the pages and the API route are separate bundles, each with its own copy of this module.
const shared = globalThis as { healerLogsKnown?: Map<string, Entry> };
const known = shared.healerLogsKnown ??= new Map<string, Entry>(Object.entries(snapshot as unknown as Snapshot).map(([slug, { readAt, logs }]) => [slug, { value: logs, readAt: Date.parse(readAt), expires: Date.parse(readAt) + fresh }]));
const running = new Map<string, Promise<HealerLogs | null>>();

async function refresh(slug: string): Promise<HealerLogs | null> {
  const old = known.get(slug);
  let answer = old?.value ?? null, complete = false;
  try {
    const passive = await passiveTalents(slug), share = old?.value ? backgroundShare : 1;
    const dungeons = await readMode(slug, "mythic-plus", passive, share), raid = await readMode(slug, "raid", passive, share);
    complete = dungeons.complete && raid.complete;
    // What failed this time keeps its last answer.
    if (dungeons.profile || raid.profile) answer = { ...answer, ...(dungeons.profile ? { "mythic-plus": dungeons.profile } : {}), ...(raid.profile ? { raid: raid.profile } : {}) };
  } catch (error) { console.error(`Healer logs unavailable (${slug})`, error); }
  console.info(`Healer logs ${slug}: ${complete ? "read" : answer ? "in part" : "nothing"}, ${warcraftLogsSpent()}`);
  known.set(slug, { value: answer, readAt: complete ? Date.now() : old?.readAt ?? 0, expires: Date.now() + (complete ? fresh : answer ? retry : retryEmpty) });
  return answer;
}
function refreshOnce(slug: string) {
  const request = running.get(slug) ?? withDeadline(refresh(slug), 300_000, `Healer logs ${slug}`).catch((error) => { console.error(error); return known.get(slug)?.value ?? null; }).finally(() => running.delete(slug));
  running.set(slug, request);
  return request;
}

/** Whether the page has something to show: closed to search engines without the logs. Never waits for them. */
export const healerLogsOpen = (slug: string) => (known.has(slug) ? known.get(slug)!.value !== null : warcraftLogsConfigured());

/** The specialization's casts from real fights, or null when there is no log to read. */
export async function loadHealerLogs(slug: string): Promise<HealerLogs | null> {
  if (!Object.hasOwn(healerLogSpecs, slug)) return null;
  const entry = known.get(slug);
  if (!warcraftLogsConfigured() || (entry && entry.expires > Date.now())) return entry?.value ?? null;
  if (!entry?.value) return refreshOnce(slug);
  after(() => refreshOnce(slug));
  return entry.value;
}

/** Every complete answer this server has: the source of the committed file. */
export const knownHealerLogs = (): Snapshot => Object.fromEntries([...known].flatMap(([slug, { value, readAt }]) => (value && readAt ? [[slug, { readAt: new Date(readAt).toISOString(), logs: value }]] : [])));
