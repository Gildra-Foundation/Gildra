import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { chooseFights, healerEncounters, healerLogSpecs, healerProfile, isHealerRotation, rankedFights, summarizeFight, type FightLog } from "../../lib/platform/rotation/healerLogModel.ts";
import { talentSpecThemes } from "../../lib/talentSpecThemes.ts";

const rank = (name: string, code: string | null, fightID = 1) => ({ name, server: { name: "Area 52" }, report: { code, fightID } });
const fight = { encounterId: 3492, player: "Ann", code: "abc", fightId: 7 };
const abilities = [{ gameID: 774, name: "Rejuvenation", icon: "spell_nature_rejuvenation.jpg" }, { gameID: 740, name: "Tranquility", icon: "spell_nature_tranquility.jpg" }, { gameID: 1, name: "Melee", icon: "x.jpg" }, { gameID: 9, name: "Silvermoon Health Potion", icon: "p.jpg" }];
const cast = (timestamp: number, abilityGameID: number, type = "cast") => ({ timestamp, abilityGameID, type });
const log = (player: string, casts: Array<[string, number]>, seconds = 300): FightLog => ({
  encounterId: 3492, player, code: player, fightId: 1, seconds, opener: casts.map(([name]) => name),
  casts: casts.map(([name, count], index) => ({ name, count, spellId: index + 1, icon: "i", at: index * 10 })),
  healing: [{ name: "Rejuvenation", spellId: 774, icon: "i", total: 75 }, { name: "Tranquility", spellId: 740, icon: "i", total: 25 }],
});

describe("healer rotation from combat logs", () => {
  it("covers exactly the healers, with eight encounters of each mode", () => {
    assert.deepEqual(talentSpecThemes.filter(({ slug }) => isHealerRotation(slug)).map(({ slug }) => slug).sort(), talentSpecThemes.filter(({ role }) => role === "healer").map(({ slug }) => slug).sort());
    for (const [slug, { className, specName }] of Object.entries(healerLogSpecs)) {
      const theme = talentSpecThemes.find((entry) => entry.slug === slug);
      assert.deepEqual([theme?.className, theme?.specName], [className, specName]);
    }
    for (const encounters of Object.values(healerEncounters)) assert.equal(new Set(encounters.map(({ id }) => id)).size, 8);
  });

  it("skips hidden logs and takes a new player for every encounter", () => {
    const first = rankedFights(1, { rankings: [rank("Anonymous", "x"), rank("Ann", null), rank("Ann", "a1"), rank("Bob", "b1")] });
    assert.deepEqual(first.map(({ player }) => player), ["Ann", "Bob"]);
    const second = rankedFights(2, { rankings: [rank("Ann", "a2"), rank("Cid", "c2")] });
    assert.deepEqual(chooseFights([first, second, []]).map(({ player, encounterId }) => [player, encounterId]), [["Ann", 1], ["Cid", 2]]);
    assert.deepEqual(rankedFights(1, { error: "no such encounter" }), []);
    assert.deepEqual(rankedFights(1, null), []);
  });

  it("counts finished casts only, one press once, without swings and potions", () => {
    const events = [cast(1000, 774, "begincast"), cast(2000, 774), cast(2050, 774), cast(4000, 740), cast(5000, 1), cast(6000, 9), cast(9000, 774), cast(9500, 12345)];
    const table = { data: { entries: [{ name: "Rejuvenation", guid: 774, total: 60, abilityIcon: "spell_nature_rejuvenation.jpg" }, { name: "Rejuvenation", guid: 155777, total: 40 }, { name: "Nothing", guid: 5, total: 0 }] } };
    const result = summarizeFight(fight, { startTime: 1000, endTime: 61_000 }, abilities, events, table);
    assert.deepEqual(result?.casts, [
      { name: "Rejuvenation", icon: "spell_nature_rejuvenation", spellId: 774, count: 2, at: 1 },
      { name: "Tranquility", icon: "spell_nature_tranquility", spellId: 740, count: 1, at: 3 },
    ]);
    assert.deepEqual(result?.opener, ["Rejuvenation", "Tranquility", "Rejuvenation"]);
    assert.deepEqual(result?.healing, [{ name: "Rejuvenation", spellId: 774, icon: "spell_nature_rejuvenation", total: 100 }]);
    assert.equal(summarizeFight(fight, { startTime: 0, endTime: 5000 }, abilities, events, table), null);
    assert.equal(summarizeFight(fight, { startTime: 0, endTime: 60_000 }, abilities, undefined, undefined), null);
  });

  it("counts a channel once and leaves out what Convoke the Spirits casts by itself", () => {
    const named = [...abilities, { gameID: 391528, name: "Convoke the Spirits", icon: "c.jpg" }, { gameID: 155777, name: "Rejuvenation (Germination)", icon: "g.jpg" }];
    const events = [cast(2000, 740), cast(3000, 740), cast(5000, 740), cast(20_000, 391528), cast(20_250, 774), cast(20_500, 155777), cast(23_000, 774), cast(23_300, 774), cast(24_200, 774), cast(30_000, 155777)];
    const result = summarizeFight(fight, { startTime: 1000, endTime: 61_000 }, named, events, null);
    assert.deepEqual(result?.casts.map(({ name, count }) => [name, count]), [["Tranquility", 1], ["Convoke the Spirits", 1], ["Rejuvenation", 2]]);
  });

  it("leaves out passive talents, but not the button a passive talent changes", () => {
    const fights = ["Ann", "Bob", "Cid"].map((name) => log(name, [["Reclamation", 160], ["Holy Shock", 60], ["Shadow Mend", 20], ["Judgment", 20], ["Smite", 20]]));
    const profile = healerProfile(fights, new Set(["Reclamation", "Shadow Mend"]));
    assert.deepEqual(profile?.casts.map(({ name }) => name), ["Holy Shock", "Shadow Mend", "Judgment", "Smite"]);
    assert.equal(profile?.casts[0].share, 0.5);
    assert.ok(!profile?.opener?.abilities.some(({ name }) => name === "Reclamation"));
  });

  it("averages the fights and tells the cycle from the cooldowns", () => {
    const profile = healerProfile([log("Ann", [["Rejuvenation", 50], ["Tranquility", 2], ["Swiftmend", 10], ["Lifebloom", 8]]), log("Bob", [["Rejuvenation", 30], ["Tranquility", 2], ["Racial", 1]]), log("Cid", [["Rejuvenation", 40], ["Swiftmend", 10], ["Lifebloom", 8]])]);
    assert.deepEqual(profile?.casts.map(({ name }) => name), ["Rejuvenation", "Swiftmend", "Lifebloom"]);
    assert.equal(profile?.casts[0].perMinute, 8);
    assert.deepEqual(profile?.cooldowns.map(({ name, every }) => [name, every]), [["Tranquility", 150]]);
    assert.deepEqual(profile?.healing.map(({ name, share }) => [name, Math.round(share * 100)]), [["Rejuvenation", 75], ["Tranquility", 25]]);
    assert.deepEqual(profile?.opener?.abilities.map(({ name }) => name), ["Rejuvenation", "Tranquility", "Swiftmend", "Lifebloom"]);
    assert.equal(healerProfile([log("Ann", [["Rejuvenation", 50]])]), null);
  });
});
