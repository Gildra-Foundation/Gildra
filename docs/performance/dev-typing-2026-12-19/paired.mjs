import fs from 'node:fs'
import {chromium,devices} from 'playwright'
const ports=process.argv[2].split(',').map(Number), passes=Number(process.argv[3]),suite=process.argv[4]
const guest=fs.readFileSync('sample','utf8').trim().split('\n')
const cases=[{path:'/wow/mythic-plus',width:390,cpu:6},{path:'/wow/forever/dungeons',width:390,cpu:1},{path:'/wow/mythic-plus/meta',width:390,cpu:0}]
const browser=await chromium.launch({args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})
try{
for(let i=0;i<passes;i++)for(const {path,width,cpu,auth=false} of cases)for(const port of (i%2?[...ports].reverse():ports)){
 const origin='http://127.0.0.1:'+port
 const p=await browser.newPage({...(cpu ? devices["Pixel 5"] : {}),deviceScaleFactor:1,viewport:{width,height:844}})
 if(cpu)await (await p.context().newCDPSession(p)).send("Emulation.setCPUThrottlingRate",{rate:cpu})
 try{
 await p.addInitScript(()=>{
 performance.setResourceTimingBufferSize(2000)
 window.cls=0
 new PerformanceObserver(l=>l.getEntries().forEach(x=>{if(!x.hadRecentInput)window.cls+=x.value})).observe({type:'layout-shift',buffered:true})
 window.lcp=0;window.tbt=0
 new PerformanceObserver(l=>{let e=l.getEntries().at(-1);window.lcp=e.startTime;window.src=e.url?.split('/').pop().slice(0,100)||e.element?.tagName}).observe({type:'largest-contentful-paint',buffered:true})
 new PerformanceObserver(l=>l.getEntries().forEach(x=>window.tbt+=Math.max(0,x.duration-50))).observe({type:'longtask',buffered:true})
 if(location.pathname.endsWith('/characters'))new MutationObserver((_,o)=>{if(document.querySelector('[data-character-card]')){window.cards=performance.now();o.disconnect()}}).observe(document,{subtree:true,childList:true})
 })
 const response=await p.goto(origin+path,{timeout:35000})
 if(response.status()!==200||new URL(p.url()).pathname!==path)throw Error('response '+response.status())
 if(path.endsWith('/characters'))await p.locator('[data-character-card]').first().waitFor({state:'attached',timeout:7000})
 await p.waitForTimeout(600)
 const data=await p.evaluate(()=>{
 const n=performance.getEntriesByType('navigation')[0],r=performance.getEntriesByType('resource').filter(x=>x.name.startsWith(location.origin)),sum=a=>a.reduce((s,x)=>s+x.transferSize,0),ext=re=>sum(r.filter(x=>re.test(new URL(x.name).pathname)))
 const roster=r.filter(x=>x.name.includes('/roster?'))
 return {art:r.find(x=>x.name.endsWith(window.src))?.responseEnd,dom:document.querySelectorAll('*').length,cls,lcp,src:window.src,ttfb:n.responseStart,fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,load:n.loadEventEnd,tbt,bytes:sum(r)+n.transferSize,js:ext(/\.js$/),css:ext(/\.css$/),requests:r.filter(x=>x.transferSize).length+1,cards:window.cards,count:document.querySelectorAll('[data-character-card]').length,roster:roster.length,start:roster[0]?.startTime,end:roster[0]?.responseEnd}
 })
 if(!data.lcp||path.endsWith('/characters')&&(data.count!==36||data.roster!==1))throw Error(JSON.stringify(data))
 console.log(JSON.stringify({port,i,path,width,cpu,auth,...data}))
 }finally{await p.close()}
}
}finally{await browser.close()}
