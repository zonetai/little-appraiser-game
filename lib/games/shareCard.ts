"use client";
/* 今日委託的分享圖（1080×1350，適合 LINE、IG 限動）。
   圖上不放估小泰的答案，朋友看了還是可以自己去估，不會被爆雷。 */

type Card = { date: string; title: string; client: string; stars: number; beat: number; diff: string; found?: number; owl: string };

const INK = "#1b1b1b", SKY = "#d9f0fb", GOLD = "#ffc531", BLUE = "#1689c7", RED = "#d9442b", PAPER = "#fffdf6";

function cssFont(v: string, fallback: string) {
  const f = getComputedStyle(document.body).getPropertyValue(v).trim();
  return f || fallback;
}
function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
/* 手繪貼紙感的方塊：黑框＋往右下的硬陰影 */
function sticker(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, shadow = 14) {
  rr(g, x + shadow * 0.4, y + shadow, w, h, r); g.fillStyle = INK; g.fill();
  rr(g, x, y, w, h, r); g.fillStyle = fill; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
}
function star(g: CanvasRenderingContext2D, cx: number, cy: number, R: number, on: boolean) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? R * 0.48 : R;
    g.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
  g.closePath(); g.lineJoin = "round";
  g.fillStyle = on ? GOLD : "#e4e8eb"; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
}
function loadImg(src: string) {
  return new Promise<HTMLImageElement | null>((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
}

export async function makeShareCard(c: Card): Promise<Blob | null> {
  const W = 1080, H = 1350;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d"); if (!g) return null;
  const head = cssFont("--font-goround", "sans-serif"), num = cssFont("--font-baloo", "sans-serif"), body = cssFont("--font-huninn", "sans-serif");
  const allText = `小小估價師今日委託${c.title}${c.client}贏過的小估價師找到個線索只差萬你估得比我準嗎估小泰認證估好了來挑戰明天還有新的委託`;
  try {
    await Promise.all([document.fonts.load(`900 60px ${head}`, allText), document.fonts.load(`800 60px ${num}`, "0123456789%./"), document.fonts.load(`400 40px ${body}`, allText)]);
  } catch {}
  const owl = await loadImg(c.owl);

  /* 背景：晴空＋草地＋幾朵雲 */
  g.fillStyle = SKY; g.fillRect(0, 0, W, H);
  g.fillStyle = "#9bd77f"; g.beginPath(); g.moveTo(0, H - 190); g.quadraticCurveTo(W / 2, H - 260, W, H - 190); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); g.moveTo(0, H - 190); g.quadraticCurveTo(W / 2, H - 260, W, H - 190); g.stroke();
  const cloud = (x: number, y: number, s: number) => {
    g.beginPath(); g.arc(x, y, 34 * s, Math.PI, 0); g.arc(x + 46 * s, y - 14 * s, 44 * s, Math.PI, 0); g.arc(x + 98 * s, y, 32 * s, Math.PI, 0); g.closePath();
    g.fillStyle = "#fff"; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  };
  cloud(70, 120, 1); cloud(860, 92, 0.8);

  /* 標頭 */
  g.textBaseline = "alphabetic"; g.fillStyle = INK; g.textAlign = "left";
  g.font = `900 58px ${head}`; g.fillText("小小估價師", 84, 210);
  const tw = g.measureText("小小估價師").width;
  g.font = `900 36px ${head}`;
  const chip = `今日委託 ${c.date}`, cwid = g.measureText(chip).width + 44;
  sticker(g, 84 + tw + 22, 160, cwid, 66, 18, INK, 0);
  g.fillStyle = GOLD; g.fillText(chip, 84 + tw + 44, 206);

  /* 估價單 */
  const cx = 70, cy = 270, cw = W - 140, ch = 760;
  sticker(g, cx, cy, cw, ch, 40, PAPER, 18);
  g.fillStyle = "#6b6f73"; g.font = `400 36px ${body}`; g.fillText(`委託人：${c.client}`, cx + 56, cy + 86);
  g.fillStyle = INK; g.font = `900 72px ${head}`;
  let title = c.title; while (g.measureText(title).width > cw - 300 && title.length > 2) title = title.slice(0, -1);
  g.fillText(title === c.title ? title : title + "…", cx + 56, cy + 176);
  g.setLineDash([22, 14]); g.lineWidth = 6; g.beginPath(); g.moveTo(cx + 56, cy + 222); g.lineTo(cx + cw - 56, cy + 222); g.stroke(); g.setLineDash([]);

  for (let i = 0; i < 3; i++) star(g, cx + 160 + i * 150, cy + 330, 62, i < c.stars);

  g.textAlign = "left"; g.fillStyle = INK;
  g.font = `400 46px ${body}`; g.fillText("贏過", cx + 56, cy + 520);
  g.font = `800 150px ${num}`; g.fillStyle = BLUE; g.fillText(`${c.beat}%`, cx + 170, cy + 540);
  g.fillStyle = INK; g.font = `400 46px ${body}`; g.fillText("的小估價師", cx + 56, cy + 610);
  g.fillStyle = "#6b6f73"; g.font = `400 38px ${body}`; g.fillText(c.found != null ? `找到 ${c.found} 個線索・只差 ${c.diff} 萬` : `只差 ${c.diff} 萬`, cx + 56, cy + 690);

  /* 紅色印章 */
  g.save(); g.translate(cx + cw - 170, cy + 150); g.rotate(-0.22);
  g.globalAlpha = 0.92; g.strokeStyle = RED; g.fillStyle = RED;
  g.lineWidth = 10; g.beginPath(); g.arc(0, 0, 116, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 96, 0, Math.PI * 2); g.stroke();
  g.textAlign = "center"; g.font = `900 28px ${head}`; g.fillText("估小泰認證", 0, -36);
  g.font = `900 56px ${head}`; g.fillText("估好了", 0, 26);
  g.font = `800 28px ${num}`; g.fillText(c.date, 0, 66);
  g.restore();

  /* 估小泰 */
  if (owl) { const s = 420 / owl.width; g.drawImage(owl, W - 430, H - 40 - owl.height * s, 420, owl.height * s); }

  /* 底部：邀請 */
  g.textAlign = "left"; g.fillStyle = INK; g.font = `900 60px ${head}`; g.fillText("你估得比我準嗎？", 84, H - 150);
  g.font = `800 34px ${num}`; g.fillStyle = INK; g.fillText("little-appraiser.zonetai.com", 84, H - 92);

  return new Promise((res) => cv.toBlob((b) => res(b), "image/png"));
}
