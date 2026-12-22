/**
 * What a healer really casts: arithmetic over Warcraft Logs fights, without the network. A fight is reduced to its
 * casts and healing by ability; a specialization's page is the average of the fights of its best players.
 */
export type LogMode = "mythic-plus" | "raid";
export type LogEncounter = { id: number; name: string; ru: string };

export const healerEncounters: Readonly<Record<LogMode, readonly LogEncounter[]>> = {
  "mythic-plus": [
    { id: 12993, name: "Altar of Fangs", ru: "Алтарь Клыков" }, { id: 12825, name: "Den of Nalorakk", ru: "Берлога Налоракка" },
    { id: 61762, name: "Kings' Rest", ru: "Гробница королей" }, { id: 12813, name: "Murder Row", ru: "Закоулок душегубов" },
    { id: 112521, name: "Ruby Life Pools", ru: "Рубиновые Омуты Жизни" }, { id: 61877, name: "Temple of Sethraliss", ru: "Храм Сетралисс" },
    { id: 12859, name: "The Blinding Vale", ru: "Слепящая долина" }, { id: 12923, name: "Voidscar Arena", ru: "Арена Шрама Бездны" },
  ],
  raid: [
    { id: 3470, name: "Nek'zali the Soulcoiler", ru: "Нек'зали Душительница Душ" }, { id: 3445, name: "Entombed Sentinels", ru: "Погребенные стражи" },
    { id: 3455, name: "Vashnik the Malignant", ru: "Вашник Тлетворный" }, { id: 3420, name: "Sszorak", ru: "Ссзорак" },
    { id: 3421, name: "The Twin Fangs", ru: "Два Клыка" }, { id: 3429, name: "The Coiled Altar", ru: "Спиральный алтарь" },
    { id: 3497, name: "The Lost Explorers", ru: "Потерявшиеся исследователи" }, { id: 3492, name: "Ula'tek", ru: "Ула'тек" },
  ],
};

/** The healers' names in Warcraft Logs' rankings. */
export const healerLogSpecs: Readonly<Record<string, { className: string; specName: string }>> = {
  "restoration-druid": { className: "Druid", specName: "Restoration" },
  "preservation-evoker": { className: "Evoker", specName: "Preservation" },
  "mistweaver-monk": { className: "Monk", specName: "Mistweaver" },
  "holy-paladin": { className: "Paladin", specName: "Holy" },
  "discipline-priest": { className: "Priest", specName: "Discipline" },
  "holy-priest": { className: "Priest", specName: "Holy" },
  "restoration-shaman": { className: "Shaman", specName: "Restoration" },
};
export const isHealerRotation = (slug: string) => Object.hasOwn(healerLogSpecs, slug);

export type RankedFight = { encounterId: number; player: string; server?: string; code: string; fightId: number };
const text = (value: unknown) => (typeof value === "string" && value ? value : undefined);
const positive = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined);
const record = (value: unknown) => (value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {});
const list = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.map(record) : []);

/** The public fights of a ranking answer, best first. Hidden and anonymous ones have no log to read. */
export function rankedFights(encounterId: number, rankings: unknown): RankedFight[] {
  return list(record(rankings).rankings).flatMap((entry) => {
    const report = record(entry.report), code = text(report.code), fightId = positive(report.fightID), player = text(entry.name);
    if (!code || !fightId || !player || player === "Anonymous") return [];
    const server = text(record(entry.server).name);
    return [{ encounterId, player, ...(server ? { server } : {}), code, fightId }];
  });
}

/** One fight per encounter, a new player each time while there is one: the page is a specialization, not one person. */
export function chooseFights(byEncounter: readonly RankedFight[][]): RankedFight[] {
  const used = new Set<string>();
  return byEncounter.flatMap((fights) => {
    const pick = fights.find((fight) => !used.has(fight.player)) ?? fights[0];
    if (!pick) return [];
    used.add(pick.player);
    return [pick];
  });
}

export type LoggedAbility = { name: string; spellId: number; icon: string };
export type FightLog = {
  encounterId: number; player: string; code: string; fightId: number; seconds: number;
  /** `at`: seconds from the pull to the first cast. */
  casts: Array<LoggedAbility & { count: number; at: number }>;
  opener: string[];
  healing: Array<LoggedAbility & { total: number }>;
};
export type LogAbility = { gameID?: number; name?: string; icon?: string };

/** Not a healer's choice of an ability: the weapon swing, potions and stones, forms, raid buffs, a free fall. */
const ignored = (name: string) => /^(melee|auto attack|shoot|attack|light's potential|liquid luster|glide|prowl|shadowmeld|(cat|bear|travel|moonkin) form|mark of the wild|power word: fortitude|blessing of the bronze|skyfury)$|potion|healthstone|flask|phial/i.test(name);
/** One button under two names in a log. */
const sameButton: Readonly<Record<string, string>> = { "Rejuvenation (Germination)": "Rejuvenation" };
/** Channels that log every tick as a cast: seconds of one press. */
const channels: Readonly<Record<string, number>> = { Tranquility: 8, "Divine Hymn": 8 };
/** It casts by itself for this many seconds: those are not presses. */
const convoke = { name: "Convoke the Spirits", sure: 3.1, longest: 4.3, gap: 0.4 };
const openerLength = 16;

/** A fight's events and healing table cut down to what the page counts. Abilities of one name are one ability. */
export function summarizeFight(fight: RankedFight, times: { startTime: number; endTime: number }, abilities: readonly LogAbility[], events: unknown, healingTable: unknown): FightLog | null {
  const seconds = (times.endTime - times.startTime) / 1000;
  if (!(seconds > 30)) return null;
  const known = new Map(abilities.flatMap((ability) => (ability.gameID && ability.name ? [[ability.gameID, { name: sameButton[ability.name] ?? ability.name, icon: iconName(ability.icon) }] as const] : [])));
  const casts = new Map<string, { icon: string; ids: Map<number, number>; count: number; at: number }>();
  const opener: string[] = [];
  const ordered = list(events).filter((event) => event.type === "cast" && positive(event.timestamp) && positive(event.abilityGameID))
    .sort((a, b) => Number(a.timestamp) - Number(b.timestamp));
  let last = { name: "", at: -1 }, convoked = -Infinity;
  const pressed = new Map<string, number>();
  for (const event of ordered) {
    const id = Number(event.abilityGameID), ability = known.get(id), at = Number(event.timestamp);
    if (!ability || ignored(ability.name)) continue;
    // One press can log several spells of its name at the same moment.
    if (ability.name === last.name && at - last.at < 100) continue;
    const sinceConvoke = (at - convoked) / 1000, own = sinceConvoke < convoke.sure || (sinceConvoke < convoke.longest && at - last.at < convoke.gap * 1000);
    last = { name: ability.name, at };
    if (own) continue;
    if (ability.name === convoke.name) convoked = at;
    if (at - (pressed.get(ability.name) ?? -Infinity) < (channels[ability.name] ?? 0) * 1000) continue;
    pressed.set(ability.name, at);
    const entry = casts.get(ability.name) ?? { icon: ability.icon, ids: new Map<number, number>(), count: 0, at: Math.max(0, (at - times.startTime) / 1000) };
    entry.count += 1;
    entry.ids.set(id, (entry.ids.get(id) ?? 0) + 1);
    casts.set(ability.name, entry);
    if (opener.length < openerLength) opener.push(ability.name);
  }
  if (!casts.size) return null;
  const healing = new Map<string, LoggedAbility & { total: number }>();
  for (const entry of list(record(record(healingTable).data).entries)) {
    const name = text(entry.name), total = positive(entry.total), spellId = positive(entry.guid);
    if (!name || !total || !spellId || ignored(name)) continue;
    const sum = healing.get(name);
    if (sum) sum.total += total;
    else healing.set(name, { name, spellId, icon: iconName(text(entry.abilityIcon)) || known.get(spellId)?.icon || "", total });
  }
  return {
    encounterId: fight.encounterId, player: fight.player, code: fight.code, fightId: fight.fightId, seconds,
    casts: [...casts].map(([name, { icon, ids, count, at }]) => ({ name, icon, spellId: [...ids].sort((a, b) => b[1] - a[1])[0][0], count, at })),
    opener,
    healing: [...healing.values()],
  };
}
const iconName = (icon: string | undefined) => (icon ?? "").toLowerCase().replace(/\.(jpg|png)$/, "");

export type CastRow = LoggedAbility & {
  perMinute: number;
  /** Of all casts, 0–1. */
  share: number;
  /** Average seconds between two uses. */
  every: number;
  /** Usual second of the first use. */
  first: number;
};
export type HealingRow = LoggedAbility & { share: number };
export type HealerProfile = {
  casts: CastRow[];
  cooldowns: CastRow[];
  healing: HealingRow[];
  opener?: { abilities: LoggedAbility[]; player: string; encounterId: number; code: string; fightId: number };
};

/** Fewer fights than this say more about the player than about the specialization. */
export const minimumFights = 3;
/** Used less often than this an ability is a cooldown, not a part of the cycle. */
const cooldownSeconds = 40;
/** Used less often than this it is an answer to a rare accident. */
const rareSeconds = 400, cooldownRows = 14;
const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b), middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

/** Buttons without a cooldown: pressed rarely they are a filler, not a cooldown. */
const withoutCooldown = new Set([
  "Smite", "Holy Nova", "Shadow Word: Pain", "Flash Heal", "Plea", "Lightning Bolt", "Chain Lightning", "Chain Heal", "Healing Wave", "Earth Shield", "Ghost Wolf",
  "Wrath", "Starfire", "Moonfire", "Sunfire", "Regrowth", "Rejuvenation", "Holy Light", "Flash of Light", "Living Flame", "Disintegrate",
  "Vivify", "Enveloping Mist", "Soothing Mist", "Tiger Palm", "Spinning Crane Kick",
]);

/** A passive talent whose name is also the button it changes: pressed by hand. */
const pressedPassives = new Set(["Shadow Mend", "Merithra's Blessing", "Stormstream Totem"]);

/**
 * The average of the fights: every fight weighs the same, an ability must be used in half of them.
 * `passive`: names of the specialization's passive talents; a log writes what they do by themselves as casts.
 */
export function healerProfile(logs: readonly FightLog[], passive: ReadonlySet<string> = new Set()): HealerProfile | null {
  if (logs.length < minimumFights) return null;
  const fights = logs.map((fight) => ({ ...fight, casts: fight.casts.filter(({ name }) => !passive.has(name) || pressedPassives.has(name)) })).filter((fight) => fight.casts.length);
  if (!fights.length) return null;
  const names = new Set(fights.flatMap((fight) => fight.casts.map((cast) => cast.name)));
  const rows = [...names].flatMap((name): CastRow[] => {
    const used = fights.flatMap((fight) => {
      const cast = fight.casts.find((entry) => entry.name === name);
      return cast ? [{ cast, fight }] : [];
    });
    if (used.length * 2 < fights.length) return [];
    const { spellId, icon } = used[0].cast;
    return [{
      name, spellId, icon,
      perMinute: used.reduce((sum, { cast, fight }) => sum + cast.count / fight.seconds * 60, 0) / used.length,
      share: used.reduce((sum, { cast, fight }) => sum + cast.count / fight.casts.reduce((all, entry) => all + entry.count, 0), 0) / fights.length,
      every: used.reduce((sum, { fight }) => sum + fight.seconds, 0) / used.reduce((sum, { cast }) => sum + cast.count, 0),
      first: median(used.map(({ cast }) => cast.at)),
    }];
  });
  if (!rows.length) return null;
  const healed = new Map<string, HealingRow>();
  const withHealing = fights.filter((fight) => fight.healing.length);
  for (const fight of withHealing) {
    const total = fight.healing.reduce((sum, entry) => sum + entry.total, 0);
    for (const { name, spellId, icon, total: amount } of fight.healing) {
      const row = healed.get(name) ?? { name, spellId, icon, share: 0 };
      row.share += amount / total / withHealing.length;
      healed.set(name, row);
    }
  }
  const byName = new Map(rows.map((row) => [row.name, row]));
  const first = fights[0], opening = first.opener.flatMap((name) => byName.get(name) ?? []).slice(0, 10).map(({ name, spellId, icon }) => ({ name, spellId, icon }));
  return {
    casts: rows.filter((row) => row.every < cooldownSeconds).sort((a, b) => b.perMinute - a.perMinute),
    cooldowns: rows.filter((row) => row.every >= cooldownSeconds && row.every <= rareSeconds && !withoutCooldown.has(row.name)).sort((a, b) => a.every - b.every).slice(0, cooldownRows),
    healing: [...healed.values()].filter((row) => row.share >= 0.01).sort((a, b) => b.share - a.share).slice(0, 12),
    ...(opening.length >= 4 ? { opener: { abilities: opening, player: first.player, encounterId: first.encounterId, code: first.code, fightId: first.fightId } } : {}),
  };
}
