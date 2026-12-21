/* 城市規劃師的計分（照舊版 app.js＋tiers.js 的 cityValues／cityBest／cityRemaining）。
   每格住宅從 100 起算，周圍設施依距離（切比雪夫距離：上下左右斜角都算一格）加減；
   有高速公路時全城住宅再加 3；最低 10。 */
import { CITY_ITEMS, CITY_LEVELS, type TierId } from "@/lib/content";
import { shuffle } from "@/lib/game/util";

export type CityItem = { ico: string; name: string; desc: string; eff?: number[]; fixed?: boolean; city?: number };
export type CityLevel = { name: string; size: number; req: Record<string, number>; hint: string; tier?: TierId; blocked?: Record<string, number[]> };
export const ITEMS = CITY_ITEMS as Record<string, CityItem>;
export const LEVELS = CITY_LEVELS as CityLevel[];

const rnd = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

/* 這個難度可以玩的關卡（初階：沒標 tier 的；中階、進階：只有自己那一層） */
export const levelsFor = (t: TierId) => LEVELS.map((L, i) => ({ L, i })).filter((x) => (t === "basic" ? !x.L.tier : x.L.tier === t));
/* 選單上的設施說明：初階不顯示中階以後才有的設施 */
export const legendFor = (t: TierId) => Object.entries(ITEMS).filter(([k]) => t !== "basic" || !["hospital", "highway", "water", "mountain"].includes(k));

export function cityValues(grid: string[], n: number) {
  const vals: (number | null)[] = new Array(n * n).fill(null);
  let total = 0;
  const hasHighway = grid.includes("highway");
  for (let i = 0; i < n * n; i++) {
    if (grid[i] !== "home") continue;
    const r = Math.floor(i / n), c = i % n;
    let v = 100;
    for (let j = 0; j < n * n; j++) {
      const t = grid[j];
      if (!t || t === "home" || j === i) continue;
      const eff = ITEMS[t]?.eff || [];
      if (!eff.length) continue;
      const d = Math.max(Math.abs(Math.floor(j / n) - r), Math.abs((j % n) - c));
      if (d >= 1 && d <= eff.length) v += eff[d - 1];
    }
    if (hasHighway) v += ITEMS.highway?.city || 0;
    v = Math.max(10, v);
    vals[i] = v;
    total += v;
  }
  return { vals, total };
}

/* 一開始的地圖：全部住宅，河流、山地先放好 */
export function cityBaseGrid(L: CityLevel) {
  const g: string[] = new Array(L.size * L.size).fill("home");
  Object.entries(L.blocked || {}).forEach(([k, idx]) => idx.forEach((i) => { if (i < g.length) g[i] = k; }));
  return g;
}

/* 電腦找的最佳解：隨機擺 350 次取最好，再兩兩交換爬山 700 次 */
export function cityBest(L: CityLevel) {
  const n = L.size;
  const items: string[] = [];
  Object.entries(L.req).forEach(([k, c]) => { for (let i = 0; i < c; i++) items.push(k); });
  const base = cityBaseGrid(L);
  const free = [...Array(n * n).keys()].filter((i) => base[i] === "home");
  let best = 0;
  let bestGrid = base.slice();
  for (let t = 0; t < 350; t++) {
    const grid = base.slice();
    const cells = shuffle(free).slice(0, items.length);
    items.forEach((it, i) => { grid[cells[i]] = it; });
    const tot = cityValues(grid, n).total;
    if (tot > best) { best = tot; bestGrid = grid; }
  }
  let cur = bestGrid.slice(), curV = best;
  for (let t = 0; t < 700; t++) {
    const g = cur.slice();
    const a = rnd(free), b = rnd(free);
    if (g[a] === g[b]) continue;
    [g[a], g[b]] = [g[b], g[a]];
    const v = cityValues(g, n).total;
    if (v >= curV) { cur = g; curV = v; }
  }
  return Math.max(best, curV);
}

/* 每種設施還剩幾個沒放 */
export function cityRemaining(grid: string[], L: CityLevel) {
  const rem: Record<string, number> = {};
  Object.entries(L.req).forEach(([k, c]) => { rem[k] = c - grid.filter((x) => x === k).length; });
  return rem;
}

/* 星等門檻：最佳解的 80%／90%／97% */
export const cityTargets = (best: number) => [Math.round(best * 0.8), Math.round(best * 0.9), Math.round(best * 0.97)];
export const cityStars = (total: number, best: number) => { const r = total / best; return r >= 0.97 ? 3 : r >= 0.9 ? 2 : r >= 0.8 ? 1 : 0; };
