/* 價格猜猜樂的出題與計分（照舊版 app.js estNew／estSubmit＋tiers.js 的中階、進階版本）。
   初階：三個案例、每個 1–2 項差異，差異用「每坪 ± 幾萬元」的整數（國小中年級會算的加減），3 星誤差 5% 內；
   中階：三個案例、每個 2 項差異，3 星誤差 3% 內；
   進階：四個案例、其中一個是不正常交易要剔除，其餘 2 項差異，3 星誤差 3% 內。 */
import { EST_FEATS, type TierId } from "@/lib/content";

const rnd = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const rint = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));

/* 同一組的特徵不能同時出現（例如「離捷運近」和「離捷運遠」） */
const EST_GROUPS = [[0, 1], [4, 5], [6, 7, 8]];

export type EstSubject = { zone: string; type: string; area: number; age: number };
/* adj：差異的百分比（中階以上用）；wan：初階用，差異換成每坪幾萬元的整數 */
export type EstComp = { name: string; feats: number[]; adj: number; price: number; outlier?: boolean; note?: string; wan?: number };
export type EstQ = { P: number; subj: EstSubject; comps: EstComp[]; outlier: number; tier: TierId };

function pickFeats(n: number, guardMax: number) {
  const picked: number[] = [];
  const used = new Set<number>();
  let guard = 0;
  while (picked.length < n && guard++ < guardMax) {
    const i = rint(0, EST_FEATS.length - 1);
    if (picked.includes(i)) continue;
    const g = EST_GROUPS.findIndex((gr) => gr.includes(i));
    if (g >= 0) { if (used.has(g)) continue; used.add(g); }
    picked.push(i);
  }
  return picked;
}

export function estNew(tier: TierId): EstQ {
  const P = rint(25, 80);
  const subj: EstSubject = { zone: rnd(["快樂區", "陽光區", "幸福區"]), type: rnd(["電梯大樓", "無電梯公寓"]), area: rnd([20, 25, 30, 35]), age: rnd([8, 12, 15, 20]) };
  const names = tier === "adv" ? ["A", "B", "C", "D"] : ["A", "B", "C"];
  const outlier = tier === "adv" ? rint(0, 3) : -1;
  const comps = names.map((name, idx): EstComp => {
    if (idx === outlier) {
      const price = Math.round(P * rnd([0.7, 0.74, 1.3]) * 10) / 10;
      return { name, feats: [], adj: 0, price, outlier: true, note: price < P ? "備註：賣方與買方為親屬關係" : "備註：買方急需取得，含高額搬遷補償" };
    }
    const feats = tier === "basic" ? pickFeats(rnd([1, 1, 2]), 50) : pickFeats(2, 60);
    const adj = feats.reduce((s, i) => s + EST_FEATS[i].adj, 0);
    if (tier === "basic") {
      const wan = feats.reduce((s, i) => s + featWan(i), 0);
      return { name, feats, adj, wan, price: P + wan };
    }
    return { name, feats, adj, price: Math.round(P * (1 + adj) * 10) / 10 };
  });
  return { P, subj, comps, outlier, tier };
}

/* 幾顆星：誤差在門檻內 */
export const estTh = (tier: TierId) => (tier === "basic" ? [0.05, 0.1, 0.2] : [0.03, 0.06, 0.12]);
export function estScore(v: number, q: EstQ) {
  const err = Math.abs(v - q.P) / q.P;
  const th = estTh(q.tier);
  const stars = err <= th[0] ? 3 : err <= th[1] ? 2 : err <= th[2] ? 1 : 0;
  return { err, stars };
}

/* 初階：每一項差異換成每坪幾萬元（整數）。10% 約 5 萬，所以是百分比的一半、四捨五入，至少 1 萬 */
export function featWan(i: number) {
  const a = EST_FEATS[i].adj;
  return Math.sign(a) * Math.max(1, Math.round(Math.abs(a) * 50));
}
/* 差異標籤：中階以上「離捷運站比標的近很多 +10%」，初階「+5 萬」 */
export const featPct = (adj: number) => `${adj > 0 ? "+" : "−"}${Math.round(Math.abs(adj) * 100)}%`;
export const featTag = (i: number, tier: TierId) => {
  if (tier !== "basic") return featPct(EST_FEATS[i].adj);
  const w = featWan(i);
  return `${w > 0 ? "+" : "−"}${Math.abs(w)} 萬`;
};
/* 反推：初階「案例價格 − 差異」（整數加減）；中階以上「案例價格 ÷ (1 ± 差異)」 */
export const adjusted = (c: EstComp) => (c.wan != null ? c.price - c.wan : c.price / (1 + c.adj));
export const adjText = (c: EstComp) => c.wan != null
  ? `${c.price} ${c.wan >= 0 ? "−" : "+"} ${Math.abs(c.wan)}`
  : `${c.price} ÷ (1 ${c.adj >= 0 ? "+" : "−"} ${Math.abs(Math.round(c.adj * 100))}%)`;
/* 反推結果的寫法：初階是整數「= 40」，其他「≈ 40.9」 */
export const adjShow = (c: EstComp) => (c.wan != null ? `= ${adjusted(c)}` : `≈ ${adjusted(c).toFixed(1)}`);
export const validComps = (q: EstQ) => q.comps.filter((c) => !c.outlier);
export const avgAdjusted = (q: EstQ) => { const v = validComps(q); return v.reduce((s, c) => s + adjusted(c), 0) / v.length; };

/* 滑桿範圍（同舊版） */
export const EST_MIN = 10, EST_MAX = 120, EST_STEP = 0.5, EST_START = 50;
