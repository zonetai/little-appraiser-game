/* 「選我的小泰」的換色版：拿公司原本的估小泰 PNG，只把藍綠色（領結、眉毛羽毛）那一色系的像素做色相偏移，
   其他顏色（墨線、白身體、黃腳、橘嘴）完全不動。不畫任何新線條。
   反鋸齒邊緣的像素也屬於同一色系（飽和度比較低），一起轉色相、亮度照舊，邊緣就會自然。
   產生：public/assets/variants/{原圖名}-{顏色}.png。改了要重跑：npm run assets:variants（再跑 npm run assets:sized） */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SRC = "public/assets";
const OUT = path.join(SRC, "variants");
export const BASES = ["owl", "owl-glasses", "gxt-happy", "gxt-wink", "gxt-ok", "gxt-sparkle"];
/* hue：目標色相；s、l：飽和度與亮度的倍率（黃色要亮一點才不會變土黃） */
export const COLORS = {
  green: { hue: 112, s: 0.85, l: 1.12 },
  coral: { hue: 12, s: 1.0, l: 1.5 },
  purple: { hue: 258, s: 0.75, l: 1.3 },
  pink: { hue: 334, s: 0.85, l: 1.6 },
  gold: { hue: 42, s: 1.0, l: 1.55 },
};
const LO = 168, HI = 218; // 原圖藍綠色的色相範圍（約 190°）

function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hsl2rgb(h, s, l) {
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => { t = (t + 360) % 360 / 360; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
  return [f(h + 120), f(h), f(h - 120)].map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255));
}

fs.mkdirSync(OUT, { recursive: true });
for (const base of BASES) {
  const { data, info } = await sharp(path.join(SRC, `${base}.png`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (const [cid, c] of Object.entries(COLORS)) {
    const px = Buffer.from(data);
    for (let i = 0; i < px.length; i += 4) {
      if (!px[i + 3]) continue;
      const [h, s, l] = rgb2hsl(px[i], px[i + 1], px[i + 2]);
      if (s < 0.12 || h < LO || h > HI) continue;
      /* 亮度提高時，越暗的像素（靠近墨線）提高得越少，線條才不會變灰 */
      const l2 = Math.min(0.92, l * (1 + (c.l - 1) * Math.min(1, l / 0.45)));
      const [r, g, b] = hsl2rgb(c.hue, Math.min(1, s * c.s), l2);
      px[i] = r; px[i + 1] = g; px[i + 2] = b;
    }
    await sharp(px, { raw: info }).png({ compressionLevel: 9, palette: true, quality: 100, effort: 10, dither: 0 }).toFile(path.join(OUT, `${base}-${cid}.png`));
  }
}
console.log("done");
