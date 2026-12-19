const {chromium,devices}=require('playwright'),fs=require('fs');
(async()=>{
const browser=await chromium.launch({args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})
try{
for(let i=0;i<4;i++)for(const cpu of [6])for(const path of ['/wow/mythic-plus','/wow/forever/dungeons'])for(const port of [3240]){
 const p=await browser.newPage({...devices['Pixel 5'],viewport:{width:390,height:844},deviceScaleFactor:1})
 const c=await p.context().newCDPSession(p);await c.send('Emulation.setCPUThrottlingRate',{rate:cpu})
 await p.addInitScript({content:'(()=>{const __dirname="",module={exports:{}};'+fs.readFileSync(require.resolve('next/dist/compiled/web-vitals/web-vitals.js'),'utf8')+';window.stats={CLS:0};for(const key of ["LCP","INP","CLS","TTFB","FCP"])module.exports["on"+key](m=>stats[key]=m.value,{reportAllChanges:true,durationThreshold:16})})()'})
 try{
 let r=await p.goto('http://127.0.0.1:'+port+path,{timeout:60000})
 await p.waitForTimeout(1000)
 let input=p.locator('main input').first()
 await input.focus()
 await p.evaluate(()=>{window.t=[];window.ev=[];new PerformanceObserver(l=>l.getEntries().forEach(x=>{if(x.interactionId)ev.push([x.name,x.duration,Math.round(x.processingStart-x.startTime),Math.round(x.processingEnd-x.processingStart)])})).observe({type:"event",durationThreshold:16});document.addEventListener('keydown',e=>{let start=e.timeStamp;requestAnimationFrame(()=>requestAnimationFrame(()=>t.push(performance.now()-start)))})})
 await p.evaluate(()=>{
   window.edits=[]; window.changes=[]
   const retail=location.pathname.endsWith('mythic-plus')
   const count=()=>[...document.querySelectorAll(retail?'[data-hub-dungeon-card]':'main details > summary')].filter(el=>!el.closest('[hidden]')).length
   let prev=count()
   document.addEventListener('keydown',e=>edits.push(e.timeStamp),true)
   const observer=new MutationObserver(()=>{
     const n=count()
     if(n!==prev){
       prev=n
       const start=performance.now()
       requestAnimationFrame(()=>requestAnimationFrame(()=>changes.push({n,start,frame:performance.now()})))
     }
   })
   observer.observe(document.querySelector('main'),{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']})
 })
 for(const key of ['r','a','i','d']){await p.keyboard.press(key);await p.waitForTimeout(70)}
 await p.waitForTimeout(1100)
 for(let j=0;j<4;j++){await p.keyboard.press('Backspace');await p.waitForTimeout(70)}
 await p.waitForTimeout(1700)
 console.log(JSON.stringify({port,i,path,width:390,cpu,status:r.status(),...await p.evaluate(()=>({...window.stats,t,ev,changes,edits,heap:performance.memory?.usedJSHeapSize}))}))
 }catch(e){console.error(path,e.message.slice(0,130))}finally{await p.close()}
}
}finally{await browser.close()}})()
