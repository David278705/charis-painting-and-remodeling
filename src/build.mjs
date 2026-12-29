// npm run build  -> genera los HTML, js/ y sitemap desde src/
// npm run dev    -> lo mismo y abre un servidor local en http://localhost:4301
import { build } from "esbuild";
import { writeFileSync, readFileSync, readdirSync, rmSync, existsSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { pages, site } from "./pages.mjs";

const root = resolve(fileURLToPath(import.meta.url), "../..");
if (existsSync(join(root, "js"))) for (const f of readdirSync(join(root, "js"))) if (/^(main|wall|glass|chunk)-?.*\.js$/.test(f)) rmSync(join(root, "js", f));
const out = await build({
  entryPoints: [join(root, "src/main.js")], bundle: true, splitting: true, format: "esm", minify: true,
  target: "es2022", outdir: join(root, "js"), chunkNames: "chunk-[hash]", legalComments: "none", logLevel: "info", metafile: true,
});
// La escena 3D se pide desde el HTML, sin esperar a main.js
const three = Object.entries(out.metafile.outputs).find(([, o]) => Object.keys(o.inputs).some((i) => /src\/(wall|glass)\.js$/.test(i)))[0].split("/").pop();
for (const p of pages) writeFileSync(join(root, p.file), p.html.replace("<!--3d-->", `<link rel="modulepreload" href="/js/${three}" />`));
const today = new Date().toISOString().slice(0, 10);
writeFileSync(join(root, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.filter((p) => !p.noindex).map((p) => `  <url><loc>${site.url}${p.path}</loc><lastmod>${today}</lastmod></url>`).join("\n")}
</urlset>
`);
writeFileSync(join(root, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
console.log(`${pages.length} páginas generadas`);

if (process.argv.includes("--serve")) {
  const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".mp4": "video/mp4", ".xml": "text/xml", ".txt": "text/plain" };
  createServer((q, r) => {
    let f = normalize(join(root, decodeURIComponent(q.url.split("?")[0])));
    if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
    if (/[\\/]$/.test(f)) f += "index.html";
    let b; try { b = readFileSync(f); } catch { r.writeHead(404); return r.end("404"); }
    const h = { "content-type": types[extname(f)] || "application/octet-stream", "accept-ranges": "bytes", "cache-control": "no-store" };
    const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || "");
    if (m) { const a = +m[1], z = m[2] ? +m[2] : b.length - 1; h["content-range"] = `bytes ${a}-${z}/${b.length}`; r.writeHead(206, h); return r.end(b.subarray(a, z + 1)); }
    r.writeHead(200, h); r.end(b);
  }).listen(site.port, "127.0.0.1", () => console.log(`http://localhost:${site.port}`));
}
