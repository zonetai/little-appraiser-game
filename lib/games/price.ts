/* 哪間比較貴？的出題與計價：照舊版 app.js（genHouse／calcPrice／reasons）＋tiers.js（中階以上多臨路、公設比；進階三間排序）。
   數字是教學用的簡化模型，改了會讓舊紀錄的難度對不上，請不要動。 */
import type { TierId } from "@/lib/content";

const rnd = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];

export type Zone = { n: string; base: number; ico: string };
export const ZONES: Zone[] = [
  { n: "市中心", base: 60, ico: "🏙️" },
  { n: "近郊住宅區", base: 40, ico: "🏘️" },
  { n: "偏遠郊區", base: 25, ico: "🌄" },
];
export type HouseType = "電梯大樓" | "無電梯公寓" | "透天";
export type House = {
  type: HouseType; zone: Zone; age: number; floor: number | null; mrt: boolean; park: boolean; school: boolean; bad: string | null;
  price: number; road?: number; ps?: number;
};

export function calcPrice(h: House) {
  let p = h.zone.base;
  p *= 1 - Math.min(h.age, 40) * 0.009;
  if (h.mrt) p *= 1.12;
  if (h.park) p *= 1.05;
  if (h.school) p *= 1.04;
  if (h.bad) p *= 0.85;
  if (h.type === "電梯大樓") p *= 1 + ((h.floor ?? 1) - 1) * 0.01;
  if (h.type === "無電梯公寓") p *= (h.floor ?? 0) >= 4 ? 0.9 : 1;
  if (h.type === "透天") p *= 1.08;
  /* tiers.js：中階以上 */
  if (h.road) { if (h.road >= 12) p *= 1.04; else if (h.road <= 4) p *= 0.93; }
  if (h.ps) p *= h.ps >= 33 ? 0.96 : h.ps <= 15 ? 1.03 : 1;
  return p;
}

export function genHouse(tier: TierId): House {
  const type = rnd<HouseType>(["電梯大樓", "電梯大樓", "無電梯公寓", "透天"]);
  const zone = rnd(ZONES);
  const age = rnd([2, 5, 10, 15, 20, 30, 40]);
  const floor = type === "透天" ? null : type === "無電梯公寓" ? rnd([1, 2, 3, 4, 5]) : rnd([2, 5, 8, 12, 18]);
  const mrt = rnd([true, false, false]);
  const park = rnd([true, false]);
  const school = rnd([true, false, false]);
  const bad = rnd([null, null, null, "垃圾焚化廠", "高壓電塔", "墳墓", "加油站"]);
  const h: House = { type, zone, age, floor, mrt, park, school, bad, price: 0 };
  if (tier !== "basic") { h.road = rnd([4, 6, 8, 12, 20]); h.ps = type === "透天" ? 0 : rnd([15, 25, 33]); }
  h.price = calcPrice(h);
  return h;
}

export type PriceQ = { hs: House[]; hard: boolean };
/* 出一題：初階兩間差 10%（連勝 5 題以上差 6%）、中階兩間差 5%、進階三間兩兩差 5% */
export function makeQ(tier: TierId, streak: number): PriceQ {
  if (tier === "adv") {
    let hs: House[], tries = 0, okd = false;
    do {
      hs = [genHouse(tier), genHouse(tier), genHouse(tier)]; tries++;
      const ps = hs.map((h) => h.price).sort((x, y) => y - x);
      okd = (ps[0] - ps[1]) / ps[0] >= 0.05 && (ps[1] - ps[2]) / ps[1] >= 0.05;
    } while (!okd && tries < 500);
    return { hs, hard: false };
  }
  const minDiff = tier === "mid" ? 0.05 : streak >= 5 ? 0.06 : 0.1;
  const max = tier === "mid" ? 400 : 300;
  let a: House, b: House, tries = 0;
  do { a = genHouse(tier); b = genHouse(tier); tries++; }
  while ((Math.abs(a.price - b.price) / Math.max(a.price, b.price) < minDiff || JSON.stringify(a) === JSON.stringify(b)) && tries < max);
  return { hs: [a, b], hard: tier === "basic" && streak >= 5 };
}

/* 逐題紀錄的題目文字（老師報表看得到），格式照舊版 */
export function logQuestion(tier: TierId, hs: House[]) {
  if (tier === "adv") return "三間排序：" + hs.map((h, i) => `${"ABC"[i]}=${h.zone.n}/${h.type}/${h.age}年`).join("｜");
  const [a, b] = hs;
  if (tier === "mid") return `A：${a.zone.n}/${a.type}/${a.age}年/臨路${a.road}m｜B：${b.zone.n}/${b.type}/${b.age}年/臨路${b.road}m`;
  const hd = (h: House) => `${h.zone.n}/${h.type}/${h.age}年${h.floor ? "/" + h.floor + "樓" : ""}${h.mrt ? "/近捷運" : ""}${h.park ? "/公園" : ""}${h.school ? "/學校" : ""}${h.bad ? "/" + h.bad : ""}`;
  return `A：${hd(a)}｜B：${hd(b)}`;
}

/* 為什麼 x 比 y 貴（舊版 reasons；開頭的 emoji 拆出來當圖示） */
export type Reason = { ico: string; text: string };
export function reasons(x: House, y: House): Reason[] {
  const r: Reason[] = [];
  const add = (ico: string, text: string) => r.push({ ico, text });
  if (x.zone.base > y.zone.base) add("📍", `地點：${x.zone.n} 比 ${y.zone.n} 搶手（地點、地點、地點！）`);
  if (x.age < y.age) add("👟", `屋齡：${x.age} 年比 ${y.age} 年新，折舊比較少`);
  if (x.mrt && !y.mrt) add("🚇", "交通：走路 3 分鐘到捷運站加分");
  if (x.park && !y.park) add("🌳", "環境：旁邊有公園加分");
  if (x.school && !y.school) add("🏫", "學區：走路 5 分鐘到學校加分");
  if (!x.bad && y.bad) add("⚠️", `嫌惡設施：另一間旁邊有${y.bad}，會扣分`);
  if (x.type === "電梯大樓" && y.type === "電梯大樓" && (x.floor ?? 0) > (y.floor ?? 0)) add("🌇", "樓層：有電梯的大樓，高樓層視野好、較貴");
  if (x.type === "無電梯公寓" && y.type === "無電梯公寓" && (x.floor ?? 0) < (y.floor ?? 0) && (y.floor ?? 0) >= 4) add("🪜", "樓層：沒電梯的公寓，4、5 樓要爬很累，反而便宜");
  if (x.type === "透天" && y.type !== "透天") add("🏠", "類型：透天連土地都是自己的，每坪通常較高");
  if (x.type !== "透天" && y.type === "透天") add("🏠", "類型：雖然另一間是透天，但其他條件差太多");
  /* tiers.js：臨路、公設比 */
  if (x.road && y.road) {
    if (x.road >= 12 && y.road < 12) add("🛣️", `臨路：${x.road} 公尺大路比 ${y.road} 公尺好利用`);
    if (y.road <= 4 && x.road > 4) add("🛣️", `臨路：另一間只有 ${y.road} 公尺巷道，消防車難進、重建困難`);
  }
  if (x.ps != null && y.ps != null && x.ps < y.ps && y.ps >= 33) add("🛗", `公設比：另一間公設 ${y.ps}%，室內實坪較少`);
  return r;
}

export const perPing = (h: House) => h.price.toFixed(1);
