import "server-only";

import { dreamriftGuide } from "@/lib/data/wow/raid/dreamriftGuide";
import { getMidnightRaid, raidSceneArt } from "@/lib/data/wow/raid/midnightRaidData";
import { queldanasGuide } from "@/lib/data/wow/raid/queldanasGuide";
import { spellIcon } from "@/lib/data/wow/raid/raidLibraryLinks";
import { sporefallGuide, type SporefallGuide } from "@/lib/data/wow/raid/sporefallGuide";
import { venomousGuide } from "@/lib/data/wow/raid/venomousGuide";
import { voidspireBeginnerGuides } from "@/lib/data/wow/raid/voidspireBeginnerGuide";
import { voidspireInterruptTargets } from "@/lib/data/wow/raid/voidspireInterruptTargets";
import { voidspireRoleActions, voidspireRolePositions } from "@/lib/data/wow/raid/voidspireRoleTactics";
import { voidspireVideoGuides } from "@/lib/data/wow/raid/voidspireVideoGuide";
import mapManifest from "../../../public/assets/wow/raids/maps/manifest.json";
import { kithixEnemies, kithixGuideText, kithixMechanics, kithixPhases } from "./kithixGuideData";
import { kithixRaid } from "@/lib/data/wow/raid/kithixRaidData";
import { raidArenaNotes } from "./raidGuideArenaNotes";
import { tagsFor } from "./raidGuideTags";
import type { GuideRole, GuideText, RaidGuideArena, RaidGuideArenaView, RaidGuideBoss, RaidGuideData, RaidGuideRoute } from "./raidGuideTypes";
import { raidHubEntries, type RaidHubSlug } from "@/lib/data/wow/raid/raidHubData";
import { getRaidPullPlan } from "./raidPullPlans.server";
import { raidPullRouteModel } from "./raidPullRouteModel";
import type { RaidMapAtlas } from "./raidPullTypes";
import voidspireRecords from "./voidspireBossRecords.json";

const roles: GuideRole[] = ["tank", "healer", "melee", "ranged"];
const atlases = mapManifest.raids as unknown as Record<string, RaidMapAtlas | undefined>;

/** Raids whose trash pulls passed the source review; the other routes are drafts and stay unpublished. */
const reviewedPulls = new Set<string>(["the-voidspire"]);

function arenaViews(slug: RaidHubSlug, boss: string): RaidGuideArenaView[] {
  const atlas = atlases[slug];
  if (!atlas) return [];
  const arenas = (atlas.arenas[boss] ?? []).map((view): RaidGuideArenaView => ({ ...view, kind: "arena", pins: [] }));
  // A raid of one encounter has no map section: its floors stand beside the arena.
  const floors = Object.keys(atlas.arenas).length === 1 ? atlas.floors : [];
  return [...arenas, ...floors.map((floor): RaidGuideArenaView => ({ ...floor, kind: "map" }))];
}

type JournalBoss = Omit<SporefallGuide, "mechanics" | "diagram"> & {
  mechanics: (SporefallGuide["mechanics"][number] & { targetId?: string })[];
  diagram: { title?: GuideText; caption: GuideText; heroicCaption: GuideText; steps: { id?: string; title: GuideText; body: GuideText }[] };
};

/** Every guide written to the shared format (priorities, flow, roles, mechanics, adds, diagram). */
function journalBoss(slug: RaidHubSlug, id: string, guide: JournalBoss, extra: { image?: string; arena?: Partial<RaidGuideArena> } = {}): RaidGuideBoss {
  return {
    id, name: guide.name, image: extra.image, goal: guide.goal,
    priorities: guide.priorities.map((item) => ({ title: item.title, body: item.body, heroicBody: item.heroicBody, mechanic: item.id })),
    mechanics: guide.mechanics.map((item) => {
      const caster = item.counters.includes("interrupt") ? guide.adds.find((add) => add.id === item.targetId) : undefined;
      return { ...item, icon: item.spellIcon ?? spellIcon(item.spellId), tags: tagsFor(id, item.id), casters: caster ? [caster.name] : undefined };
    }),
    flow: guide.flow,
    roles: roles.map((role) => ({ label: role, roles: [role], ...guide.roles[role] })),
    arena: {
      title: guide.diagram.title ?? { ru: "Где стоять", en: "Where to stand" },
      views: arenaViews(slug, id),
      steps: guide.diagram.steps.map((step, index) => ({ ...step, id: step.id ?? String(index) })),
      notes: raidArenaNotes[id] ?? [],
      caption: guide.diagram.caption,
      heroicCaption: guide.diagram.heroicCaption,
      ...extra.arena,
    },
    enemies: guide.adds.map((add) => ({
      ...add,
      cast: add.cast && { ...add.cast, interrupt: guide.mechanics.some((item) => item.targetId === add.id && item.counters.includes("interrupt")) },
    })),
  };
}

function voidspireIcon(spellId?: number, iconSpellId?: number) {
  const reviewed = iconSpellId ?? (spellId && String(spellId) in voidspireRecords.spells ? spellId : undefined);
  return reviewed ? `/assets/wow/raids/reviewed-mechanics/${reviewed}.jpg` : spellIcon(spellId);
}

function voidspireBosses(): RaidGuideBoss[] {
  return getMidnightRaid("the-voidspire")!.bosses.map((boss): RaidGuideBoss => {
    const guide = voidspireVideoGuides.find((item) => item.slug === boss.slug)!;
    const beginner = voidspireBeginnerGuides[boss.slug];
    const targets = voidspireInterruptTargets[boss.slug] ?? {};
    const enemies = new Map<string, RaidGuideBoss["enemies"][number]>();
    for (const target of Object.values(targets)) for (const enemy of target.enemies) enemies.set(enemy.name.en, {
      id: String(enemy.npcId ?? enemy.name.en), npcId: enemy.npcId, name: enemy.name, portrait: enemy.artwork, portraitPosition: enemy.artworkPosition,
      description: enemy.detail,
      cast: { spellId: target.spellId, name: target.cast, description: target.consequence, action: target.timing, interrupt: true },
    });
    return {
      id: boss.slug, name: { ru: boss.nameRu, en: boss.nameEn }, image: boss.artwork, goal: beginner.goal, heroicOnly: guide.heroicOnly,
      priorities: beginner.priorities.map((item) => ({ title: item.title, body: item.detail, mechanic: item.mechanicId })),
      mechanics: guide.mechanics.map((item) => ({
        id: item.id, name: item.name, spellId: item.spellId, tags: tagsFor(boss.slug, item.id),
        icon: voidspireIcon(item.spellId, item.iconSpellId),
        signal: item.trigger, response: item.response, heroic: item.heroic,
        roleActions: voidspireRoleActions[boss.slug]?.[item.id],
        counters: item.counters ?? [], counterRoles: item.counterRoles ?? [],
        casters: targets[item.id]?.enemies.map((enemy) => enemy.name),
      })),
      flow: guide.phases.map((phase, index) => ({ id: `phase-${index + 1}`, title: phase.title, body: { ru: phase.ru, en: phase.en } })),
      roles: roles.map((role) => ({ label: role, roles: [role], position: voidspireRolePositions[boss.slug][role], actions: [] })),
      arena: {
        title: beginner.diagram.title, views: arenaViews("the-voidspire", boss.slug), intro: beginner.startingPosition,
        steps: [], notes: raidArenaNotes[boss.slug] ?? [], caption: beginner.diagram.caption,
      },
      enemies: [...enemies.values()],
      video: { url: `https://www.youtube.com/watch?v=${guide.video}`, author: guide.author },
    };
  });
}

function kithixBoss(): RaidGuideBoss {
  const stage = (id: string) => kithixPhases.find((item) => item.id === id)!.title;
  const priority = (id: string) => { const item = kithixMechanics.find((entry) => entry.id === id)!; return { title: item.name, body: item.response, mechanic: id }; };
  return {
    id: "kithix", name: kithixRaid.bosses[0].names, image: kithixRaid.bosses[0].portrait, goal: kithixGuideText.goal, before: kithixGuideText.preparation,
    priorities: [priority("extinguish"), priority("negation"), priority("eclipse")],
    mechanics: kithixMechanics.map((item) => ({ ...item, icon: `/assets/wow/raids/kithix/mechanics/${item.id}.jpg`, tags: tagsFor("kithix", item.id), stages: item.phases.map(stage), counters: [], counterRoles: [] })),
    flow: kithixPhases.map((item) => ({ id: `phase-${item.id}`, title: item.title, when: item.trigger, body: item.call, heroic: item.heroic, next: item.next })),
    roles: (["tank", "healer", "dps"] as const).map((role) => ({
      label: role, roles: role === "dps" ? ["melee", "ranged"] : [role],
      actions: kithixPhases.map((item) => ({ ru: `${item.title.ru}: ${item.roles[role].ru}`, en: `${item.title.en}: ${item.roles[role].en}` })),
    })),
    arena: {
      title: { ru: "Расстановка", en: "Positioning" }, views: arenaViews("the-unbinding-of-kithix", "kithix"),
      steps: kithixPhases.map((item) => ({ id: item.id, title: item.title, body: kithixGuideText.positions[item.id] })),
      notes: [{ text: kithixGuideText.fragmentPath, heroicOnly: true }],
    },
    enemies: kithixEnemies.map((enemy) => ({
      id: enemy.id, npcId: enemy.npcId, name: enemy.name, portrait: `/assets/wow/raids/kithix/npc-${enemy.npcId}.webp`,
      label: kithixGuideText.priorities[enemy.priority], spells: enemy.spell, description: enemy.detail, action: enemy.action, heroicOnly: enemy.heroicOnly,
    })),
  };
}

function bossesOf(slug: RaidHubSlug): RaidGuideBoss[] {
  switch (slug) {
    case "the-voidspire": return voidspireBosses();
    case "the-dreamrift": {
      const { realmPlan } = dreamriftGuide;
      return [journalBoss(slug, "chimaerus", dreamriftGuide, {
        image: "/assets/wow/raids/midnight/bosses/chimaerus.jpg",
        arena: { title: realmPlan.title, intro: realmPlan.setup, steps: [...realmPlan.realms, ...realmPlan.rotation, ...dreamriftGuide.diagram.steps.map((step, index) => ({ ...step, id: String(index) }))], notes: [{ text: realmPlan.returnNote }] },
      })];
    }
    case "march-on-queldanas": return queldanasGuide.bosses.map((boss) => journalBoss(slug, boss.id, boss, { image: boss.image }));
    case "sporefall": return [journalBoss(slug, "rotmire", sporefallGuide, { image: "/assets/wow/raids/sporefall/rotmire-journal.png" })];
    case "venomous-abyss": return venomousGuide.bosses.map((boss) => journalBoss(slug, boss.id, boss, { image: raidHubEntries.find((entry) => entry.slug === slug)!.bosses.find((item) => item.slug === boss.id)?.portrait }));
    case "the-unbinding-of-kithix": return [kithixBoss()];
  }
}

function routeOf(slug: RaidHubSlug, bossCount: number): RaidGuideRoute | undefined {
  const plan = bossCount > 1 ? getRaidPullPlan(slug) : undefined;
  if (!plan?.atlas?.floors.length) return undefined;
  const pulls = reviewedPulls.has(slug) ? plan.pulls : [];
  const { progression } = plan.atlas;
  return {
    floors: plan.atlas.floors.map((floor) => {
      const walk = raidPullRouteModel(plan, "map", floor.id);
      const pin = (boss: string) => floor.pins.find((item) => item.bossSlug === boss);
      return {
        ...floor, path: walk?.path ?? "",
        markers: walk?.markers.map((marker) => ({ ...marker, pull: plan.pulls[marker.index].id })) ?? [],
        links: walk ? [] : (progression?.links ?? []).flatMap((link) => {
          const from = pin(link.from), to = pin(link.to);
          return from && to ? [{ id: `${link.from}-${link.to}`, from, to }] : [];
        }),
      };
    }),
    note: progression?.note, lieutenants: progression?.lieutenants ?? [], pulls,
  };
}

const scenes: Partial<Record<RaidHubSlug, { art: string; position?: string }>> = {
  "the-voidspire": { art: raidSceneArt(getMidnightRaid("the-voidspire")!), position: "center 30%" },
  sporefall: { art: "/assets/wow/raids/sporefall/scene.webp" },
  "venomous-abyss": { art: "/assets/wow/raids/hub/vault.webp" },
};

/** One shape for every raid: the template reads this and nothing else. */
export function getRaidGuide(slug: RaidHubSlug): RaidGuideData {
  const hub = raidHubEntries.find((entry) => entry.slug === slug)!;
  const bosses = bossesOf(slug);
  const scene = scenes[slug];
  return {
    slug, name: hub.names, location: hub.location ?? { ru: "Midnight", en: "Midnight" }, accent: hub.accent,
    art: scene?.art ?? hub.artwork, artPosition: scene?.position,
    bosses, route: routeOf(slug, bosses.length),
  };
}
