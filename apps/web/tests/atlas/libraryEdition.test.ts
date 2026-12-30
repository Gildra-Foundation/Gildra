import assert from "node:assert/strict";
import { it } from "node:test";
import { localeQuery } from "@/components/platform/locale/useLocaleQuery";
import { libraryEditions } from "@/lib/library/product";
import { selectedPortal, wowPortalHref, wowPortals } from "@/lib/games/wowPortals";

it("keeps the catalog edition visible across lists, records and language links", () => {
  for (const path of ["/library", "/ru/library/classes", "/library/classes/123/druid"]) {
    for (const product of ["wow_classic", "wow_classic_era", "wow_classic_hardcore"]) {
      const suffix = localeQuery(path, `?product=${product}&unrelated=123`);
      assert.equal(suffix, `?product=${product}`);
      assert.match(libraryEditions[product]!, /Classic/);
      assert.equal(selectedPortal(path, suffix), product === "wow_classic" ? "mists" : null);
    }
    assert.equal(selectedPortal(path, ""), "retail");
    assert.equal(localeQuery(path, "?product=invalid"), "");
  }
  assert.equal(selectedPortal("/wow/raids", "?product=wow_classic"), "retail");
  assert.equal(wowPortalHref("ru", wowPortals.find(portal => portal.id === "mists")!, "/library/classes"), "/ru/library?product=wow_classic");
});
