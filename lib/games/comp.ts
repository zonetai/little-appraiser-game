/* 找鄰居（比較法）的出題：照舊版 app.js compNew（初階三選一）＋tiers.js（中階五選一、差異更細；進階六選三）。 */
import type { TierId } from "@/lib/content";
import { shuffle } from "@/lib/game/util";

const rnd = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];

export const DISTRICTS = ["快樂區", "陽光區", "幸福區"];
const TYPES = ["電梯大樓", "無電梯公寓", "透天"];
type Feat = "d" | "type" | "age" | "area" | "when";
const FEATS: Feat[] = ["d", "type", "age", "area", "when"];

export type Subj = { d: string; type: string; age: number; area: number };
export type Cand = Subj & { when: string; score: number };
export type CompQ = { subj: Subj; cands: Cand[]; correct: number[] };

export function makeComp(tier: TierId): CompQ {
  const subj: Subj = { d: rnd(DISTRICTS), type: rnd(TYPES), age: rnd([5, 10, 20, 30]), area: rnd([20, 30, 45]) };
  const base = (): Cand => ({ ...subj, when: "上個月", score: 0 });
  const tweak = (c: Cand) => { c.age = Math.max(1, subj.age + rnd([-2, -1, 1, 2])); c.area = subj.area + rnd([-2, -1, 1, 2]); return c; };

  if (tier === "basic") {
    const cand = (matchN: number) => {
      const c = base();
      shuffle(FEATS).slice(0, FEATS.length - matchN).forEach((f) => {
        if (f === "d") c.d = rnd(DISTRICTS.filter((x) => x !== subj.d).concat(["隔壁縣市"]));
        if (f === "type") c.type = rnd(TYPES.filter((x) => x !== subj.type));
        if (f === "age") c.age = rnd([5, 10, 20, 30, 45].filter((x) => Math.abs(x - subj.age) >= 15));
        if (f === "area") c.area = rnd([12, 20, 30, 45, 80].filter((x) => Math.abs(x - subj.area) >= 20));
        if (f === "when") c.when = rnd(["12 年前", "8 年前"]);
      });
      c.score = FEATS.filter((f) => (f === "when" ? c.when === "上個月" : c[f] === subj[f])).length;
      return c;
    };
    const best = tweak(cand(5)); best.score = 5;
    const cands = shuffle([best, cand(rnd([2, 3])), cand(rnd([1, 2]))]);
    return { subj, cands, correct: [cands.indexOf(best)] };
  }

  const cand = (matchN: number, subtle = false) => {
    const c = base();
    shuffle(FEATS).slice(0, FEATS.length - matchN).forEach((f) => {
      if (f === "d") c.d = rnd(DISTRICTS.filter((x) => x !== subj.d).concat(["隔壁縣市"]));
      if (f === "type") c.type = rnd(TYPES.filter((x) => x !== subj.type));
      if (f === "age") c.age = subtle ? subj.age + rnd([8, 9, 10, -8]) : rnd([5, 10, 20, 30, 45].filter((x) => Math.abs(x - subj.age) >= 15));
      if (f === "area") c.area = subtle ? subj.area + rnd([12, 14, -12]) : rnd([12, 20, 30, 45, 80].filter((x) => Math.abs(x - subj.area) >= 20));
      if (f === "when") c.when = subtle ? rnd(["2 年前", "3 年前"]) : rnd(["12 年前", "8 年前"]);
    });
    if (c.age < 1) c.age = 1;
    if (c.area < 8) c.area = 8;
    c.score = matchN;
    return c;
  };
  if (tier === "mid") {
    const best = tweak(cand(5));
    const cands = shuffle([best, cand(4, true), cand(4, true), cand(3, true), cand(2)]);
    return { subj, cands, correct: [cands.indexOf(best)] };
  }
  const b1 = tweak(cand(5)), b2 = cand(4, true), b3 = cand(4, true);
  const cands = shuffle([b1, b2, b3, cand(3, true), cand(2, true), cand(2)]);
  return { subj, cands, correct: [b1, b2, b3].map((x) => cands.indexOf(x)) };
}

/* 哪裡不像：初階用舊版 compAnswer 的門檻與說法，中階以上用 tiers.js 的 compWhy */
export type Why = { key: Feat; text: string };
export function whyNot(tier: TierId, c: Cand, s: Subj): Why[] {
  const w: Why[] = [];
  const da = Math.abs(c.age - s.age), dr = Math.abs(c.area - s.area);
  if (c.d !== s.d) w.push({ key: "d", text: "地區不同" });
  if (c.type !== s.type) w.push({ key: "type", text: "類型不同" });
  if (tier === "basic") {
    if (da >= 15) w.push({ key: "age", text: "屋齡差太多" });
    if (dr >= 20) w.push({ key: "area", text: "面積差太多" });
    if (c.when !== "上個月") w.push({ key: "when", text: `成交是 ${c.when}，太久了` });
  } else {
    if (da >= 8) w.push({ key: "age", text: `屋齡差 ${da} 年` });
    if (dr >= 10) w.push({ key: "area", text: `面積差 ${dr} 坪` });
    if (c.when !== "上個月") w.push({ key: "when", text: `成交是 ${c.when}` });
  }
  return w;
}

export const logQuestion = (tier: TierId, s: Subj) =>
  `${s.d} ${s.type} ${s.age}年 ${s.area}坪${tier === "mid" ? "（中階五選一）" : tier === "adv" ? "（進階六選三）" : ""}`;
