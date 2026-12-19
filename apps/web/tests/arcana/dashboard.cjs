// Run with node tests/arcana/dashboard.cjs against a local web build.
// No cookies, real accounts or workspace writes are needed.
const {chromium} = require("playwright-core");
const assert = require("node:assert/strict");
const origin = process.env.ARCANA_URL || "http://127.0.0.1:3627";
async function run(){
  const browser = await chromium.launch({args:["--no-sandbox"]});
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  page.setDefaultTimeout(45000);
  const errors = [];
  page.on("pageerror",error=>errors.push(error.message));
  let document, ilvl=123;
  const docs=new Map();
  try {
    let releaseAuth;
    const pendingAuth=new Promise(resolve=>{releaseAuth=resolve;});
    await page.route("**/api/auth/status",async r=>{
      await pendingAuth;
      await r.fulfill({json:{connected:true,owner:"fixture",accountName:"Test"}});
    });
    await page.route("**/api/wow/workspace**",r=>{
      const req=r.request();
      const key=new URL(req.url()).searchParams.get("character");
      const current=docs.get(key);
      if (!key?.startsWith("arcana--")) return r.fulfill({json:{documents:[]}});
      assert.equal(req.headers()["x-arcana-owner"],"fixture");
      if(req.method()==="GET")return r.fulfill({json:{documents:current?[current]:[]}});
      const {expectedRevision,payload}=req.postDataJSON();
      assert.equal(expectedRevision,current?.revision??0);
      const doc={revision:expectedRevision+1,payload,kind:"character-settings"};
      docs.set(key,doc);
      if(key==="arcana--account--settings") document=doc;
      return r.fulfill({json:doc});
    });
    await page.route("**/api/wow/characters/roster?**",r=>r.fulfill({json:{regions:[{status:200,characters:[
      {region:"eu",name:"Tester",level:80,realm:{name:"Realm",slug:"realm"},playableClass:{name:"Mage",id:8}},
      {region:"eu",name:"Alt",level:70,realm:{name:"Realm",slug:"realm"},playableClass:{name:"Mage",id:8}}
    ]}]}}));
    await page.route("**/api/wow/characters/eu--realm--tester",r=>r.fulfill({json:{snapshot:{
      source:"battle-net",slug:"eu--realm--tester",character:{itemLevel:ilvl,level:80},specialization:{slug:"test",specName:"Fire"},activeTalentLoadout:"code",gear:[{itemId:111,slotType:"HEAD",slot:"Head",name:"Test helmet",itemLevel:123}]
    }}}));
    await page.route("**/characters/*/weekly?**",r=>r.fulfill({json:{count:2,reset:Date.now()+86400000}}));
    const visible = text=>page.getByText(text,{exact:true}).first().waitFor({state:"visible"});
    const visit = async path=>{
      await page.goto(origin+path,{waitUntil:"domcontentloaded",timeout:60000});
      await page.getByText(/^(Decline|Отклонить)$/).first().click({timeout:5000}).catch(()=>{});
    };
    await visit("/account/retail#characters");
    await page.locator('[data-layout="page"][aria-busy=true]').first().waitFor();
    releaseAuth();
    await page.getByRole("button",{name:"Set as main"}).first().click();
    await visible("Main character");
    await page.locator('a[href="#gear"]').first().click();
    await visible("Test helmet");
    await page.locator('a[href="#builds"]').first().click();
    await page.locator('textarea').first().waitFor();
    assert.equal(await page.locator("textarea").first().inputValue(),"code");
    const tab=hash=>page.locator('nav[aria-label="My Arcana"] a[href="#'+hash+'"]').first().click();
    await tab("weekly");
    const button=name=>page.getByRole("button",{name,exact:true});
    await visible("Battle.net · Bosses this week — 2");
    await button("Add run").click();
    await visible("Mythic+ · 1/8");
    await button("Mark reward collected").click();
    const boss=page.locator("section button[aria-pressed]").last();
    await boss.click();
    await page.locator('section button[aria-pressed="true"]').first().waitFor();
    await tab("alts");
    await button("Pin Alt").click();
    await button("Unpin Alt").waitFor();
    ilvl=135;
    await page.reload({waitUntil:"domcontentloaded",timeout:60000});
    await tab("history");
    await visible("Item level 123 → 135");
    await tab("alts");
    await button("Unpin Alt").waitFor();
    await visible("Mythic+ · 0/8");
    const retail=docs.get("arcana--retail--progress").payload["eu--realm--tester"];
    assert.equal(retail.history.length,2);
    assert.equal(retail.weeks[0].kills.length,1);
    assert.equal(retail.weeks[0].vault,true);
    await page.route("**/characters/eu--realm--alt",r=>r.fulfill({json:{snapshot:null}}));
    await button("Set as main").click();
    await visible("Mythic+ · 0/8");
    await tab("alts");
    await button("Set as main").click();
    await visible("Mythic+ · 1/8");
    await visible("Reward collected");
    await tab("overview");
    await visible("Test helmet");
    await visible("1 / 8");
    await visible("135");
    for(const width of [1440,1024,390]){
      await page.setViewportSize({width,height:900});
      const layout=await page.evaluate(()=>{
        const nav=document.querySelector('nav[aria-label="My Arcana"]');
        return {width:nav.clientWidth, overflow:document.documentElement.scrollWidth>innerWidth ||
          [...nav.children].some(el=>el.getBoundingClientRect().right>innerWidth)};
      });
      assert.ok(layout.width>=width*0.9);
      assert.equal(layout.overflow,false);
    }
    await page.setViewportSize({width:1440,height:900});
    await visit("/account/forever#characters");
    await page.locator("#realm").fill("Test");
    const player={name:"Second",class:"ClassWarrior",equipment:{items:[{id:117}]}};
    await page.locator("#profile").setInputFiles({name:"test.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({player}))});
    await page.getByRole("button",{name:"Import and set as main"}).click();
    await visible("Main character");
    await tab("history");
    await visible("First snapshot");
    await tab("weekly");
    await button("Add run").click();
    await visible("Dungeons · 1/5");
    await tab("characters");
    await page.locator("#realm").fill("Test");
    player.equipment.items[0].id=118;
    await page.locator("#profile").setInputFiles({name:"test.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({player}))});
    page.once("dialog",dialog=>dialog.accept());
    await button("Import and set as main").click();
    await tab("history");
    await visible("Head");
    await visit("/wow/forever/talent-calc/warrior");
    await page.getByRole("button",{name:"Account · Second"}).first().click();
    await page.getByText("Add to favorites",{exact:true}).first().click();
    await visible("Remove from favorites");
    await page.keyboard.press("Escape");
    page.once("dialog",dialog=>dialog.accept("First build"));
    await page.getByText("Save build",{exact:true}).first().click();
    await visible("Build saved");
    await page.setViewportSize({width:390,height:844});
    await visit("/ru/account/forever#builds");
    await visible("First build");
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    assert.equal(document.payload.favorites.length,1);
    assert.equal(document.payload.imports.length,1);
    assert.equal(document.payload.retail.name,"Tester");
    assert.equal(document.payload.forever.id,document.payload.imports[0].id);
    await tab("history");
    await visible("Голова");
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await tab("weekly");
    await visible("Подземелья · 1/5");
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await tab("overview");
    await visible("1 / 5");
    await visible("Занято слотов");
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await tab("gear");
    await page.locator('nav a[href="/ru/account/retail#gear"]').click();
    await page.waitForURL("**/ru/account/retail#gear");
    await visible("Test helmet");
    assert.deepEqual(errors,[]);
    console.log("Retail and Forever account, alts, weekly marks, history, gear, builds and favorites OK");
  } catch(e) {
    console.error((await page.locator("body").innerText()).slice(-1400),errors.slice(0,3));
    throw e;
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
