/* 幼兒園版的出題規則（照舊版 kids.js 的 qBig／qCount／qWho／qFix）：這裡只產生題目資料，畫面在 components/kids。
   lv 是難度（0、1、2，看玩過幾次），i 是第幾題，ctx 是同一輪共用的資料（例如工作的順序）。 */
import { CNT, JOBS, NICE, OWL_HOUSE, PROBS, ROOFS, SPOTS, T, TRYAGAIN, WALLS, tCountQ, tJobA, tJobQ, tNotBroken, tPlace, tTall, tWin, type Job, type WinStyle } from "./content";
import { ri, rnd, shuffle } from "./util";

export type HouseProps = {
  cols?: number; n?: number; floors?: number; w?: number | string;
  wall?: string; roof?: string; door?: string; ws?: WinStyle; face?: boolean; bush?: boolean; smoke?: boolean;
};
/* 選項：ok 是正確答案，label 給讀螢幕的人，no 是答錯時估小泰說的話（沒有就隨機「再試試看」） */
export type Opt = { ok: boolean; label: string; no?: string };
export type BigQ = { kind: "big"; sub: "big" | "small" | "tall" | "win"; say: string; after: string | string[]; opts: (Opt & { house: HouseProps })[] };
export type CountQ = { kind: "count"; say: string; N: number; scene: { type: "win"; house: HouseProps } | { type: "items"; pic: string }; opts: (Opt & { v: number })[] };
export type Bld = { sign: string; roof: string; wall: string };
export type WhoQ = { kind: "who"; say: string; person: string | null; after: string; opts: (Opt & Bld)[] };
export type FixQ = { kind: "fix"; say: string; found: string; house: HouseProps; opts: (Opt & { e: string; pos: readonly [number, number] })[] };
export type Q = BigQ | CountQ | WhoQ | FixQ;
export type QuizId = "big" | "count" | "who" | "fix";
export type Ctx = { order?: Job[]; owlAt?: number; probs?: (typeof PROBS)[number][] };

export { TRYAGAIN };

/* 比大小 */
export function qBig(lv: number): BigQ {
  const kinds = lv === 0 ? (["big", "small"] as const) : (["big", "small", "tall", "win"] as const);
  const k = rnd(kinds), m = lv === 0 ? 2 : lv === 1 ? rnd([2, 3]) : 3;
  const walls = shuffle(WALLS), roofs = shuffle(ROOFS);
  let vals: number[], mk: (v: number, j: number) => HouseProps, txt: string, right: number, after: string | string[];
  if (k === "big" || k === "small") {
    vals = shuffle(m === 2 ? [0.5, 1] : [0.45, 0.72, 1]);
    mk = (v, j) => ({ cols: 2, wall: walls[j][0], roof: roofs[j][0], face: true, w: Math.round(v * 74) + "%" });
    right = k === "big" ? Math.max(...vals) : Math.min(...vals);
    txt = k === "big" ? T.bigQ : T.smallQ;
    after = k === "big" ? [T.bigA, Math.random() < 0.5 ? T.bigA2 : ""] : T.smallA;
  } else if (k === "tall") {
    vals = shuffle(m === 2 ? rnd([[1, 3], [1, 2], [2, 4]]) : [1, 2, 4]);
    mk = (v, j) => ({ floors: v, cols: 2, wall: walls[j][0], roof: roofs[j][0], face: true, w: "50%" });
    right = Math.max(...vals); txt = T.tallQ; after = tTall(right);
  } else {
    vals = shuffle(m === 2 ? rnd([[1, 4], [2, 6], [1, 3]]) : [1, 3, 6]);
    mk = (v, j) => ({ n: v, floors: 2, cols: 3, wall: walls[j][0], roof: roofs[j][0], w: "76%" });
    right = Math.max(...vals); txt = T.winQ; after = tWin(right);
  }
  return { kind: "big", sub: k, say: txt, after, opts: vals.map((v, j) => ({ ok: v === right, house: mk(v, j), label: "房子" })) };
}

/* 數一數：數窗戶（四成）或數東西 */
export function qCount(lv: number): CountQ {
  const N = ri(lv === 2 ? 3 : 1, [5, 8, 10][lv]);
  let scene: CountQ["scene"], txt: string;
  if (Math.random() < 0.4) {
    txt = T.winCountQ;
    scene = { type: "win", house: { n: N, cols: N <= 4 ? 2 : 3, wall: rnd(WALLS)[0], roof: rnd(ROOFS)[0], w: "min(250px, 58vw)" } };
  } else {
    const t = rnd(CNT);
    txt = tCountQ(t[1], t[2]);
    scene = { type: "items", pic: t[0] };
  }
  const set = new Set([N]);
  while (set.size < 3) { const d = N + rnd([-2, -1, 1, 2]); if (d >= 1 && d <= 10) set.add(d); }
  return { kind: "count", say: txt, N, scene, opts: shuffle([...set]).map((v) => ({ ok: v === N, label: String(v), v, no: T.countNo })) };
}

/* 去哪裡上班：每棟建築都有用途；一輪裡有六成機會出「估小泰（估價師）去哪裡上班」 */
const bld = (sign: string): Bld => ({ sign, roof: rnd(ROOFS)[0], wall: rnd(WALLS)[0] });
export function qWho(lv: number, i: number, ctx: Ctx): WhoQ {
  const m = [2, 3, 4][lv];
  if (!ctx.order) { ctx.order = shuffle(JOBS); ctx.owlAt = Math.random() < 0.6 ? ri(1, 4) : -1; }
  if (i === ctx.owlAt) {
    const opts: WhoQ["opts"] = shuffle(JOBS).slice(0, m - 1).map((j) => ({ ok: false, ...bld(j.b), label: j.place, no: tPlace(j.place) }));
    opts.push({ ok: true, ...bld(OWL_HOUSE), label: "房子" });
    return { kind: "who", say: T.owlQ, person: null, after: T.owlA, opts: shuffle(opts) };
  }
  const j = ctx.order[i % ctx.order.length], others = shuffle(JOBS.filter((x) => x !== j)).slice(0, m - 1);
  return {
    kind: "who", say: tJobQ(j), person: j.p, after: tJobA(j),
    opts: shuffle([j, ...others]).map((x) => ({ ok: x === j, ...bld(x.b), label: x.place, no: tPlace(x.place) })),
  };
}

/* 找找哪裡壞掉：一個壞掉的地方＋幾個沒壞的東西，各自擺在屋頂、牆上或地上 */
export function qFix(lv: number, i: number, ctx: Ctx): FixQ {
  if (!ctx.probs) ctx.probs = shuffle(PROBS);
  const p = ctx.probs[i % ctx.probs.length], k = [2, 4, 6][lv];
  const free = { R: shuffle(SPOTS.R), W: shuffle(SPOTS.W), G: shuffle(SPOTS.G) };
  const take = (z: string) => { for (const c of shuffle(z.split("")) as ("R" | "W" | "G")[]) if (free[c].length) return free[c].pop()!; return null; };
  const items: { ok: boolean; e: string; n: string; pos: readonly [number, number] | null }[] = [{ ok: true, e: p.e, n: p.n, pos: take(p.z) }];
  for (const d of shuffle(NICE)) {
    if (items.length > k) break;
    const pos = take(d[2]);
    if (pos) items.push({ ok: false, e: d[0], n: d[1], pos });
  }
  return {
    kind: "fix", say: i === 0 ? T.fixQ0 : T.fixQ1, found: p.t,
    house: { floors: 1, cols: 3, wall: rnd(WALLS)[0], roof: rnd(ROOFS)[0], bush: false, w: "100%" },
    opts: items.map((it) => ({ ok: it.ok, e: it.e, label: it.n, pos: it.pos ?? [50, 50], no: tNotBroken(it.n) })),
  };
}

export function makeQ(id: QuizId, lv: number, i: number, ctx: Ctx): Q {
  if (id === "big") return qBig(lv);
  if (id === "count") return qCount(lv);
  if (id === "who") return qWho(lv, i, ctx);
  return qFix(lv, i, ctx);
}
