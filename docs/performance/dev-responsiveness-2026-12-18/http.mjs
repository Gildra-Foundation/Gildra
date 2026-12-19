import {createHash} from 'node:crypto'
import fs from 'node:fs'
for(let i=0;i<16;i++)for(let path of fs.readFileSync('sample','utf8').trim().split('\n')){
 const start=performance.now(),r=await fetch('http://127.0.0.1:3240'+path),ttfb=performance.now()-start,html=await r.text(),end=performance.now()-start
 const links=html.match(/href="[^"]*hero=\d+[^"]*"/g)||[]
 console.log(JSON.stringify({i,path,status:r.status,ttfb,end,count:links.length,hash:createHash('sha256').update(links.sort().join()).digest('hex')}))
}
