// Run with node tests/arcana/dashboard.cjs against a local web build.
// No cookies, real accounts or workspace writes are needed.
const {chromium} = require("playwright-core");
const assert = require("node:assert/strict");
const origin = process.env.ARCANA_URL || "http://127.0.0.1:3627";
async function run(){
  const browser = await chromium.launch({args:["--no-sandbox"]});
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on("pageerror",error=>errors.push(error.message));
  let document;
  try {
    await page.route("**/api/auth/status",r=>r.fulfill({json:{connected:true,owner:"fixture",accountName:"Test"}}));
    await page.route("**/api/wow/workspace**",r=>{
      const req=r.request();
      if (!req.url().includes("arcana--account")) return r.fulfill({json:{documents:[]}});
      assert.equal(req.headers()["x-arcana-owner"],"fixture");
      if(req.method()==="GET")return r.fulfill({json:{documents:document?[document]:[]}});
      const {expectedRevision,payload}=req.postDataJSON();
      assert.equal(expectedRevision,document?.revision??0);
      document={revision:expectedRevision+1,payload,kind:"character-settings"};
      return r.fulfill({json:document});
    });
    await page.route("**/api/wow/characters/roster?**",r=>r.fulfill({json:{regions:[{status:200,characters:[
      {region:"eu",name:"Tester",level:80,realm:{name:"Realm",slug:"realm"},playableClass:{name:"Mage",id:8}}
    ]}]}}));
    await page.route("**/api/wow/characters/eu--realm--tester",r=>r.fulfill({json:{snapshot:{
      character:{itemLevel:123},specialization:{slug:"test",specName:"Fire"},activeTalentLoadout:"code",gear:[{slot:"Head",name:"Test helmet",itemLevel:123}]
    }}}));
    const visible = text=>page.getByText(text,{exact:true}).first().waitFor({state:"visible"});
    const visit = async path=>{
      await page.goto(origin+path,{waitUntil:"domcontentloaded",timeout:60000});
      await page.getByText(/^(Decline|Отклонить)$/).first().click({timeout:1100}).catch(()=>{});
    };
    await visit("/account/retail#characters");
    await page.getByRole("button",{name:"Set as main"}).click();
    await visible("Main character");
    await page.locator('a[href="#gear"]').first().click();
    await visible("Test helmet");
    await page.locator('a[href="#builds"]').first().click();
    await page.locator('textarea').first().waitFor();
    assert.equal(await page.locator("textarea").first().inputValue(),"code");
    await visit("/account/forever#characters");
    await page.locator("#realm").fill("Test");
    const player={name:"Second",class:"ClassWarrior",equipment:{items:[{id:117}]}};
    await page.locator("#profile").setInputFiles({name:"test.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({player}))});
    await page.getByRole("button",{name:"Import and set as main"}).click();
    await visible("Main character");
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
    await visit("/ru/account/retail#gear");
    await visible("Test helmet");
    assert.deepEqual(errors,[]);
    console.log("Account, character isolation, gear, saved builds and favorites OK");
  } catch(e) {
    console.error((await page.locator("body").innerText()).slice(0,800),errors.slice(0,3));
    throw e;
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
