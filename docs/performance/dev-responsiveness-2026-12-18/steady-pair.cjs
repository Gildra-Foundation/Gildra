const {chromium,devices}=require('playwright'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})
 try{
 for(let i=0;i<4;i++)for(const [cpu,path] of [[4,'/wow/mythic-plus'],[1,'/wow/forever/dungeons']])for(const port of (i%2?[3286,3285]:[3285,3286])){
 const p=await b.newPage({...devices['Pixel 5'],viewport:{width:390,height:844},deviceScaleFactor:1})
 try{
 const c=await p.context().newCDPSession(p);await c.send('Emulation.setCPUThrottlingRate',{rate:cpu})
 await p.addInitScript({content:'(()=>{const __dirname="",module={exports:{}};'+fs.readFileSync(require.resolve('next/dist/compiled/web-vitals/web-vitals.js'),'utf8')+';window.stats={};for(const key of ["LCP","INP","CLS","TTFB","FCP"])module.exports["on"+key](m=>stats[key]=m.value,{reportAllChanges:true,durationThreshold:16})})()'})
 await p.goto('http://127.0.0.1:'+port+path)
 await p.waitForTimeout(1000)
 const input=p.locator('main input').first();await input.focus();await p.waitForTimeout(650)
 await p.evaluate(()=>{
 window.keys=[];window.events=[]
 new PerformanceObserver(l=>l.getEntries().forEach(x=>{if(x.interactionId)events.push([x.name,Math.round(x.duration),Math.round(x.processingStart-x.startTime),Math.round(x.processingEnd-x.processingStart)])})).observe({type:'event',durationThreshold:16})
 const select=location.pathname.endsWith('dungeons')?'main details > summary':'[data-hub-dungeon-card]'
 const count=()=>[...document.querySelectorAll(select)].filter(x=>!x.closest('[hidden]')).length
 document.addEventListener('keydown',e=>{let start=e.timeStamp,k={};keys.push(k);requestAnimationFrame(()=>requestAnimationFrame(()=>{k.frame=performance.now()-start}))
 let previous=-1
 function update(){let n=count();if(n!==previous){k.count=n;k.last=performance.now()-start;requestAnimationFrame(()=>k.next=performance.now()-start);previous=n}if(performance.now()-start<650)requestAnimationFrame(update)}requestAnimationFrame(update)})
 })
 for(const key of ['r','a','Backspace','Backspace']){await input.press(key);await p.waitForTimeout(750)}
 console.log(JSON.stringify({port,i,cpu,path,...await p.evaluate(()=>({...stats,keys,events}))}))
 }finally{await p.close()}
 }
 }finally{await b.close()}
})()
