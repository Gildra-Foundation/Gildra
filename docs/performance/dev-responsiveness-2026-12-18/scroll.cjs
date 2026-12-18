const {chromium,devices}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})
 try{
 for (const locale of ['','/ru']) for(const width of [360,390,640,900]){
 const p=await b.newPage({...devices['Pixel 5'],viewport:{width,height:844},deviceScaleFactor:1})
 await p.goto('http://127.0.0.1:'+process.argv[2]+locale+'/wow/mythic-plus')
 await p.waitForTimeout(700)
 const cards=p.locator('[data-hub-dungeon-card]')
 assert.equal(await cards.count(),8)
 const visibility=await cards.first().evaluate(e=>getComputedStyle(e).contentVisibility)
 console.log(locale,width,visibility)
 assert.equal(visibility,width<=640?'auto':'visible')
 for(const i of [7,3,0]){
 const card=cards.nth(i)
 await card.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}))
 await p.waitForTimeout(650)
 assert.ok(await card.evaluate(e=>{
 const r=e.getBoundingClientRect()
 return r.bottom>0&&r.top<innerHeight&&e.querySelector('a').offsetHeight>0&&e.getAttribute('aria-hidden')!=='true'&&getComputedStyle(e).opacity!=='0'&&document.documentElement.scrollWidth<=innerWidth
 }))
 }
 await p.close()
 }
 }finally{await b.close()}
})()
