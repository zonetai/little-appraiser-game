/* 幼兒園版的小工具（照舊版 kids.js） */
export const rnd = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
export const ri = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
export function shuffle<T>(a: readonly T[]): T[] {
  const r = a.slice();
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/* 顏色變亮（amt > 0）或變暗（amt < 0） */
export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  return "#" + [n >> 16, (n >> 8) & 255, n & 255].map((v) => ("0" + f(v).toString(16)).slice(-2)).join("");
}

export const reducedMotion = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
