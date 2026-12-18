const { chromium } = require('playwright'), fs = require('fs');
(async () => {
    const b = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] });
    for (let i = 0; i < 3; i++)
        for (const width of [390, 1440])
            for (const path of fs.readFileSync(__dirname + '/sample.txt', 'utf8').trim().split('\n')) {
                const p = await b.newPage({ viewport: { width, height: width === 390 ? 844 : 900 } });
                await p.addInitScript(() => { window.lcp = 0; window.tbt = 0; new PerformanceObserver(l => window.lcp = l.getEntries().at(-1).startTime).observe({ type: 'largest-contentful-paint', buffered: true }); new PerformanceObserver(l => l.getEntries().forEach(x => window.tbt += Math.max(0, x.duration - 50))).observe({ type: 'longtask', buffered: true }); });
                try {
                    const res = await p.goto('http://127.0.0.1:3240' + path, { timeout: 35000 });
                    await p.waitForTimeout(1000);
                    console.log(JSON.stringify({ i, path, width, status: res.status(), ...await p.evaluate(() => {
                            const n = performance.getEntriesByType('navigation')[0], r = performance.getEntriesByType('resource').filter(x => x.name.startsWith(location.origin));
                            const sum = a => a.reduce((s, x) => s + x.transferSize, 0), ext = re => sum(r.filter(x => re.test(new URL(x.name).pathname)));
                            return { ttfb: n.responseStart, load: n.loadEventEnd, lcp: window.lcp, fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime, bytes: sum(r) + n.transferSize, requests: r.filter(x => x.transferSize).length + 1, js: ext(/\.js$/), css: ext(/\.css$/), images: ext(/\.(avif|webp|svg|jpe?g|png)$|_next\/image$/), tbt: window.tbt, top: r.sort((a, b) => b.transferSize - a.transferSize).slice(0, 14).map(x => [x.name.slice(location.origin.length, 150), x.transferSize]) };
                        }) }));
                }
                catch (e) {
                    console.error(path, e.message);
                }
                finally {
                    await p.close();
                }
            }
    await b.close();
})();
