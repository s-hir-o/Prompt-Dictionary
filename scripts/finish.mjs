// Runs after `next build`. Adds the files GitHub Pages and AdSense look for next to the pages.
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

/* a server build has no out folder to finish */
if (existsSync(out)) {
  flatten(out);
  const id = JSON.parse(readFileSync("site.json", "utf8")).adsense.match(/pub-\d{16}/)?.[0];
  if (id) writeFileSync(path.join(out, "ads.txt"), `google.com, ${id}, DIRECT, f08c47fec0942fa0\n`);
  writeFileSync(path.join(out, ".nojekyll"), ""); // keep the _next folder
}
