export function shuffle<T>(a: readonly T[], rand: () => number = Math.random): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

/* 同一個數字 → 同一串亂數（mulberry32）。朋友對戰用：兩個人拿同一個 seed，看到一樣的題目和選項順序 */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* 把一題的選項打亂，正確答案 a 跟著換到新位置。
   題庫裡正確答案大多寫在第二個（B），不打亂的話一直選 B 就會贏。 */
export function shuffleOpts<Q extends { o: string[]; a: number }>(q: Q, rand: () => number = Math.random): Q {
  const order = shuffle(q.o.map((_, i) => i), rand);
  return { ...q, o: order.map((i) => q.o[i]), a: order.indexOf(q.a) };
}

/* 每天固定一個數字（同一天打開都一樣），用來挑「今天的知識卡」 */
export function daySeed(d = new Date()) {
  const s = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/* 舊版網址的 #page → 新版路徑（舊連結、書籤、QR code 都還能用） */
export const LEGACY_HASH: Record<string, string> = {
  home: "/", learn: "/learn", games: "/play", quiz: "/play/quiz", tf: "/play/tf", price: "/play/price",
  estimate: "/play/estimate", comp: "/play/comp", match: "/play/match", city: "/play/city", mission: "/play/mission",
  calc: "/play/calc", badges: "/badges", cert: "/me/cert", records: "/me/records", teacher: "/teacher", about: "/about",
};
