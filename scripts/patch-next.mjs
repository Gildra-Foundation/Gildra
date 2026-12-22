#!/usr/bin/env node
// Local fix for Next.js 16 (runs as the root postinstall and in the Docker deps
// stage, so dev, CI and the production image get the same next package).
//
// The image optimizer fetches a local source image (/_next/image?url=/assets/…)
// through a mocked request/response that carries the CLIENT's socket. The static
// file sender (send + on-finished) treats the mocked response as finished once
// that socket closes, so a client that aborts while the source is read (nginx 499)
// leaves the mocked response unfinished forever. The image cache dedupes requests
// per key, so every later request for that image, width and format then hangs
// until the container is replaced (nginx 504 after 60 s; seen on the lair map and
// hero art, 2026-10-13). The internal response does not need the socket: detach it.
// Repro: apps/web/scripts/image-abort-check.mjs against a cold image cache.
//
// Second fix: every optimized picture is WebP, whatever the client's Accept header says. The CDN keeps one
// copy per address (apps/web/lib/routes/optimizedImage.ts); without this a bot that sends "*/*" could leave
// a heavy PNG or JPEG there for everyone.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const file = require.resolve("next/dist/server/image-optimizer.js");
const socketMarker = "mocked.res.socket = null; // gildra: scripts/patch-next.mjs";
const socketAnchor = "            maximumResponseBody\n        });\n        await handleRequest(mocked.req, mocked.res, (0, _url.parseReqUrl)(href));";

const formatMarker = "|| (formats || [])[0] || ''; // gildra: scripts/patch-next.mjs";
const formatAnchor = "const mimeType = getSupportedMimeType(formats || [], req.headers['accept']);";

const fixes = [
  { name: "the internal response is detached from the client socket", marker: socketMarker, anchor: socketAnchor, fixed: socketAnchor.replace("        await handleRequest", `        ${socketMarker}\n        await handleRequest`) },
  { name: "every variant is the configured format", marker: formatMarker, anchor: formatAnchor, fixed: formatAnchor.replace(/;$/, ` ${formatMarker}`) },
];

let source = readFileSync(file, "utf8");
for (const { name, marker, anchor, fixed } of fixes) {
  if (source.includes(marker)) {
    console.log(`patch-next: already done: ${name}`);
  } else if (source.split(anchor).length !== 2) {
    console.error(`patch-next: ${file} changed (Next ${require("next/package.json").version}). Check whether "${name}" is still needed, then update or drop scripts/patch-next.mjs.`);
    process.exit(1);
  } else {
    source = source.replace(anchor, () => fixed);
    writeFileSync(file, source);
    console.log(`patch-next: ${name}`);
  }
}
