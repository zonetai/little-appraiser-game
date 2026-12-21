/* 把靜態網頁複製到 dist/（Vercel 的 outputDirectory）。不需要打包，原檔照搬。 */
import { cpSync, rmSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { isSiteFile } from "./site-files.mjs";

const root = new URL("..", import.meta.url).pathname.replace(/^\/(\w:)/, "$1");
const out = join(root, "dist");
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
let n = 0;
function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (name.startsWith(".") || name === "node_modules" || name === "dist") continue;
    const p = join(dir, name), rel = relative(root, p).replaceAll("\\", "/");
    if (statSync(p).isDirectory()) { walk(p); continue; }
    if (!isSiteFile(rel)) continue;
    cpSync(p, join(out, rel)); n++;
  }
}
walk(root);
console.log(`build：已複製 ${n} 個檔案到 dist/`);
