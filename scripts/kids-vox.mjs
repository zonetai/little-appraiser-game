/* 幼兒園版語音清單：把 public/kids-voice.js（window.KIDS_VOX／KIDS_VOX_V，舊版與錄音室共用）
   轉成 lib/kids/voxdata.ts 給新版 React 頁面用。匯入新錄音、改了 kids-voice.js 之後跑一次：
     node scripts/kids-vox.mjs
   只檢查兩邊是否一致（不寫檔，有差異時結束碼 1）：
     node scripts/kids-vox.mjs --check */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "public", "kids-voice.js");
const OUT = join(ROOT, "lib", "kids", "voxdata.ts");

export function readLegacyVox() {
  const win = {};
  vm.runInNewContext(readFileSync(SRC, "utf8"), { window: win }, { filename: SRC });
  if (!win.KIDS_VOX || typeof win.KIDS_VOX !== "object") throw new Error("kids-voice.js 沒有 window.KIDS_VOX");
  return { vox: win.KIDS_VOX, v: String(win.KIDS_VOX_V || "1") };
}

function render({ vox, v }) {
  const keys = Object.keys(vox);
  const rows = [];
  for (let i = 0; i < keys.length; i += 6) rows.push("  " + keys.slice(i, i + 6).map((k) => `"${k}": ${vox[k]},`).join(" "));
  return `/* 自動產生，請不要手動修改：node scripts/kids-vox.mjs（來源 public/kids-voice.js）
   估小泰預錄語音：檔名（句子的 FNV-1a 雜湊）→ 秒數；KIDS_VOX_V 是快取版本（?v=）。共 ${keys.length} 句。 */
export const KIDS_VOX_V = ${JSON.stringify(v)};

export const KIDS_VOX: Record<string, number> = {
${rows.join("\n")}
};
`;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === join(process.argv[1]);
if (isMain) {
  const data = readLegacyVox();
  const text = render(data);
  if (process.argv.includes("--check")) {
    let cur = "";
    try { cur = readFileSync(OUT, "utf8"); } catch {}
    if (cur.replace(/\r\n/g, "\n") !== text) { console.error("lib/kids/voxdata.ts 跟 public/kids-voice.js 不一致：請跑 node scripts/kids-vox.mjs"); process.exit(1); }
    console.log(`voxdata.ts 與 kids-voice.js 一致（${Object.keys(data.vox).length} 句，版本 ${data.v}）`);
  } else {
    writeFileSync(OUT, text);
    console.log(`寫入 lib/kids/voxdata.ts：${Object.keys(data.vox).length} 句，版本 ${data.v}`);
  }
}
