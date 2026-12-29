// Runs after `next build`. Adds the files GitHub Pages and AdSense look for next to the pages.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const out = process.argv[2] ?? "out";

/*
  Next 16.5 on Windows saves a page's preload files as __next.a/b.txt, but the browser asks for __next.a.b.txt.
  Without this, every preload would be a 404. On Linux the names are already right and nothing happens.
*/
function flatten(dir) {
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name === "_next") continue;
    const at = path.join(dir, d.name);
    if (!d.name.startsWith("__next.")) flatten(at);
    else {
      for (const f of readdirSync(at, { recursive: true, withFileTypes: true }))
        if (f.isFile()) renameSync(path.join(f.parentPath, f.name), path.join(dir, [d.name, ...path.relative(at, path.join(f.parentPath, f.name)).split(path.sep)].join(".")));
      rmSync(at, { recursive: true });
    }
  }
}

/*
  A content policy in every page: only this site's own scripts run, and each inline one is listed by its hash.
  GitHub Pages can't send it as a header. AdSense loads scripts from anywhere, so with ads on only the basics stay.
*/
function policy(html, site) {
  const basics = "object-src 'none'; base-uri 'self'";
  if (site.adsense.trim()) return basics;
  const hashes = new Set();
  for (const [, attrs, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g))
    if (code && !attrs.includes("ld+json")) hashes.add(`'sha256-${createHash("sha256").update(code).digest("base64")}'`);
  const asks = /^https:/.test(site.assistant.trim()) ? ` ${new URL(site.assistant.trim()).origin}` : "";
  return [
    "default-src 'self'",
    `script-src 'self' ${[...hashes].join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "media-src 'self' https:",
    `connect-src 'self'${asks}`,
    "form-action 'self'",
    basics,
  ].join("; ");
}

/* checks and completes the text files that will be public */
function seal(site) {
  for (const f of readdirSync(out, { recursive: true, withFileTypes: true })) {
    if (!f.isFile() || !/\.(html|js|css|txt|json|xml|svg|map)$/.test(f.name)) continue;
    const at = path.join(f.parentPath, f.name);
    const text = readFileSync(at, "utf8");
    if (/sk-[0-9a-f]{64}/i.test(text)) throw new Error(`${at} contains a Kuro key. Nothing may be published until it is removed.`);
    if (!f.name.endsWith(".html") || text.includes('http-equiv="Content-Security-Policy"')) continue;
    /* right after the charset, before the first script */
    const done = text.replace(/<meta charSet="utf-8"\/>/i, (m) => `${m}<meta http-equiv="Content-Security-Policy" content="${policy(text, site)}"/>`);
    if (done === text) throw new Error(`${at} has no place for the content policy.`);
    writeFileSync(at, done);
  }
}

/* a server build has no out folder to finish */
if (existsSync(out)) {
  flatten(out);
  const site = JSON.parse(readFileSync("site.json", "utf8"));
  seal(site);
  const id = site.adsense.match(/pub-\d{16}/)?.[0];
  if (id) writeFileSync(path.join(out, "ads.txt"), `google.com, ${id}, DIRECT, f08c47fec0942fa0\n`);
  writeFileSync(path.join(out, ".nojekyll"), ""); // keep the _next folder
}
