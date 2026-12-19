const {chromium,devices}=require('playwright'),fs=require('fs');
(async()=>{
const browser=await chromium.launch({args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})
try{
for(let i=0;i<5;i++)for(const cpu of [6])for(const path of ['/wow/forever/dungeons'])for(const port of (i%2?[3286,3285]:[3285,3286])){
 const p=await browser.newPage({...devices['Pixel 5'],viewport:{width:390,height:844},deviceScaleFactor:1})
 const c=await p.context().newCDPSession(p);await c.send('Emulation.setCPUThrottlingRate',{rate:cpu})
 await p.addInitScript({content:'(()=>{const __dirname="",module={exports:{}};'+fs.readFileSync(require.resolve('next/dist/compiled/web-vitals/web-vitals.js'),'utf8')+';window.stats={CLS:0};for(const key of ["LCP","INP","CLS","TTFB","FCP"])module.exports["on"+key](m=>stats[key]=m.value,{reportAllChanges:true,durationThreshold:16})})()'})
 try{
 let r=await p.goto('http://127.0.0.1:'+port+path,{timeout:60000})
 await p.waitForTimeout(2300)
 console.log(JSON.stringify({port,i,path,width:390,cpu,status:r.status(),...await p.evaluate(()=>({...window.stats}))}))
 }catch(e){console.error(path,e.message.slice(0,130))}finally{await p.close()}
}
}finally{await browser.close()}})()
