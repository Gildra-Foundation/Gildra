// Writes one ready HTML page for every address, the sitemap and the page for a lost visitor.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "gallery-dist");
const site = "https://components.wowarcana.com";
const { paths, render, root: html } = await import(pathToFileURL(join(root, "node_modules/.cache/gallery-server/entry-server.js")).href);
const template = readFileSync(join(out, "index.html"), "utf8");
const escape = (text) => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
const put = (file, content) => { mkdirSync(dirname(join(out, file)), { recursive: true }); writeFileSync(join(out, file), content); };

function page(path, found = true) {
  const { title, description, html: body } = render(path);
  const head = found
    ? `<meta name="description" content="${escape(description)}" />\n    <link rel="canonical" href="${site}${path}" />\n    <meta property="og:title" content="${escape(title)}" />\n    <meta property="og:description" content="${escape(description)}" />\n    <meta property="og:url" content="${site}${path}" />\n    <meta property="og:image" content="${site}/art/brand/cards/og-card.png" />\n    <meta name="twitter:card" content="summary_large_image" />`
    : '<meta name="robots" content="noindex" />';
  return template
    .replace('<html lang="en">', () => `<html lang="en" class="${html.className}" ${Object.entries(html.attributes).map(([name, value]) => `${name}="${value}"`).join(" ")}>`)
    .replace(/<title>.*<\/title>/, () => `<title>${escape(title)}</title>`)
    .replace("<!--head-->", () => `${head}\n    <script>${html.script}</script>`)
    .replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
}
for (const path of paths) put(`${path.slice(1)}index.html`, page(path));
put("404.html", page("/404/", false));
put("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((path) => `  <url><loc>${site}${path}</loc></url>`).join("\n")}\n</urlset>\n`);
put("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
put("CNAME", "components.wowarcana.com\n");
console.log(`${paths.length} pages`);
