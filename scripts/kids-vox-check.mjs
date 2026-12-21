/* 幼兒園版語音檢查：新版（lib/kids/content.ts＋hash.ts）說的每一句話，雜湊要跟舊版 public/kids.js 一模一樣，
   而且每一句都要有 public/assets/voice/<雜湊>.mp3。順便比對資料表（題目規則用的名稱、位置、數量）沒有被改到。
     node scripts/kids-vox-check.mjs
   有問題時列出來、結束碼 1。 */
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { readLegacyVox } from "./kids-vox.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const ts = require("typescript");

/* 舊版：在沙盒裡跑 public/kids.js（沒有 document，所以不會啟動畫面，只匯出 allPhrases／vh） */
const legacyCtx = vm.createContext({ module: { exports: {} }, TextEncoder, console, setTimeout, clearTimeout });
vm.runInContext(readFileSync(join(ROOT, "public/kids.js"), "utf8"), legacyCtx, { filename: "public/kids.js" });
const legacy = legacyCtx.module.exports;
const legacyTables = JSON.parse(vm.runInContext(`JSON.stringify({ T, PRAISE, TRYAGAIN, ZH, ZHC,
  STICKERS, intros: GAMES.map(g => [g.id, g.name, g.intro]), walls: WALLS.map(w => w[1]), roofs: ROOFS.map(r => r[1]),
  CNT: CNT.map(c => [c[1], c[2]]), JOBS: JOBS.map(j => [j.job, j.place]), PROBS: PROBS.map(p => [p.n, p.z, p.t]),
  NICE: NICE.map(n => [n[1], n[2]]), SPOTS, MEM: MEM.map(m => m[1]), YARD: YARD.map(y => y[1]), WSTYLE, BSTEPS })`, legacyCtx));

/* 新版：把 TS 轉成 JS 再載入（這兩個檔沒有 import） */
function loadTs(rel) {
  const src = readFileSync(join(ROOT, rel), "utf8");
  const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  vm.runInNewContext(js, { module: mod, exports: mod.exports, TextEncoder, console }, { filename: rel });
  return mod.exports;
}
const C = loadTs("lib/kids/content.ts");
const H = loadTs("lib/kids/hash.ts");
const portTables = {
  T: C.T, PRAISE: C.PRAISE, TRYAGAIN: C.TRYAGAIN, ZH: C.ZH, ZHC: C.ZHC,
  STICKERS: C.STICKERS, intros: C.GAMES.map((g) => [g.id, g.name, g.intro]), walls: C.WALLS.map((w) => w[1]), roofs: C.ROOFS.map((r) => r[1]),
  CNT: C.CNT.map((c) => [c[1], c[2]]), JOBS: C.JOBS.map((j) => [j.job, j.place]), PROBS: C.PROBS.map((p) => [p.n, p.z, p.t]),
  NICE: C.NICE.map((n) => [n[1], n[2]]), SPOTS: C.SPOTS, MEM: C.MEM.map((m) => m[1]), YARD: C.YARD.map((y) => y[1]), WSTYLE: C.WSTYLE, BSTEPS: C.BSTEPS,
};

const problems = [];
/* 1. 資料表逐項比對 */
for (const k of Object.keys(legacyTables)) {
  const a = JSON.stringify(legacyTables[k]), b = JSON.stringify(portTables[k]);
  if (a !== b) problems.push(`資料表 ${k} 跟舊版不一樣：\n    舊 ${a}\n    新 ${b}`);
}
/* 2. 句子集合與雜湊 */
const oldList = legacy.allPhrases(), newList = C.allPhrases();
const oldSet = new Set(oldList), newSet = new Set(newList);
for (const t of newList) if (!oldSet.has(t)) problems.push(`新版多了舊版沒有的句子：${t}`);
for (const t of oldList) if (!newSet.has(t)) problems.push(`新版少了舊版的句子：${t}`);
const oldGroups = JSON.stringify(legacy.phraseGroups()), newGroups = JSON.stringify(C.phraseGroups());
if (oldGroups !== newGroups) problems.push("phraseGroups() 的分組、順序或說明跟舊版不一樣（錄音室看到的清單會不同）");
for (const t of newList) if (H.vh(t) !== legacy.vh(t)) problems.push(`雜湊不一致：${t}（舊 ${legacy.vh(t)}／新 ${H.vh(t)}）`);

/* 3. 每一句都要有 mp3 檔與秒數 */
const { vox } = readLegacyVox();
const missingOld = [], missingNew = [];
for (const t of oldList) { const h = legacy.vh(t); if (!vox[h] || !existsSync(join(ROOT, "public/assets/voice", h + ".mp3"))) missingOld.push(t); }
for (const t of newList) {
  const h = H.vh(t);
  if (!vox[h]) missingNew.push(`${t}（${h}：KIDS_VOX 沒有）`);
  else if (!existsSync(join(ROOT, "public/assets/voice", h + ".mp3"))) missingNew.push(`${t}（${h}.mp3 檔案不存在）`);
}
for (const m of missingNew) problems.push(`缺語音：${m}`);

console.log(`舊版 ${oldList.length} 句／新版 ${newList.length} 句；集合相同：${newList.every((t) => oldSet.has(t)) && oldList.every((t) => newSet.has(t))}`);
console.log(`新版有 mp3 的句子：${newList.length - missingNew.length}/${newList.length}；舊版缺檔：${missingOld.length}${missingOld.length ? "（" + missingOld.join("、") + "）" : ""}`);
if (problems.length) { console.error("\n有問題：\n- " + problems.join("\n- ")); process.exit(1); }
console.log("全部通過：每一句都對得到同一個語音檔。");
