// Run with ARCANA_URL pointing at a web build. Uses real WebGL, the local
// Forever catalogue and the model CDN. Only identity and account data are mocked.
const {chromium} = require("playwright-core");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const {gunzipSync} = require("node:zlib");
const base = process.env.ARCANA_URL || "http://127.0.0.1:3627";

function retailFixture() {
  const data = require("../../lib/wow/devFixtures/zulut-details.json");
  const index = gunzipSync(readFileSync(join(__dirname,"../../data/wow/equipment-model/retail.bin.gz")));
  const gear = data.equipment.map(item=>{
    const value = index.readUInt32LE(4*(1+item.id));
    return {...item,itemId:item.id,robe:!!(value>>>31),displayId:value&0x7fffffff,details:{quality:"Редкий"}};
  });
  const robe = gear.find(i=>i.slotType==="CHEST");
  assert.ok(robe.robe);
  assert.equal(robe.displayId,679704);
  return {
    character:{name:"Arden",itemLevel:data.equippedItemLevel},
    appearance:{modelId:54,customizations:data.customizations,modelItems:[],presetId:"test"},
    specialization:{slug:"test",specName:"Holy"},gear
  };
}

async function check(browser,edition) {
  const page = await browser.newPage({viewport:{width:1440,height:1000}});
  const classic = edition==="forever";
  const assets = new Set();
  const errors = [];
  page.on("pageerror",err=>errors.push(err.message));
  page.on("response",response=>{
    if(response.ok()) assets.add(new URL(response.url()).pathname);
  });
  const ids = [12640,18404,14552,18510,12641,14550,12639,16439,14554,14549,18821,18879,13965,11815,19019,1169,18713];
  const player = {name:"Arden",race:"RaceOrc",class:"ClassWarrior",equipment:{items:ids.map(id=>({id}))}};
  const hero = {name:player.name,id:"forever-1",realm:"Everlook",className:"warrior",level:60,profile:{player}};
  const payload = {
    edition,forever:{id:hero.id},imports:[hero],favorites:[],builds:[],
    retail:{name:"Arden",id:"eu--realm--arden",realm:"Realm · EU",level:88,className:"Priest",classId:5}
  };
  await page.route("**/api/auth/status",r=>r.fulfill({json:{connected:true,owner:"fixture",accountName:"Test"}}));
  await page.route("**/api/wow/workspace**",r=>r.fulfill({json:{
    documents:r.request().url().includes("progress")?[]:[{kind:"character-settings",revision:1,payload}]
  }}));
  await page.route("**/api/wow/characters/eu--realm--arden",r=>{
    assert.equal(r.request().postDataJSON().inventory,true);
    return r.fulfill({json:{snapshot:retailFixture()}});
  });
  const modelRequests = [];
  if (classic) {
    // Only the page itself: a blank helper frame shares the storage and would reset the choice.
    await page.addInitScript(()=>{ if(window===top) localStorage.setItem("arcana-view-forever","2D"); });
    page.on("request",r=>{if(r.url().includes("/api/wow-model/")) modelRequests.push(r.url());});
  }
  await page.goto(base+(classic?"":"/ru")+"/account/"+edition+"#gear",{waitUntil:"domcontentloaded",timeout:90000});
  await page.getByText(/^(Decline|Отклонить)$/).first().click({timeout:5000}).catch(()=>{});
  const stage = page.locator("[data-model-state]").first();
  if (classic) {
    const badge = page.locator('img[alt="Arden"][src$="/characters/3.webp"]');
    await badge.waitFor();
    await badge.evaluate(img=>img.decode());
    await badge.evaluate(img=>img.scrollIntoView({block:"center"}));
    await page.getByRole("button",{name:"Ranged weapon"}).waitFor();
    assert.equal(await stage.count(),0);
    assert.deepEqual(modelRequests,[]);
    if(process.env.ARCANA_SHOTS) await page.screenshot({path:join(process.env.ARCANA_SHOTS,"forever-cold.jpg")});
    await page.getByRole("button",{name:"3D",exact:true}).click();
  }
  await stage.scrollIntoViewIfNeeded({timeout:45000});
  await stage.evaluate(e=>e.scrollIntoView({block:"center"}));
  const ready = ()=>page.locator("[data-model-state=ready] canvas").first().waitFor({timeout:120000});
  await ready();
  const prefix = "/api/wow-model/"+(classic?"classic/":"")+"meta/";
  for (const asset of classic ? ["character/3","armor/1/22855","item/30606"] :
    ["character/54","armor/20/679704","item/683240"]) {
    assert.ok(assets.has(prefix+asset+".json"),asset);
  }
  for(const width of [1440,390]) {
    if(width===390) await page.setViewportSize({width,height:844});
    await stage.evaluate(e=>e.scrollIntoView({block:"center"}));
    await page.waitForTimeout(1000);
    const bounds = await stage.boundingBox();
    assert.ok(bounds.width>150 && bounds.height>300 && bounds.x>0 && bounds.x+bounds.width<width);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(process.env.ARCANA_SHOTS) await page.screenshot({path:join(process.env.ARCANA_SHOTS,edition+"-"+width+".jpg"),quality:90});
    await stage.press("ArrowRight");
    await stage.press("Home");
  }
  if(classic){
    await page.getByRole("button",{name:"Ranged weapon"}).click();
    await ready();
    assert.ok(assets.has(prefix+"item/31338.json"));
    await page.waitForFunction(()=>JSON.parse(sessionStorage.getItem("arcana-view-forever-still"))?.identity.includes("31338"));
  }
  await page.getByRole("button",{name:"2D",exact:true}).click();
  const still=page.locator('img[alt="Arden"][src^="data:image/"]');
  await still.waitFor({timeout:20000});
  assert.equal(await stage.count(),0);
  assert.ok(await still.evaluate(img=>img.complete && img.naturalWidth>100));
  if(process.env.ARCANA_SHOTS) await page.screenshot({path:join(process.env.ARCANA_SHOTS,edition+"-still.jpg")});
  await page.getByRole("button",{name:"3D",exact:true}).click();
  await ready();
  assert.deepEqual(errors,[]);
  console.log(edition,"inventory OK");
  await page.close();
}

(async()=>{
  const browser = await chromium.launch({args:["--no-sandbox","--enable-unsafe-swiftshader"]});
  try { for(const edition of ["forever","retail"]) await check(browser,edition); }
  finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
