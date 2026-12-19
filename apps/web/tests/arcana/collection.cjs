// Playwright smoke with private account data intercepted in the browser.
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
const origin=process.env.ARCANA_URL || "http://127.0.0.1:3627";
const heroes=["Elowen","Thorin","Lira","Orin","Ash"].map((name,i)=>({
  name,level:[90,82,86,78,79][i],region:"eu",realm:i<3?{slug:"silvermoon",name:"Silvermoon"}:{slug:"draenor",name:"Draenor"},
  playableClass:{id:[8,2,11,1,3][i],name:["Mage","Paladin","Druid","Warrior","Hunter"][i]},
  faction:{name:i<3?"Alliance":"Horde"},playableRace:{name:["Human","Dwarf","Night Elf","Orc","Troll"][i]},
  itemLevel:250-i,specialization:["Fire","Holy","Balance","Arms","Survival"][i],
  armoryUrl:"https://worldofwarcraft.blizzard.com/en-gb/character/eu/test/"+name
}));
const imports=["Arden","Runa"].map((name,i)=>({name,level:60,id:"forever-"+i,realm:"Everlook",className:i?"mage":"warrior",
  profile:{player:{name,race:i?"RaceHuman":"RaceOrc",talentsString:"555--",equipment:{items:[{id:117}]}}}}));
const payload={edition:"retail",retail:{id:"eu--silvermoon--elowen",name:"Elowen",realm:"Silvermoon · EU",level:90,className:"Mage",classId:8},
  forever:{id:imports[0].id},imports,builds:[],favorites:[]};
(async()=>{
  const browser=await chromium.launch({args:["--no-sandbox"]});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:1150}});
    const errors=[];
    page.on("pageerror",err=>errors.push(err.message));
    await page.addInitScript(()=>localStorage.setItem("arcana-view-forever","2D"));
    await page.route("**/api/auth/status",r=>r.fulfill({json:{connected:true,owner:"fixture",accountName:"Sample"}}));
    const docs=new Map([["arcana--account--settings",{kind:"character-settings",revision:1,payload}]]);
    await page.route("**/api/wow/workspace**",r=>{
      const key=new URL(r.request().url()).searchParams.get("character");
      const doc=docs.get(key);
      if(r.request().method()==="GET") return r.fulfill({json:{documents:doc?[doc]:[]}});
      const next={kind:"character-settings",revision:(doc?.revision??0)+1,payload:r.request().postDataJSON().payload};
      docs.set(key,next);
      return r.fulfill({json:next});
    });
    let release;
    const pending=new Promise(resolve=>{release=resolve;});
    await page.route("**/api/wow/characters/roster?**",async r=>{
      await pending;
      await r.fulfill({json:{regions:[{status:200,characters:heroes}]}});
    });
    await page.route("**/api/wow/characters/eu--silvermoon--elowen",r=>r.fulfill({json:{snapshot:null}}));
    const visit=async path=>page.goto(origin+path,{waitUntil:"domcontentloaded",timeout:90000});
    const card=page.locator("[data-character-card]");
    await visit("/wow/characters?lootSlot=HEAD");
    await page.waitForURL("**/account/retail?lootSlot=HEAD#characters");
    await page.locator('[data-layout="roster"]').waitFor();
    release();
    await card.first().waitFor();
    assert.equal(await card.count(),5);
    await page.getByText("Decline",{exact:true}).first().click({timeout:4000}).catch(()=>{});
    const shot=async name=>{
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForTimeout(650);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(process.env.ARCANA_SHOTS) await page.screenshot({path:process.env.ARCANA_SHOTS+"/"+name+".jpg",quality:90});
    };
    await shot("arcana-collection");
    assert.equal(await card.first().locator("a").first().getAttribute("href"),"/wow/characters/eu--silvermoon--elowen?lootSlot=HEAD#upgrades");
    const refresh=page.waitForRequest(r=>r.url().includes("roster?") && r.url().includes("refresh=1"));
    await page.getByRole("button",{name:"Refresh Battle.net",exact:true}).click();
    await refresh;
    await card.first().waitFor();
    const q=page.getByRole("searchbox",{name:"Search characters"});
    await q.fill("draenor");
    assert.equal(await card.count(),2);
    await page.getByLabel("Class",{exact:true}).selectOption({label:"Hunter"});
    assert.equal(await card.count(),1);
    await q.fill("nobody");
    await page.getByText("Clear filters").click();
    await page.getByLabel("Sort by",{exact:true}).selectOption("name");
    await page.getByRole("button",{name:"Pin Thorin"}).click();
    await card.first().getByRole("button",{name:"Unpin Thorin"}).waitFor();
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.setViewportSize({width:390,height:844});
    await visit("/ru/wow/characters");
    await page.waitForURL("**/ru/account/retail#characters");
    await card.first().waitFor();
    await shot("arcana-collection-ru");
    await visit("/account/forever#characters");
    await page.getByRole("link",{name:"Runa",exact:true}).click();
    await page.waitForURL("**/account/forever/characters/forever-1");
    await page.locator("h1").getByText("Runa").waitFor();
    await shot("arcana-import");
    assert.equal(docs.get("arcana--account--settings").payload.forever.id,"forever-0");
    await page.getByRole("button",{name:"Set as main",exact:true}).click();
    await page.setViewportSize({width:1440,height:950});
    await page.getByRole("button",{name:"Account · Runa"}).first().waitFor();
    assert.equal(docs.get("arcana--account--settings").payload.forever.id,"forever-1");
    await page.getByRole("button",{name:"Account · Runa"}).first().click();
    assert.equal(await page.locator('[popover] a[href="/account/forever/characters/forever-1"]').first().getAttribute("href"),"/account/forever/characters/forever-1");
    await page.keyboard.press("Escape");
    await visit("/account/forever/characters/forever-missing");
    await page.getByText("Character unavailable",{exact:true}).waitFor();
    await page.route("**/api/wow/characters/roster?**",r=>r.fulfill({status:503,json:{}}),{times:1});
    await visit("/account/retail#characters");
    await page.getByRole("button",{name:"Some regions are unavailable. Retry"}).waitFor();
    await page.route("**/api/wow/characters/roster?**",r=>r.fulfill({json:{regions:[]}}),{times:1});
    await page.getByRole("button",{name:"Some regions are unavailable. Retry"}).click();
    await page.getByText("No characters found.",{exact:true}).waitFor();
    assert.deepEqual(errors,[]);
    console.log("Collection, filters, pins, deep links, guide slot and separate main selection OK");
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
