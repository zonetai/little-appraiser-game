/* 估價計算所的出題（照舊版 tiers.js calcGen，題目文字與算法一字不改）。
   中階：一步計算；進階：兩步計算。每題四個選項，錯的選項由正解乘上固定倍數產生。 */
import type { TierId } from "@/lib/content";
import { shuffle } from "@/lib/game/util";

const rnd = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const rint = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));

export function fmtN(v: number) {
  if (Math.abs(v) >= 1000) return Math.round(v).toLocaleString("zh-TW");
  if (Math.abs(v) >= 100) return String(Math.round(v));
  return String(Math.round(v * 10) / 10);
}

export type CalcQ = { q: string; opts: string[]; ans: string; unit: string; e: string };
type Gen = () => { q: string; a: number; u: string; e: string };

const MID: Gen[] = [
  () => { const L = rint(5, 30) * 10, r = rnd([150, 200, 225, 300, 400]); return { q: `一塊 ${L} 坪土地，容積率 ${r}%，最多可蓋多少坪樓地板面積？`, a: L * r / 100, u: "坪", e: `${L} × ${r}% ＝ ${fmtN(L * r / 100)} 坪` }; },
  () => { const L = rint(5, 30) * 10, c = rnd([40, 50, 60]); return { q: `土地 ${L} 坪、建蔽率 ${c}%，一樓最多可以蓋幾坪？`, a: L * c / 100, u: "坪", e: `${L} × ${c}% ＝ ${fmtN(L * c / 100)} 坪` }; },
  () => { const C = rint(6, 20) * 100, g = rint(1, 9) * 5; return { q: `重建成本 ${C} 萬、耐用年數 50 年、屋齡 ${g} 年（直線折舊、不計殘值），建物現值多少萬？`, a: C * (1 - g / 50), u: "萬", e: `每年折舊 ${fmtN(C / 50)} 萬，${g} 年折 ${fmtN(C * g / 50)} 萬，剩 ${fmtN(C * (1 - g / 50))} 萬` }; },
  () => { const m = rint(3, 20), r = rnd([3, 4, 5, 6]); return { q: `店面每月租金 ${m} 萬，收益資本化率 ${r}%，收益法價格約多少萬？`, a: m * 12 / (r / 100), u: "萬", e: `年租 ${m * 12} 萬 ÷ ${r}% ＝ ${fmtN(m * 12 / (r / 100))} 萬` }; },
  () => { const E = rint(8, 30) * 100, r = rnd([60, 70, 80]); return { q: `估價金額 ${E} 萬，貸款成數 ${r / 10} 成，最多可以借多少萬？`, a: E * r / 100, u: "萬", e: `${E} × ${r}% ＝ ${fmtN(E * r / 100)} 萬` }; },
  () => { const D = rint(20, 60), r = rnd([25, 30, 33, 35]); return { q: `權狀 ${D} 坪、公設比 ${r}%，室內（主建物＋附屬建物）約幾坪？`, a: D * (1 - r / 100), u: "坪", e: `${D} × (1 − ${r}%) ＝ ${fmtN(D * (1 - r / 100))} 坪` }; },
  () => { const k = rint(3, 30); return { q: `${k * 33} 平方公尺大約是幾坪？（1 坪 ≈ 3.3 平方公尺）`, a: k * 10, u: "坪", e: `${k * 33} ÷ 3.3 ＝ ${k * 10} 坪` }; },
  () => { const p = rint(30, 90), s = rnd([-1, 1]), d = rint(3, 15); return { q: `比較案例每坪 ${p} 萬，案例比標的${s > 0 ? "好" : "差"}，應調整 ${s > 0 ? "−" : "+"}${d}%。推算標的每坪多少萬？`, a: p * (1 - s * d / 100), u: "萬", e: `${p} × (1 ${s > 0 ? "−" : "+"} ${d}%) ＝ ${fmtN(p * (1 - s * d / 100))} 萬` }; },
  () => { const p = rint(30, 90), g = rnd([-8, -5, -3, 3, 5, 8, 10]); return { q: `案例一年前成交每坪 ${p} 萬，這一年行情${g > 0 ? "漲" : "跌"}了 ${Math.abs(g)}%，期日修正後每坪多少萬？`, a: p * (1 + g / 100), u: "萬", e: `${p} × (1 ${g > 0 ? "+" : "−"} ${Math.abs(g)}%) ＝ ${fmtN(p * (1 + g / 100))} 萬` }; },
  () => { const n = rnd([2, 4, 5, 8]), A = rint(3, 20) * n * 2; return { q: `一筆 ${A} 坪土地，你的持分是 1/${n}，相當於幾坪？`, a: A / n, u: "坪", e: `${A} ÷ ${n} ＝ ${A / n} 坪` }; },
  () => { const u = rint(20, 90), ar = rint(15, 60); return { q: `每坪 ${u} 萬、權狀 ${ar} 坪，總價多少萬？`, a: u * ar, u: "萬", e: `${u} × ${ar} ＝ ${fmtN(u * ar)} 萬` }; },
  () => { const I = rint(6, 15) * 10, k = rint(8, 20); return { q: `房價 ${I * k} 萬、家庭年收入 ${I} 萬，房價所得比是多少？`, a: k, u: "", e: `${I * k} ÷ ${I} ＝ ${k}` }; },
];

const ADV: Gen[] = [
  () => { const L = rint(5, 30) * 10, r = rnd([200, 225, 300]), ps = rnd([25, 30, 33]); const a = L * r / 100 * (1 - ps / 100); return { q: `土地 ${L} 坪、容積率 ${r}%、公設比 ${ps}%，可賣的室內面積約幾坪？`, a, u: "坪", e: `樓地板 ${fmtN(L * r / 100)} 坪 × (1 − ${ps}%) ≈ ${fmtN(a)} 坪` }; },
  () => { const C = rint(6, 20) * 100, g = rint(1, 9) * 5; const a = C * (1 - 0.9 * g / 50); return { q: `重建成本 ${C} 萬、耐用 50 年、屋齡 ${g} 年、殘值率 10%，建物現值多少萬？`, a, u: "萬", e: `可折舊 ${fmtN(C * 0.9)} 萬 × ${g}/50 ＝ ${fmtN(C * 0.9 * g / 50)} 萬；${C} − ${fmtN(C * 0.9 * g / 50)} ＝ ${fmtN(a)} 萬` }; },
  () => { const m = rint(3, 20), e = rnd([15, 20, 25]), r = rnd([3, 4, 5]); const a = m * 12 * (1 - e / 100) / (r / 100); return { q: `店面月租 ${m} 萬，每年支出占租金 ${e}%，資本化率 ${r}%，收益法價格約多少萬？`, a, u: "萬", e: `淨收益 ${m}×12×(1−${e}%) ＝ ${fmtN(m * 12 * (1 - e / 100))} 萬 ÷ ${r}% ＝ ${fmtN(a)} 萬` }; },
  () => { const p = rint(30, 90), g = rnd([3, 4, 5, 6]), s = rnd([-1, 1]), d = rint(1, 5); const a = p * (1 + g / 100) * (1 - s * d / 100); return { q: `案例每坪 ${p} 萬，一年前成交（行情漲 ${g}%），且案例比標的${s > 0 ? "好" : "差"} ${d}%，調整後每坪多少萬？`, a, u: "萬", e: `${p} × 1.0${g} × (1 ${s > 0 ? "−" : "+"} ${d}%) ≈ ${fmtN(a)} 萬（兩個調整要相乘）` }; },
  () => { const TB = rint(3, 8), sh = rnd([5, 8, 10, 12, 20]), TA = TB * rint(2, 3), CC = Math.round(TA * rnd([0.3, 0.4, 0.45]) * 10) / 10; const mine = TB * sh / 100; const a = (TA - CC) * sh / 100 * 10000; return { q: `更新前總價值 ${TB} 億、你的價值 ${fmtN(mine * 10000)} 萬；更新後總價值 ${TA} 億、共同負擔 ${CC} 億。你可分配的價值約多少萬？`, a, u: "萬", e: `比例 ${sh}%；可分配 ${TA} − ${CC} ＝ ${fmtN(TA - CC)} 億 × ${sh}% ＝ ${fmtN(a)} 萬` }; },
  () => { const B = rint(8, 30) * 100, k = rnd([2, 3]); const a = B * Math.pow(0.8, k - 1); return { q: `法拍底價 ${B} 萬，每次流標降 20%。第 ${k} 拍的底價是多少萬？`, a, u: "萬", e: `${B}${" × 0.8".repeat(k - 1)} ＝ ${fmtN(a)} 萬` }; },
  () => { const p = [rint(40, 60), rint(40, 60), rint(40, 60)]; const a = p[0] * 0.5 + p[1] * 0.3 + p[2] * 0.2; return { q: `三案例調整後價格 ${p.join("、")} 萬，權重 50%、30%、20%，加權平均每坪多少萬？`, a, u: "萬", e: `${p[0]}×0.5 + ${p[1]}×0.3 + ${p[2]}×0.2 ＝ ${fmtN(a)} 萬` }; },
  () => { const E = rint(8, 25) * 100, r = rnd([70, 80]), Pr = E + rint(1, 4) * 50; const a = Pr - E * r / 100; return { q: `估價 ${E} 萬、貸款 ${r / 10} 成，買價 ${Pr} 萬。買方要準備多少自備款？`, a, u: "萬", e: `可貸 ${fmtN(E * r / 100)} 萬；${Pr} − ${fmtN(E * r / 100)} ＝ ${fmtN(a)} 萬` }; },
  () => { const T = rint(4, 20), c = Math.round(T * rnd([0.6, 0.65, 0.7]) * 10) / 10; const a = (T - c) * 10000; return { q: `土地開發分析：開發後總銷 ${T} 億，開發成本、利潤與稅費共 ${c} 億，土地價值約多少萬？`, a, u: "萬", e: `${T} − ${c} ＝ ${fmtN(T - c)} 億 ＝ ${fmtN(a)} 萬` }; },
  () => { const V = rint(5, 20) * 100, b = rnd([20, 30, 40]), ps = rnd([30, 33]); const a = V * (1 + b / 100) * (1 - ps / 100); return { q: `基準容積 ${V} 坪，容積獎勵 ${b}%，公設比 ${ps}%，可賣的室內面積約幾坪？`, a, u: "坪", e: `${V} × ${1 + b / 100} ＝ ${fmtN(V * (1 + b / 100))} 坪 × (1 − ${ps}%) ≈ ${fmtN(a)} 坪` }; },
  () => { const c = rnd([50, 60, 75]), k = rint(3, 8); return { q: `建蔽率 ${c}%、容積率 ${c * k}%，每層都蓋滿建蔽率時最多可蓋幾層？`, a: k, u: "層", e: `${c * k}% ÷ ${c}% ＝ ${k} 層` }; },
  () => { const I = rint(8, 20) * 10, Y = Math.round(I * rnd([0.3, 0.35, 0.4, 0.45, 0.5])); const a = Y / I * 100; return { q: `年收入 ${I} 萬、每年房貸還款 ${Y} 萬，貸款負擔率是多少%？`, a, u: "%", e: `${Y} ÷ ${I} ＝ ${fmtN(a)}%` }; },
];

export function calcGen(tier: TierId): CalcQ {
  const g = rnd(tier === "mid" ? MID : ADV)();
  const a = g.a;
  const cands = new Set([fmtN(a)]);
  const wrongs = [a * 0.8, a * 1.25, a * 0.5, a * 2, a * 0.9, a * 1.1, a + Math.max(1, Math.round(a * 0.15))];
  const opts = [fmtN(a)];
  for (const w of shuffle(wrongs)) {
    const f = fmtN(w);
    if (!cands.has(f) && Number(f.replace(/,/g, "")) > 0) { cands.add(f); opts.push(f); }
    if (opts.length === 4) break;
  }
  return { q: g.q, opts: shuffle(opts), ans: fmtN(a), unit: g.u, e: g.e };
}

export const CALC_N = 10;
/* 看題時間（舊版防連點）：中階 3 秒、進階 4 秒 */
export const calcLockMs = (tier: TierId) => (tier === "adv" ? 4000 : 3000);
