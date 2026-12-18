const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})
 try{
 for (const locale of ['','/ru']){
 let ref
 for (const port of [3240,3286]){
 const p=await b.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
 const url='http://127.0.0.1:'+port+locale+'/wow/forever/dungeons'
 await p.goto(url);await p.waitForTimeout(1200)
 const input=p.locator('main input').first(),box=p.locator('main strong[aria-live="polite"]').locator('..')
 const snapshot=async()=>box.evaluate(e=>[e.querySelector('strong').innerText,...Array.from(e.querySelectorAll('a'),a=>[a.innerText,a.getAttribute('href')])])
 const rows=[]
 for(const query of ['ra','sword','ra']){
 await input.fill(query);await p.waitForTimeout(600)
 assert.equal(new URL(p.url()).searchParams.get('q'),query)
 if(!await box.count()){rows.push([]);continue}
 const first=await snapshot();rows.push(first)
 if(await box.locator('button').count()){
 assert.equal(first.length,9)
 await box.locator('button').click();await p.waitForTimeout(400)
 const next=await snapshot();assert.deepEqual(next.slice(0,9),first);rows.push(next)
 }}
 console.log(port,locale,rows.map(r=>[r[0],r.length-1]))
 if(ref)assert.deepEqual(rows,ref)
 else ref=rows
 assert.ok(rows.some(x=>x.length===21))
 await p.reload();await p.waitForTimeout(1000);assert.equal(await input.inputValue(),'ra')
 assert.deepEqual(await snapshot(),rows[0])
 await p.close()
 }
 }
 }finally{await b.close()}
})()
