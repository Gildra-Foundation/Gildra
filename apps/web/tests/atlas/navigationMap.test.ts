import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { barePathOf, currentRealm, realmsFor } from "../../components/platform/navigation/navigationMap.ts";

/** Every top route of the site and the tab of the bar it lights (null: none). */
const expected: Record<string, string | null> = {
  "/": null,
  "/wow": null,
  "/wow/mists": "mists-classes",
  "/wow/mists/talents/mage": "mists-classes",
  "/wow/forever": null,
  "/wow/forever/dungeons": "forever-dungeons",
  "/wow/forever/dungeons/wailing-caverns": "forever-dungeons",
  "/wow/forever/raids": "forever-raids",
  "/privacy": null,
  "/wow/characters": null,
  "/account/retail": null,
  "/account/forever": null,
  "/wow/characters/eu-tarren-mill-andymuerte": null,
  "/wow/shared/abc": null,
  "/wow/classes": "classes",
  "/talents/holy-priest": "classes",
  "/specs/holy-priest": "classes",
  "/wow/rotation/holy-priest": "classes",
  "/wow/mythic-plus": "mythic",
  "/wow/mythic-plus/midnight-season-2/magisters-terrace": "mythic",
  "/wow/mythic-plus/meta": "mythic",
  "/wow/mythic-plus/comps": "mythic",
  "/wow/mythic-plus/stats": "mythic",
  "/wow/mythic-plus/leaderboard": "mythic",
  "/wow/mythic-plus/leaderboard/frost-mage": "mythic",
  "/wow/mythic-plus/routes": "mythic",
  "/wow/mythic-plus/routes/23816340": "mythic",
  "/wow/players/eu/tarren-mill/andymuerte": "mythic",
  "/wow/dungeons": "mythic",
  "/wow/raids": "raids",
  "/wow/raids/sporefall/rotmaw": "raids",
  "/wow/raids/composition": "raids",
  "/tier-lists": "meta",
  "/tier-lists/raid": "meta",
  "/tier-lists/arena/3v3": "meta",
  "/wow/auction": "tools",
  "/wow/professions": "tools",
  "/wow/professions/alchemy": "tools",
  "/wow/professions/alchemy/region/us": "tools",
  "/wow/transmog": "tools",
  "/library": "library",
  "/library/items": "library",
  "/library/items/00004a86-3321-43ac-983d-9d73d79d11ae/legguards": "library",
  "/search": "library",
  "/wow/stories": "library",
};

describe("navigation: the tab each page lights", () => {
  for (const [path, realm] of Object.entries(expected)) {
    for (const lang of ["", "/ru"]) {
      const url = `${lang}${path === "/" ? "" : path}` || "/";
      it(url, () => assert.equal(currentRealm(barePathOf(url))?.realm.id ?? null, realm));
    }
  }
  it("a look-alike prefix is not a match", () => {
    assert.equal(currentRealm("/wow/classesx")?.realm.id ?? null, null);
    assert.equal(currentRealm("/talentsx")?.realm.id ?? null, null);
  });
});

describe("navigation: the menus", () => {
  it("every realm's hub is one of its own pages and every page has a drawn icon", async () => {
    const { foreverRealms, mistsRealms, navigationRealms, linksFor } = await import("../../components/platform/navigation/navigationMap.ts");
    const glyphs = readFileSync(new URL("../../components/platform/navigation/SiteGlyphs.tsx", import.meta.url), "utf8");
    for (const realm of [...navigationRealms, ...foreverRealms, ...mistsRealms]) {
      const links = linksFor(realm, "ru");
      assert.ok(links.some(link => link.href === realm.hub), `${realm.id}: ${realm.hub} is not one of its pages`);
      for (const link of links) assert.match(glyphs, new RegExp(`\\b${link.icon}:`), `${link.href}: no icon ${link.icon}`);
    }
  });
  it("every page of a menu has a one-line note", async () => {
    const { navigationRealms, linksFor } = await import("../../components/platform/navigation/navigationMap.ts");
    for (const realm of navigationRealms) {
      if (linksFor(realm, "ru").length < 2) continue;
      for (const link of linksFor(realm, "ru")) assert.ok(link.note, `${link.href} has no note`);
    }
  });
});

it("the shared desktop and mobile menus leave characters to the account menu", () => {
  for (const locale of ["en", "ru"] as const) {
    for (const path of ["/", "/account/retail", "/wow/forever", "/account/forever"]) {
      const realms = realmsFor(locale, path);
      assert.ok(realms.length);
      for (const realm of realms) {
        assert.notEqual(realm.id, "heroes");
        for (const href of [realm.hub, ...realm.groups.flatMap(group => group.links.map(link => link.href))]) {
          assert.doesNotMatch(href, /^\/(?:wow\/characters|account\/(?:retail|forever)#characters)/);
        }
      }
    }
  }
});

it("Mists class menus on desktop and mobile lead to all eleven calculators in this edition", async () => {
  const { navigationPicks } = await import("../../components/platform/navigation/navigationPicks.ts");
  const { mistsClasses } = await import("../../lib/wow/mists/data.ts");
  for (const locale of ["en", "ru"] as const) {
    const path = (locale === "ru" ? "/ru" : "") + "/wow/mists";
    const picks = navigationPicks(locale);
    for (const page of [path, path + "/talents/mage"]) {
      const realms = realmsFor(locale, page);
      assert.deepEqual(realms.map(realm => realm.hub), ["/wow/mists"]);
      const menu = picks[realms[0].id]!;
      assert.equal(menu.picks.length, 11);
      for (const cls of mistsClasses) {
        const pick = menu.picks.find(item => item.label === cls.name[locale]);
        assert.equal(pick?.href, `/wow/mists/talents/${cls.slug}`);
        assert.ok(pick?.image);
      }
    }
    assert.equal(picks.classes!.picks.length, 13);
    assert.equal(picks["forever-classes"]!.picks.length, 9);
  }
});
