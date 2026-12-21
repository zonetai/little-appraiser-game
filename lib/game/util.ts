export function shuffle<T>(a: readonly T[]): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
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
