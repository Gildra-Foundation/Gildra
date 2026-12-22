/** What a player does about a mechanic, in one word. Read from the mechanic's own response text. */
export type RaidMechanicTag =
  | "interrupt" | "stun" | "dispel" | "dodge" | "spread" | "moveOut" | "soak" | "stack" | "position"
  | "adds" | "tank" | "swap" | "frontal" | "heal" | "defensive" | "burst";

export const raidMechanicTags: Record<string, Record<string, readonly RaidMechanicTag[]>> = {
  "imperator-averzian": { collapse: ["soak"], bulwark: ["interrupt", "adds"], "small-adds": ["adds", "stun"], phalanx: ["dodge"], wounds: ["swap"] },
  vorasius: { tank: ["swap"], aftershock: ["dodge"], bugs: ["adds"], beam: ["dodge"] },
  "fallen-king-salhadaar": { spheres: ["adds"], images: ["interrupt", "stun"], marks: ["moveOut", "heal"], beams: ["dodge", "defensive"], swap: ["swap"] },
  "vaelgor-ezzorak": { breath: ["moveOut", "dispel"], adds: ["spread", "interrupt", "stun"], beam: ["tank"], gloom: ["soak"], swap: ["swap"], intermission: ["stack", "adds"] },
  "lightblinded-vanguard": { auras: ["position"], shield: ["burst", "interrupt"], circles: ["spread", "dispel"], sentence: ["spread", "soak"], tyr: ["heal"], judgment: ["swap"] },
  "crown-of-the-cosmos": { sentinels: ["adds"], arrow: ["position"], expulsion: ["moveOut", "defensive"], grasp: ["position"], corona: ["heal"], gravity: ["dodge"], duo: ["swap"], end: ["burst"] },
  chimaerus: { upheaval: ["soak"], shroud: ["adds"], fear: ["interrupt"], "fear-rescue": ["dispel"], horror: ["tank"], tear: ["frontal"], sickness: ["heal"], miasma: ["moveOut", "dispel"], consume: ["adds", "heal"], flight: ["dodge", "adds"] },
  beloren: { colours: ["position"], dive: ["moveOut", "soak"], "light-eruption": ["interrupt"], "void-eruption": ["interrupt"], echoes: ["dodge"], edict: ["tank", "frontal"], burns: ["heal"], drop: ["moveOut"], rebirth: ["burst"], quills: ["soak"] },
  "midnight-falls": { runes: ["position"], matrices: ["interrupt"], crystals: ["adds", "heal"], lance: ["swap"], quasar: ["dodge"], eclipse: ["heal", "dodge"], starsplinter: ["spread"], cores: ["position"], light: ["stack"], archangel: ["stack"], constellation: ["dodge"], tears: ["soak"], siphon: ["soak"] },
  rotmire: { awaken: ["dodge", "adds"], poison: ["interrupt"], bloom: ["adds"], shrooms: ["adds"], vines: ["moveOut"], fist: ["swap"], pustules: ["heal"] },
  "nekzali-the-soulcoiler": { amani: ["adds"], rend: ["moveOut", "dispel"], barrage: ["tank"], strikes: ["swap"], ignition: ["dodge", "defensive"], pyre: ["soak"], cremation: ["moveOut"], finish: ["burst"] },
  "entombed-sentinels": { balance: ["position"], separate: ["position"], toxins: ["position"], coagulation: ["adds"], droplets: ["soak"], return: ["dodge"], miasma: ["soak"], blood: ["dispel"], tank: ["swap"] },
  "the-lost-explorers": { fish: ["position"], flames: ["interrupt"], nova: ["moveOut"], shell: ["dodge"], bomb: ["moveOut", "dodge"], leaps: ["soak"], volley: ["spread"], tank: ["swap"], balance: ["position"], separation: ["position"] },
  "vashnik-the-malignant": { imbibe: ["position"], adds: ["adds"], bloodslime: ["adds"], shadow: ["adds", "stun"], burning: ["adds", "heal"], froth: ["spread"], exploding: ["dispel"], siphon: ["stack"], stygian: ["heal"], fangs: ["swap"], catalyst: ["soak"] },
  sszorak: { apex: ["swap"], mutilate: ["soak", "frontal"], tempest: ["dodge"], surge: ["moveOut"], crosswinds: ["position"], maelstrom: ["stack"], claws: ["dodge"] },
  "the-twin-fangs": { venom: ["dodge"], deluge: ["tank"], globules: ["soak"], spawns: ["adds"], feast: ["soak"], stone: ["swap"], flood: ["dodge"], storm: ["dodge"] },
  "the-coiled-altar": { venom: ["moveOut"], sever: ["swap", "frontal"], guillotine: ["soak"], axes: ["dodge"], poison: ["heal"], dreadmarch: ["burst"], "soul-sever": ["swap", "frontal"], gloombomb: ["spread"], nightfall: ["burst"], wail: ["interrupt"], binding: ["burst"], "blighted-sever": ["swap", "frontal"] },
  ulatek: { eggs: ["soak"], waves: ["dodge"], coils: ["soak"], wrath: ["tank"], heart: ["burst"], warden: ["interrupt", "adds"], fangs: ["moveOut"], cauldron: ["adds"], cry: ["interrupt"], clutches: ["adds"], bite: ["soak"], echoes: ["interrupt", "adds"], platform: ["position"] },
  kithix: { voidswarm: ["adds"], extinguish: ["defensive"], horrors: ["moveOut", "dispel"], appendage: ["dodge"], devastation: ["swap", "moveOut"], darkness: ["stack"], grasp: ["heal"], fragment: ["soak"], "last-light": ["burst"], "null-gate": ["moveOut", "dodge"], negation: ["swap"], eclipse: ["heal", "defensive"] },
};

export function tagsFor(boss: string, mechanic: string): readonly RaidMechanicTag[] {
  return raidMechanicTags[boss]?.[mechanic] ?? [];
}
