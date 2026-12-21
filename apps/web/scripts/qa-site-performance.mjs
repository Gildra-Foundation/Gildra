import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const base = process.env.BASE_URL || "https://wowarcana.com";
const label = process.env.PERF_LABEL || "baseline";
const directory = path.resolve(import.meta.dirname, "../.artifacts/site-performance", label);
fs.mkdirSync(directory, { recursive:true });
const browser = await chromium.launch({ headless:true, executablePath:process.env.CHROMIUM_PATH, args:["--no-sandbox"] });
const profiles = [{ id:"desktop", viewport:{width:1440,height:900}, cpu:1 }, { id:"mobile", viewport:{width:390,height:844}, cpu:4 }];
const runs = Number(process.env.PERF_RUNS || 3);
const results = { base, label, browserIsolation:process.env.CHROMIUM_ISOLATION || "browser default", tool:"Playwright + Chrome DevTools Protocol", field:"Lab measurements only", profiles:[], loads:[], transitions:[] };
const probe = () => {
  if (window !== window.top) return;
  window.__perf = { long:[], lcp:0, cls:0, longFrames:[] };
  for (const type of ["longtask", "largest-contentful-paint", "layout-shift"]) {
    try { new PerformanceObserver(list => { for (const e of list.getEntries()) {
      if (type === "longtask") window.__perf.long.push({ start:e.startTime, duration:e.duration });
      if (type === "largest-contentful-paint") window.__perf.lcp=e.startTime;
      if (type === "layout-shift" && !e.hadRecentInput) window.__perf.cls+=e.value;
    }}).observe({ type, buffered:true }); } catch {}
  }
  // Observe slow frames without wrapping the layout APIs or walking the DOM on every frame.
  if (PerformanceObserver.supportedEntryTypes.includes("long-animation-frame")) {
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) window.__perf.longFrames.push({
        start: entry.startTime, duration: entry.duration,
        forcedLayout: entry.scripts.reduce((ms, script) => ms + script.forcedStyleAndLayoutDuration, 0),
      });
    }).observe({ type: "long-animation-frame", buffered: true });
  }
};
async function session(profile) {
  const context=await browser.newContext({ viewport:profile.viewport, reducedMotion:"no-preference" });
  await context.addInitScript(() => {
    if (window !== window.top) return;
    localStorage.setItem("gildra-consent","declined");
    localStorage.setItem("gildra-home-music",JSON.stringify({confirmed:true,enabled:false,volume:0}));
  });
  await context.addInitScript(probe);
  const page=await context.newPage();
  const cdp=await context.newCDPSession(page);
  await cdp.send("Performance.enable");
  await cdp.send("Emulation.setCPUThrottlingRate",{rate:profile.cpu});
  if (process.env.PERF_NETWORK !== "off") await cdp.send("Network.emulateNetworkConditions",{offline:false,latency:80,downloadThroughput:4_000_000/8,uploadThroughput:1_000_000/8});
  return {context,page,cdp};
}
try {
  results.browser=browser.version();
  for (const profile of profiles) {
    results.profiles.push({...profile,network:process.env.PERF_NETWORK === "off" ? "host network" : "4Mbps down/1Mbps up, 80ms latency"});
    if (process.env.PERF_TRANSITIONS_ONLY !== "1") for (const route of ["/ru","/ru/wow","/ru/wow/raids","/ru/privacy","/ru/wow/gear","/ru/wow/rotation/fury-warrior"]) {
      for (let run=0;run<runs;run++) {
        const {context,page}=await session(profile);
        const response = await page.goto(base+route,{waitUntil:"load",timeout:90000});
        if (!response?.ok()) throw new Error(`${route} returned ${response?.status()}`);
        await page.waitForTimeout(3500);
        const row=await page.evaluate(() => {
          const p=window.__perf, nav=performance.getEntriesByType("navigation")[0], entries=performance.getEntriesByType("resource");
          const bytes={js:0,css:0,img:0,font:0,total:0};
          for (const e of entries) { const size=e.encodedBodySize; bytes.total+=size;if(/\.js(?:\?|$)/.test(e.name))bytes.js+=size;else if(/\.css(?:\?|$)/.test(e.name))bytes.css+=size;else if(/\.woff2?(?:\?|$)/.test(e.name))bytes.font+=size;else if(/\.(?:avif|webp|png|jpe?g|svg)(?:\?|$)|\/_next\/image/.test(e.name))bytes.img+=size; }
          const animations=document.getAnimations().filter(a=>a.playState==="running");
          return {destination:location.pathname,redirects:nav.redirectCount,ttfb:nav.responseStart-nav.startTime,lcp:p.lcp,cls:p.cls,tbt:p.long.reduce((sum,e)=>sum+Math.max(0,e.duration-50),0),maxTask:Math.max(0,...p.long.map(e=>e.duration)),bytes,nodes:document.querySelectorAll("*").length,animations:animations.length,resources:entries.sort((a,b)=>b.encodedBodySize-a.encodedBodySize).slice(0,8).map(e=>({url:e.name,size:e.encodedBodySize,duration:e.duration}))};
        });
        results.loads.push({profile:profile.id,route,run,...row});
        console.log(`Load ${profile.id} ${route} #${run+1}: LCP ${Math.round(row.lcp)}ms, TBT ${Math.round(row.tbt)}ms, ${Math.round(row.bytes.total/1024)}KiB`);
        await context.close();
      }
    }
    for (const route of ["/ru","/ru/wow/raids"]) for(let run=0;run<runs;run++) {
      const {context,page,cdp}=await session(profile);
      const errors=[];page.on("pageerror",e=>errors.push(e.message));
      await page.goto(base+route,{waitUntil:"load",timeout:90000});
      await page.locator('[data-book-navigation="idle"] [data-book-route-frame]').waitFor();
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForTimeout(1200);
      const destination = route === "/ru" ? "/ru/wow/raids" : "/ru";
      // Use the page's actual Next link. Hidden menu links can be plain anchors until opened.
      const link = page.locator(`a[href="${destination}"]:visible`).first();
      await link.waitFor();
      const trace = process.env.PERF_TRACE === "1" && run === 0;
      if(trace) await cdp.send("Tracing.start",{categories:"devtools.timeline,v8,blink.user_timing,disabled-by-default-v8.cpu_profiler",transferMode:"ReturnAsStream"});
      const before=(await cdp.send("Performance.getMetrics")).metrics;
      const row = await link.evaluate(async (anchor, target) => {
        const p = window.__perf;
        const start = performance.now();
        const times = [start];
        let readyMs;
        const phases = [];
        anchor.click();
        const clickMs = performance.now() - start;
        // The current runtime uses route state and optional native View Transitions.
        // On software renderers and with reduced motion there need not be a transition.
        while (true) {
          await new Promise(resolve => requestAnimationFrame(resolve));
          const now = performance.now();
          times.push(now);
          const phase = document.querySelector("[data-book-navigation]")?.dataset.routeState;
          if (phase !== phases.at(-1)?.phase) phases.push({phase, at:now-start});
          if (location.pathname === target && phase === "idle" && !document.querySelector("[data-book-route-loading]")) {
            readyMs ??= now - start;
            if (now - start >= readyMs + 900 && !document.documentElement.hasAttribute("data-route-turn")) break;
          }
          if (now - start > 30000) throw new Error(`Navigation did not settle on ${target}`);
        }
        const gaps = times.slice(1).map((time, index) => time - times[index]);
        const tasks = p.long.filter(task => task.start >= start);
        const longFrames = p.longFrames.filter(frame => frame.start >= start);
        return {
          clickMs, readyMs, duration:times.at(-1)-start, phases, longFrames,
          maxFrameGap:Math.max(...gaps), framesOver50:gaps.filter(gap => gap > 50).length,
          tbt:tasks.reduce((sum, task) => sum + Math.max(0, task.duration-50), 0),
          maxTask:Math.max(0,...tasks.map(task => task.duration)),
        };
      }, destination, {timeout: 35000});
      const after=(await cdp.send("Performance.getMetrics")).metrics;
      row.mainThread=Object.fromEntries(after.filter(m=>["TaskDuration","ScriptDuration","LayoutDuration","RecalcStyleDuration","LayoutCount","RecalcStyleCount","JSHeapUsedSize"].includes(m.name)).map(m=>[m.name,m.value-(before.find(b=>b.name===m.name)?.value||0)]));
      if(trace){const complete=new Promise(resolve=>cdp.once("Tracing.tracingComplete",resolve));await cdp.send("Tracing.end");const {stream}=await complete;let chunks="";for(;;){const chunk=await cdp.send("IO.read",{handle:stream});chunks+=chunk.data;if(chunk.eof)break}await cdp.send("IO.close",{handle:stream});fs.writeFileSync(path.join(directory,`transition-${profile.id}-${route.replaceAll("/", "-")}.json`),chunks)}
      results.transitions.push({profile:profile.id,route,destination,run,...row,errors});
      if (errors.length) throw new Error(errors.join("\n"));
      console.log(`Transition ${profile.id} ${route} #${run+1}: click ${Math.round(row.clickMs)}ms, blocked ${Math.round(row.tbt)}ms, max task ${Math.round(row.maxTask)}ms, ready ${Math.round(row.readyMs)}ms, longest frame ${Math.round(row.maxFrameGap)}ms`);
      await context.close();
    }
  }
} finally { fs.writeFileSync(path.join(directory,"measurements.json"),JSON.stringify(results,null,2));await browser.close(); }
