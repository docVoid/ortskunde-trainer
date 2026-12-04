import { createHash } from "node:crypto";
import { copyFile, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const OUT = "out";
const EXCLUDED = [/^offline-map\//, /\.map$/, /^sw\.js$/, /^404/];

async function files(dir, base = "") {
  const list = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${e.name}` : e.name;
    if (e.isDirectory()) list.push(...(await files(path.join(dir, e.name), rel)));
    else if (!EXCLUDED.some((r) => r.test(rel))) list.push(rel);
  }
  return list;
}

async function flattenSegments() {
  let n = 0;
  for (const f of await files(OUT)) {
    const m = /^(.*?)__next\.([^/]+)\/(.+)$/.exec(f);
    if (!m) continue;
    const flat = `${m[1]}__next.${m[2]}.${m[3].replaceAll("/", ".")}`;
    await copyFile(path.join(OUT, f), path.join(OUT, flat));
    n++;
  }
  return n;
}

console.log(`Segment files flattened: ${await flattenSegments()}`);
const list = (await files(OUT)).filter((f) => !/__next\.[^/]+\//.test(f)).sort();
const hash = createHash("sha256");
for (const f of list) {
  hash.update(f);
  hash.update(String((await stat(path.join(OUT, f))).size));
  if (f.endsWith(".html") || f.endsWith(".json")) hash.update(await readFile(path.join(OUT, f)));
}
const version = hash.digest("hex").slice(0, 12);
const urls = list.map((f) => "/" + f);
const template = await readFile("scripts/sw-template.js", "utf8");
await writeFile(path.join(OUT, "sw.js"), template.replace("__VERSION__", version).replace("__FILES__", JSON.stringify(urls)));
console.log(`sw.js: ${urls.length} files, version ${version}`);
