const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const origin = process.env.ARCANA_URL || "http://127.0.0.1:3627";

async function check(browser, ru) {
  const page = await browser.newPage({ hasTouch: ru, isMobile: ru, viewport: { width: ru ? 320 : 1440, height: 940 } });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem("gildra-consent", "declined"));
  const hero = (name, cls) => ({
    name, id: "forever-" + name, level: 60, realm: "Everlook", className: cls,
    profile: { player: { name, class: cls, race: "RaceOrc", level: 60, talentsString: "1--", equipment: { items: [{ id: 117 }] } } },
  });
  const main = hero("Arden","mage"), alt = hero("Kel","warrior");
  const payload = { edition: "forever", forever: { id: main.id }, imports: [main,alt], favorites: [], builds: [] };
  const doc = { kind: "character-settings", revision: 1, payload };
  await page.route("**/api/auth/status", r => r.fulfill({ json: { connected: true, owner: "fixture" } }));
  await page.route("**/api/wow/workspace**", r => {
    const req = r.request();
    if (req.url().includes("progress")) return r.fulfill({ json: { documents: [] } });
    if (req.method() === "PUT") {
      doc.payload = req.postDataJSON().payload;
      doc.revision++;
      return r.fulfill({ json: doc });
    }
    return r.fulfill({ json: { documents: [doc] } });
  });
  const submissions = [];
  await page.route("**/api/wow/forever/auction**", r => {
    if (r.request().method() === "POST") {
      submissions.push(r.request().postDataJSON());
      return r.fulfill({ status: 400, json: { error: "fixture" } });
    }
    return r.fulfill({ json: { houses: [{id:111,faction:1,name:"Alliance"}], profiles: [],
      locations: [{id:"ragefire-chasm",name:"Ragefire Chasm",kind:"dungeon",count:12}] } });
  });
  const path = (ru ? "/ru" : "") + "/account/forever/characters/" + alt.id;
  await page.goto(origin + path + "#upgrades", { waitUntil: "domcontentloaded", timeout: 90000 });
  const finder = page.locator('[data-arcana-finder="forever-Kel"]');
  const fit = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await finder.locator("#fa-slots").waitFor();
  await fit();
  const sources = finder.getByRole("radiogroup").first().getByRole("radio");
  await finder.locator("#fa-slot-0").click({force:true});
  for (const [index, source] of ["market","loot","combined"].entries()) {
    await sources.nth(index).click();
    if (index === 1) await finder.locator("#fa-location-ragefire-chasm").click({force:true});
    await fit();
    if (process.env.ARCANA_SHOTS && index === 0) await finder.screenshot({path:process.env.ARCANA_SHOTS+"/finder-"+ru+".jpg"});
    await Promise.all([
      page.waitForResponse(r => r.url().endsWith("/forever/auction") && r.request().method() === "POST"),
      finder.locator("button[type=submit]").click(),
    ]);
    assert.equal(submissions.at(-1)?.source,source);
    assert.deepEqual(submissions.at(-1).profile,alt.profile);
    assert.deepEqual(submissions.at(-1).locations,index ? ["ragefire-chasm"] : []);
  }
  await page.locator('nav[aria-label="My Arcana"] a[href="#builds"]').click();
  const editor = page.locator('[data-forever-calculator="warrior"]');
  await editor.locator("[data-node]").first().waitFor();
  await fit();
  if (process.env.ARCANA_SHOTS) await editor.screenshot({path:process.env.ARCANA_SHOTS+"/talents-"+ru+".jpg"});
  const node = editor.locator("[data-node]").first();
  assert.equal(await node.getAttribute("data-rank"), "1");
  const spend = async () => {
    if (!ru) return node.click();
    const rank = await node.getAttribute("data-rank");
    await node.tap();
    assert.equal(await node.getAttribute("data-rank"), rank);
    await editor.locator('aside button[data-variant="primary"]').tap();
  };
  await spend();
  await editor.locator('[data-rank="2"][data-node]').first().waitFor();
  assert.equal(new URL(page.url()).search, "");
  await editor.getByRole("button",{name:ru?"Сохранить":"Save build",exact:true}).click();
  await editor.locator("form input").fill("Kel build");
  await editor.locator("form button[type=submit]").click();
  const saved = page.getByRole("button",{name:"Kel build",exact:true});
  await saved.waitFor();
  assert.equal(doc.payload.builds[0].hero,alt.id);
  assert.equal(doc.payload.forever.id,main.id);
  assert.ok(doc.payload.builds[0].href.startsWith((ru?"/ru":"")+"/wow/forever/talent-calc/warrior?build="));
  await spend();
  await saved.click();
  await editor.locator('[data-node][data-rank="2"]').first().waitFor();
  await fit();
  assert.deepEqual(errors,[]);
  console.log(path, "OK");
  await page.close();
}

(async () => {
  const browser = await chromium.launch();
  try { for (const ru of [false,true]) await check(browser, ru); }
  finally { await browser.close(); }
})();
