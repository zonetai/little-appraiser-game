/* 估小泰表情圖、貼圖的「預先縮圖」：每張圖用 Lanczos（sharp 預設）縮成幾個固定寬度，放 public/assets/sized/。
   畫面上用 <Pic>（components/Pic.tsx）配 srcSet 載入，瀏覽器會挑最接近「顯示寬度 × 螢幕倍率」的那張，
   不會再把 380px 的線稿硬縮成 40px（Windows 125%／150% 縮放時特別糊）。
   換了原圖或加新圖，跑一次：npm run assets:sized */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SRC = "public/assets";
const OUT = path.join(SRC, "sized");
const WIDTHS = [40, 56, 80, 112, 160, 224];
const PICK = /^(gxt|stk)-.+\.png$|^owl(-glasses)?\.png$/;

fs.mkdirSync(OUT, { recursive: true });
const manifest = {};
/* 原圖＋「選我的小泰」的換色版（public/assets/variants/，scripts/owl-variants.mjs 產生） */
const files = [
  ...fs.readdirSync(SRC).filter((f) => PICK.test(f) && f !== "gxt-turnaround.png"),
  ...(fs.existsSync(path.join(SRC, "variants")) ? fs.readdirSync(path.join(SRC, "variants")).filter((f) => f.endsWith(".png")).map((f) => `variants/${f}`) : []),
];
fs.mkdirSync(path.join(OUT, "variants"), { recursive: true });
for (const f of files) {
  const name = f.replace(/\.png$/, "");
  const img = sharp(path.join(SRC, f));
  const { width, height } = await img.metadata();
  const ws = WIDTHS.filter((w) => w < width);
  for (const w of ws) {
    await sharp(path.join(SRC, f)).resize({ width: w, kernel: "lanczos3" }).png({ palette: true, quality: 100, effort: 10, dither: 0, compressionLevel: 9 }).toFile(path.join(OUT, `${name}-${w}.png`));
  }
  manifest[name] = [width, height, ws];
}
fs.writeFileSync("lib/ui/sized.json", JSON.stringify(manifest) + "\n");
console.log(`done: ${Object.keys(manifest).length} images`);
