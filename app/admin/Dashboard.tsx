"use client";
/* 後台報表（中泰內部用）：克制的報表樣式。灰階為主，品牌藍只當重點色；綠／紅只用在漲跌和警示，而且一定搭配正負號和文字。
   數字都和「前一個同樣長度的期間」比較；每張圖都有「看表格」。資料來自 kid_admin_overview（lib/server/admin.mjs）。 */
import { useEffect, useMemo, useRef, useState } from "react";
import { DownloadSimple } from "@phosphor-icons/react";
import { CERTS, LEVELS, WORLDS, plain, type Cert } from "@/lib/content";
import { EASY } from "@/lib/content/easy";
import { EASY_TF } from "@/lib/content/easyTf";
import { gameName } from "@/lib/game/names";

export type Account = {
  id: string; nickname: string; guest: boolean; xp: number; tier: string; badges: string[]; cards: number; missions: number;
  ev: number; ok: number; ng: number; fast: number; ev_p: number; rounds: number; days: number; first_ev: string | null; created: string | null; last: string | null;
};
type Kpi = { players: number; new_players: number; answers: number; ok: number; ng: number; player_days: number; sessions: number; avg_secs: number };
type GameRow = { game: string; n: number; players: number; ok: number; ng: number; stars: number | null };
type ShareRow = { game: string; kind: string; n: number; players: number; fresh: number };
export type Overview = {
  now: string; days: number; from: string; prevFrom: string | null; accounts: Account[];
  cur: Kpi; prev: Kpi | null;
  daily: { day: string; players: number; ev: number; ok: number; ng: number; new_players: number }[];
  ret: { d1: number; d2: number; d4: number; d8: number; cohort: number; back7: number };
  games: GameRow[]; gamesPrev: GameRow[];
  learn: { grp: string; first: boolean; ok: number; ng: number; players: number }[];
  worlds: { world: string; ok: number; ng: number }[];
  wrong: { game: string; tier: string; question: string; correct: string | null; ng: number; n: number; players: number }[];
  picks: { game: string; question: string; chosen: string; n: number }[];
  share: ShareRow[]; sharePrev: ShareRow[];
};

export const TIER_NAMES: Record<string, string> = { basic: "初階", mid: "中階", adv: "進階" };
export const pct = (ok: number, ng: number) => (ok + ng ? Math.round((ok / (ok + ng)) * 100) : null);
export const levelIdx = (xp: number) => { let i = 0; LEVELS.forEach((l, k) => { if (xp >= l.xp) i = k; }); return i; };
export const certOf = (badges: string[] | undefined): Cert | null => [...CERTS].reverse().find((c) => (badges || []).includes(c.badge)) ?? null;
const n0 = (v: number) => v.toLocaleString("zh-TW");
const p2 = (n: number) => String(n).padStart(2, "0");
const md = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}`;

/* 報表色：品牌藍一個重點色，其餘灰階 */
export const C = { accent: "#1176ad", text: "#1f2328", text2: "#57606a", text3: "#6e7781", line: "#e1e4e8", line2: "#eef0f2", track: "#eef1f4", up: "#1a7f37", down: "#cf222e", gray: "#8c959f" };

export function csvDownload(name: string, rows: (string | number | null | undefined)[][]) {
  const csv = "\uFEFF" + rows.map((r) => r.map((v) => '"' + String(v ?? "").replace(/"/g, '""') + '"').join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* 和前期比：正負號加「比前 N 天」；顏色只當輔助 */
let CMP = "比前期";
type Delta = { text: string; tone: "up" | "down" | "flat" | "none" };
function deltaOf(cur: number, prev: number | null | undefined, kind: "count" | "pp" = "count"): Delta {
  if (prev == null) return { text: "", tone: "none" };
  if (kind === "pp") {
    const d = Math.round(cur - prev);
    return d ? { text: `${d > 0 ? "+" : "−"}${Math.abs(d)} 個百分點`, tone: d > 0 ? "up" : "down" } : { text: "持平", tone: "flat" };
  }
  if (!prev) return cur ? { text: "前期為 0", tone: "flat" } : { text: "持平", tone: "flat" };
  const d = Math.round(((cur - prev) / prev) * 100);
  return d ? { text: `${d > 0 ? "+" : "−"}${Math.abs(d)}%`, tone: d > 0 ? "up" : "down" } : { text: "持平", tone: "flat" };
}
const DeltaText = ({ d, prev, short }: { d: Delta; prev?: string; short?: boolean }) => d.tone === "none" ? null : (
  <span className="inline-flex flex-wrap gap-x-1 text-[12px]">
    <span className="num whitespace-nowrap tabular-nums" style={{ color: d.tone === "up" ? C.up : d.tone === "down" ? C.down : C.text3 }}>{d.text}</span>
    {!short && <span className="whitespace-nowrap text-[#6e7781]">{CMP}{prev ? `（${prev}）` : ""}</span>}
  </span>
);

/* ---------- 共用外框 ---------- */
export const Panel = ({ id, title, children, right, className = "" }: { id?: string; title: string; children: React.ReactNode; right?: React.ReactNode; className?: string }) => (
  <section id={id} className={`min-w-0 scroll-mt-28 rounded-lg lg:scroll-mt-20 border border-[#e1e4e8] bg-white ${className}`}>
    <header className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-[#eef0f2] px-4 py-2.5">
      <h2 className="text-[15px] font-semibold text-[#1f2328]">{title}</h2>
      {right}
    </header>
    <div className="p-4">{children}</div>
  </section>
);
const Label = ({ children }: { children: React.ReactNode }) => <h3 className="mb-2 text-[12px] font-medium tracking-wide text-[#6e7781]">{children}</h3>;
export const TH = "border-b border-[#e1e4e8] px-2 py-2 text-left text-[12px] font-medium text-[#6e7781] whitespace-nowrap";
export const TD = "border-b border-[#eef0f2] px-2 py-2 align-top";
const NUM = "num text-right tabular-nums";
export const btn = "inline-flex min-h-8 items-center gap-1 rounded-md border border-[#d0d7de] bg-white px-2.5 text-[13px] font-medium text-[#1f2328] hover:bg-[#f6f8fa]";

/* 每張圖都有「看表格」 */
function ChartOrTable({ chart, table, label, legend }: { chart: React.ReactNode; table: React.ReactNode; label: string; legend?: React.ReactNode }) {
  const [t, setT] = useState(false);
  return (
    <div>
      <div className="mb-2 flex min-h-8 items-start justify-between gap-2">
        <div className="min-w-0 flex-1 pt-1.5 text-[12px] text-[#57606a]">{legend}</div>
        <button onClick={() => setT(!t)} aria-pressed={t} className="min-h-8 shrink-0 rounded-md px-2 text-[12px] font-medium text-[#57606a] hover:bg-[#f6f8fa] hover:text-[#1f2328]">
          {t ? "看圖" : "看表格"}<span className="sr-only">：{label}</span>
        </button>
      </div>
      {t ? <div className="overflow-x-auto">{table}</div> : chart}
    </div>
  );
}

function Stat({ v, k, d, prev }: { v: string; k: string; d?: Delta; prev?: string }) {
  return (
    <div className="min-w-0 px-4 py-3">
      <p className="text-[12px] text-[#6e7781]">{k}</p>
      <p className="num mt-1 text-[24px] font-semibold leading-tight tabular-nums text-[#1f2328]">{v}</p>
      <p className="mt-0.5 min-h-[18px]">{d && <DeltaText d={d} prev={prev} />}</p>
    </div>
  );
}
const StatRow = ({ children, cols }: { children: React.ReactNode; cols: string }) => (
  <div className={`-m-4 mb-0 grid divide-x divide-y divide-[#eef0f2] border-b border-[#eef0f2] ${cols} [&>*:nth-child(-n+6)]:border-t-0`}>{children}</div>
);

/* 橫條 */
function Bars({ rows, max, fmt }: { rows: { k: string; v: number; note?: React.ReactNode; color?: string }[]; max?: number; fmt: (v: number) => string }) {
  const M = max ?? Math.max(1, ...rows.map((r) => r.v));
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.k} className="grid grid-cols-[minmax(4.5rem,36%)_minmax(0,1fr)_3.75rem] items-center gap-x-3 text-[13px]" title={`${r.k}：${fmt(r.v)}`}>
          <span className="min-w-0 truncate text-[#1f2328]">{r.k}</span>
          <span className="h-2 rounded-sm bg-[#eef1f4]"><span className="block h-full rounded-sm" style={{ width: `${Math.max(r.v ? 1.5 : 0, (r.v / M) * 100)}%`, background: r.color ?? C.accent }} /></span>
          <span className="num text-right tabular-nums text-[#1f2328]">{fmt(r.v)}</span>
          {r.note && <span className="col-start-2 col-end-4 -mt-1 text-[12px] text-[#6e7781]">{r.note}</span>}
        </li>
      ))}
    </ul>
  );
}

/* 每日玩家／新玩家：一個 y 軸、細線、淡格線；新玩家用灰色虛線（不只靠顏色區分） */
function TrendChart({ rows, from, to }: { rows: Overview["daily"]; from: Date; to: Date }) {
  const [hi, setHi] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [cw, setCw] = useState(720);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setCw(Math.round(el.clientWidth) || 720));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  const pts = useMemo(() => {
    const m = new Map(rows.map((r) => [r.day, r]));
    const out: { label: string; players: number; newp: number }[] = [];
    const week = (+to - +from) / 864e5 > 100;
    for (let t = +from; t <= +to; t += 864e5) {
      const d = new Date(t), key = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
      const r = m.get(key);
      if (week && out.length && d.getDay() !== 1) { const o = out[out.length - 1]; o.players += r?.players ?? 0; o.newp += r?.new_players ?? 0; continue; }
      out.push({ label: week ? `${md(d)} 當週` : md(d), players: r?.players ?? 0, newp: r?.new_players ?? 0 });
    }
    return { out, week };
  }, [rows, from, to]);
  const P = pts.out, W = Math.max(280, cw), H = W < 520 ? 180 : 220, L = 28, R = 8, T = 10, B = 24;
  const max = Math.max(4, ...P.map((p) => p.players));
  const step = Math.ceil(max / 4), top = step * 4;
  const x = (i: number) => L + (P.length < 2 ? (W - L - R) / 2 : (i / (P.length - 1)) * (W - L - R));
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  const path = (k: "players" | "newp") => P.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p[k]).toFixed(1)}`).join("");
  const every = Math.max(1, Math.ceil(P.length / (W < 520 ? 4 : 7)));
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((((e.clientX - r.left) / r.width) * W - L) / (W - L - R)) * (P.length - 1));
    setHi(Math.max(0, Math.min(P.length - 1, i)));
  };
  const h = hi != null ? P[hi] : null;
  const unit = pts.week ? "每週" : "每日";
  return (
    <ChartOrTable label={`${unit}玩家與新玩家`} legend={
      <span className="flex flex-wrap gap-x-4" aria-hidden>
        <span className="flex items-center gap-1.5"><svg width="18" height="6"><line x1="0" y1="3" x2="18" y2="3" stroke={C.accent} strokeWidth="2" /></svg>{unit}玩家</span>
        <span className="flex items-center gap-1.5"><svg width="18" height="6"><line x1="0" y1="3" x2="18" y2="3" stroke={C.gray} strokeWidth="2" strokeDasharray="4 3" /></svg>新玩家</span>
      </span>
    } chart={
      <div className="relative" ref={box}>
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full touch-pan-y" role="img" aria-label={`${unit}玩家與新玩家趨勢，共 ${P.length} 個點；可切換成表格`}
          onPointerMove={onMove} onPointerLeave={() => setHi(null)}>
          {[0, 1, 2, 3, 4].map((i) => i * step).map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={C.line2} /><text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill={C.text3}>{v}</text></g>)}
          {P.map((p, i) => (i % every === 0 || i === P.length - 1) && <text key={i} x={x(i)} y={H - 6} textAnchor={i === P.length - 1 ? "end" : i === 0 ? "start" : "middle"} fontSize="11" fill={C.text3}>{p.label.replace(" 當週", "")}</text>)}
          <path d={path("newp")} fill="none" stroke={C.gray} strokeWidth="1.75" strokeDasharray="4 3" strokeLinejoin="round" />
          <path d={path("players")} fill="none" stroke={C.accent} strokeWidth="2" strokeLinejoin="round" />
          {h && hi != null && <>
            <line x1={x(hi)} x2={x(hi)} y1={T} y2={H - B} stroke="#afb8c1" />
            <circle cx={x(hi)} cy={y(h.newp)} r="4" fill={C.gray} stroke="#fff" strokeWidth="2" />
            <circle cx={x(hi)} cy={y(h.players)} r="4" fill={C.accent} stroke="#fff" strokeWidth="2" />
          </>}
        </svg>
        {h && hi != null && (
          <div className="pointer-events-none absolute top-0 rounded-md border border-[#d0d7de] bg-white px-2.5 py-1.5 text-[12px] leading-relaxed text-[#1f2328] shadow-sm"
            style={{ left: `${(x(hi) / W) * 100}%`, transform: `translateX(${hi > P.length / 2 ? "calc(-100% - 8px)" : "8px"})` }}>
            <span className="text-[#6e7781]">{h.label}</span><br />玩家 <b className="num tabular-nums">{h.players}</b>　新玩家 <b className="num tabular-nums">{h.newp}</b>
          </div>
        )}
      </div>
    } table={
      <table className="w-full text-[13px]"><thead><tr><th className={TH}>{pts.week ? "週" : "日期"}</th><th className={`${TH} text-right`}>玩家</th><th className={`${TH} text-right`}>新玩家</th></tr></thead>
        <tbody>{[...P].reverse().map((p) => <tr key={p.label}><td className={`${TD} num`}>{p.label}</td><td className={`${TD} ${NUM}`}>{p.players}</td><td className={`${TD} ${NUM}`}>{p.newp}</td></tr>)}</tbody></table>
    } />
  );
}

/* ---------- 遊戲：哪些紀錄算「一局」 ---------- */
const GAMES: { id: string; round: string; per?: number }[] = [
  { id: "quiz", round: "quiz_done" }, { id: "tf", round: "tf_done" }, { id: "mission", round: "mission_done" }, { id: "calc", round: "calc_done" },
  { id: "price", round: "price", per: 10 }, { id: "comp", round: "comp", per: 10 }, { id: "estimate", round: "estimate" },
  { id: "city", round: "city" }, { id: "match", round: "match" }, { id: "survey", round: "survey" },
];
const GAME_LABEL: Record<string, string> = { quiz: "快問快答", tf: "真假快答", mission: "估價師出任務", calc: "估價計算所", price: "猜猜哪間比較貴", comp: "找鄰居（比較法）", estimate: "價格猜猜樂", city: "城市規劃師", match: "名詞連連看", survey: "今日委託" };
function gameStats(rows: GameRow[]) {
  const m = new Map(rows.map((r) => [r.game, r]));
  return GAMES.map((g) => {
    const base = m.get(g.id), rd = m.get(g.round);
    return {
      id: g.id, name: GAME_LABEL[g.id], players: Math.max(base?.players ?? 0, rd?.players ?? 0),
      rounds: g.per ? Math.round((rd?.n ?? 0) / g.per) : rd?.n ?? 0, ok: base?.ok ?? 0, ng: base?.ng ?? 0, stars: base?.stars ?? rd?.stars ?? null, approx: !!g.per,
    };
  });
}

const grpName = (g: string) => { const w = WORLDS.find((x) => x.id === g); return w ? plain(w.name) : g === "tf" ? "真假快答（綜合）" : g === "mission" ? "估價師出任務" : gameName(g); };
const DRAFT_Q = new Set(EASY.filter((q) => q.draft).map((q) => q.q));
const DRAFT_TF = new Set(EASY_TF.filter((q) => q.draft).map((q) => q.s));

export const SECTIONS: [string, string][] = [["overview", "總覽"], ["back", "回訪"], ["funnel", "進度流失"], ["games", "遊戲"], ["learn", "學習成效"], ["fix", "題目檢查"], ["share", "分享"], ["levels", "程度分布"], ["list", "玩家名單"]];

export function Dashboard({ D, days, accountsSlot }: { D: Overview; days: number; accountsSlot: React.ReactNode }) {
  const to = new Date(D.now), from = new Date(D.from);
  const K = D.cur, Pv = D.prev;
  const periodName = days ? `近 ${days} 天` : "全部期間";
  CMP = days ? `比前 ${days} 天` : "比前期";
  const range = `${md(from)}–${md(to)}`;
  const acc = pct(K.ok, K.ng), accPrev = Pv ? pct(Pv.ok, Pv.ng) : null;
  const perDays = K.players ? K.player_days / K.players : 0, perDaysPrev = Pv?.players ? Pv.player_days / Pv.players : null;
  const mins = K.avg_secs / 60;

  /* 回訪 */
  const R = D.ret, totalP = R.d1 + R.d2 + R.d4 + R.d8, back = totalP ? Math.round(((totalP - R.d1) / totalP) * 100) : 0;
  const back7 = R.cohort ? Math.round((R.back7 / R.cohort) * 100) : null;

  /* 進度流失：期間內有玩的孩子，各自累積到哪一步 */
  const active = D.accounts.filter((a) => a.ev_p > 0);
  const steps = [
    { k: "開始玩", n: active.length },
    { k: "玩完第一輪", n: active.filter((a) => a.rounds > 0).length },
    { k: "取得第一個徽章", n: active.filter((a) => (a.badges || []).length > 0).length },
    { k: `升到 Lv.2`, n: active.filter((a) => a.xp >= LEVELS[1].xp).length },
    { k: "完成一個任務", n: active.filter((a) => a.missions > 0).length },
    { k: "取得證書", n: active.filter((a) => certOf(a.badges)).length },
  ];
  const drops = steps.map((s, i) => (i && steps[i - 1].n ? 1 - s.n / steps[i - 1].n : 0));
  const worst = drops.indexOf(Math.max(...drops));

  /* 遊戲 */
  const G = gameStats(D.games).filter((g) => g.players > 0).sort((a, b) => b.players - a.players || b.rounds - a.rounds);
  const Gp = new Map(gameStats(D.gamesPrev).map((g) => [g.id, g]));
  const cardReads = D.games.find((g) => g.game === "card")?.n ?? 0;

  /* 學習成效 */
  const L = useMemo(() => {
    const m = new Map<string, { grp: string; f: [number, number]; r: [number, number] }>();
    D.learn.forEach((x) => { const o = m.get(x.grp) ?? { grp: x.grp, f: [0, 0], r: [0, 0] }; (x.first ? o.f : o.r)[0] += x.ok; (x.first ? o.f : o.r)[1] += x.ng; m.set(x.grp, o); });
    const order = (g: string) => { const i = WORLDS.findIndex((w) => w.id === g); return i < 0 ? 99 : i; };
    const rows = [...m.values()].filter((o) => o.r[0] + o.r[1] >= 5).map((o) => ({ ...o, fa: pct(o.f[0], o.f[1]) ?? 0, ra: pct(o.r[0], o.r[1]) ?? 0, rn: o.r[0] + o.r[1] })).sort((a, b) => order(a.grp) - order(b.grp));
    const all = [...m.values()].reduce((s, o) => ({ f: [s.f[0] + o.f[0], s.f[1] + o.f[1]], r: [s.r[0] + o.r[0], s.r[1] + o.r[1]] }), { f: [0, 0], r: [0, 0] });
    return { rows, fa: pct(all.f[0], all.f[1]), ra: pct(all.r[0], all.r[1]), rn: all.r[0] + all.r[1] };
  }, [D.learn]);
  const W = WORLDS.map((w) => { const d = D.worlds.find((x) => x.world === w.id) ?? { ok: 0, ng: 0 }; return { w, ...d, p: pct(d.ok, d.ng) }; }).filter((r) => r.ok + r.ng >= 5);

  /* 題目檢查 */
  const Q = useMemo(() => {
    const m = new Map<string, { game: string; question: string; correct: string | null; n: number; ng: number; players: number }>();
    D.wrong.forEach((w) => { const k = w.game + "|" + w.question; const o = m.get(k) ?? { game: w.game, question: w.question, correct: w.correct, n: 0, ng: 0, players: 0 }; o.n += w.n; o.ng += w.ng; o.players = Math.max(o.players, w.players); m.set(k, o); });
    const top = new Map<string, { chosen: string; n: number }>();
    D.picks.forEach((p) => { const k = p.game + "|" + p.question; const t = top.get(k); if (!t || p.n > t.n) top.set(k, { chosen: p.chosen, n: p.n }); });
    const all = [...m.values()].map((o) => {
      const t = top.get(o.game + "|" + o.question);
      const draft = (o.game === "quiz" && DRAFT_Q.has(o.question)) || (o.game === "tf" && DRAFT_TF.has(o.question));
      return { ...o, acc: Math.round(((o.n - o.ng) / o.n) * 100), lure: t && o.ng ? { ...t, share: Math.round((t.n / o.ng) * 100) } : null, draft };
    });
    const hard = all.filter((q) => q.n >= 10 && q.acc < 40).sort((a, b) => a.acc - b.acc);
    const easy = all.filter((q) => q.n >= 10 && q.acc > 95).sort((a, b) => b.n - a.n);
    const lures = all.filter((q) => q.lure && q.ng >= 5 && q.lure.share >= 60 && q.game !== "tf").sort((a, b) => b.ng - a.ng);
    const seen = new Map(all.filter((q) => q.draft).map((q) => [q.question, q]));
    const drafts = [...EASY.filter((q) => q.draft).map((q) => ({ game: "quiz", question: q.q })), ...EASY_TF.filter((q) => q.draft).map((q) => ({ game: "tf", question: q.s }))]
      .map((d) => seen.get(d.question) ?? { ...d, n: 0, acc: null as number | null, ng: 0, players: 0 })
      .sort((a, b) => (a.acc ?? 101) - (b.acc ?? 101));
    return { all, hard, easy, lures, drafts };
  }, [D.wrong, D.picks]);
  const exportQ = () => {
    const rows: (string | number)[][] = [["遊戲", "題目", "正解", "作答人次", "答錯", "答對率%", "人數", "最常選的錯答", "這個錯答佔答錯的%", "草稿"]];
    Q.all.forEach((q) => rows.push([gameName(q.game), q.question, q.correct ?? "", q.n, q.ng, q.acc, q.players, q.lure?.chosen ?? "", q.lure?.share ?? "", q.draft ? "草稿，待估價師審核" : ""]));
    csvDownload(`題目作答統計_${periodName}_${new Date().toISOString().slice(0, 10)}.csv`, rows);
  };
  const [allDrafts, setAllDrafts] = useState(false);

  /* 分享 */
  const sum = (rows: ShareRow[], game: string, f: (r: ShareRow) => number = (r) => r.n) => rows.filter((r) => r.game === game).reduce((s, r) => s + f(r), 0);
  const SH = [["分享", "share"], ["建立對戰", "duel_create"], ["對戰連結開啟", "duel_open"], ["列印證書", "cert_download"]]
    .map(([k, g]) => ({ k, g, v: sum(D.share, g), pv: Pv ? sum(D.sharePrev, g) : null }));
  const fresh = sum(D.share, "duel_open", (r) => r.fresh), freshPrev = Pv ? sum(D.sharePrev, "duel_open", (r) => r.fresh) : null;

  /* 程度分布 */
  const lvRows = [...LEVELS.slice(0, 5).map((l, i) => ({ k: `Lv.${i + 1} ${l.name}`, v: active.filter((a) => levelIdx(a.xp) === i).length })), { k: "Lv.6 以上", v: active.filter((a) => levelIdx(a.xp) >= 5).length }];
  const tierRows = ["basic", "mid", "adv"].map((t) => ({ k: TIER_NAMES[t], v: active.filter((a) => a.tier === t).length }));
  const guests = active.filter((a) => a.guest).length;

  /* 本期摘要：數字開頭，一句一個事實 */
  const dP = deltaOf(K.players, Pv?.players);
  const summary = [
    `${periodName}（${range}）玩家 ${n0(K.players)} 位${Pv ? (Pv.players ? `，前期 ${n0(Pv.players)} 位（${dP.text}）` : "，前期無資料") : ""}；新玩家 ${n0(K.new_players)} 位。`,
    `作答 ${n0(K.answers)} 題，答對率 ${acc ?? "—"}%。`,
    `平均每人 ${perDays.toFixed(1)} 天，每次約 ${Math.max(1, Math.round(mins))} 分鐘（估計）。`,
    L.fa != null && L.ra != null && L.rn >= 10 ? `同一題再答，答對率 ${L.fa}% → ${L.ra}%。` : "",
  ].filter(Boolean);
  const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(summary.join("\n")); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch {} };

  const pdays = (v: number) => `${v} 人`;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 className="text-[20px] font-semibold text-[#1f2328]">使用報表</h1>
        <p className="num text-[13px] tabular-nums text-[#6e7781]">{periodName} {range}{Pv && D.prevFrom ? `　比較 ${md(new Date(D.prevFrom))}–${md(new Date(+from - 864e5))}` : ""}</p>
      </div>

      <section aria-label="本期摘要" className="rounded-lg border border-[#e1e4e8] bg-white px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0"><h2 className="mb-1 text-[12px] font-medium text-[#6e7781]">本期摘要</h2>
          <ul className="min-w-0 space-y-0.5 text-[14px] leading-relaxed text-[#1f2328]">{summary.map((s) => <li key={s}>{s}</li>)}</ul></div>
          <button onClick={copy} className={`${btn} shrink-0`}>{copied ? "已複製" : "複製"}</button>
        </div>
      </section>

      <Panel id="overview" title="總覽">
        <StatRow cols="grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
          <Stat k="玩家" v={n0(K.players)} d={deltaOf(K.players, Pv?.players)} prev={Pv ? n0(Pv.players) : undefined} />
          <Stat k="新玩家" v={n0(K.new_players)} d={deltaOf(K.new_players, Pv?.new_players)} prev={Pv ? n0(Pv.new_players) : undefined} />
          <Stat k="作答題數" v={n0(K.answers)} d={deltaOf(K.answers, Pv?.answers)} prev={Pv ? n0(Pv.answers) : undefined} />
          <Stat k="答對率" v={acc == null ? "—" : `${acc}%`} d={acc != null && accPrev != null ? deltaOf(acc, accPrev, "pp") : undefined} prev={accPrev != null ? `${accPrev}%` : undefined} />
          <Stat k="平均每人天數" v={perDays.toFixed(1)} d={perDaysPrev != null ? deltaOf(perDays, perDaysPrev) : undefined} prev={perDaysPrev != null ? perDaysPrev.toFixed(1) : undefined} />
          <Stat k="每次遊玩（估計）" v={`${mins < 1 ? "<1" : Math.round(mins)} 分`} />
        </StatRow>
        <div className="mt-4"><TrendChart rows={D.daily} from={from} to={to} /></div>
        <p className="mt-2 text-[12px] text-[#6e7781]">每次遊玩：同一帳號前後紀錄間隔 30 分鐘內算同一次。</p>
      </Panel>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel id="back" title="回訪">
          <StatRow cols="grid-cols-2">
            <Stat k="玩 2 天以上" v={`${back}%`} />
            <Stat k="新玩家 7 天內回訪" v={back7 == null ? "—" : `${back7}%`} />
          </StatRow>
          <div className="mt-4">
            <ChartOrTable label="玩的天數分布" legend={<span className="font-medium text-[#6e7781]">玩的天數</span>} chart={
              <Bars rows={[{ k: "1 天", v: R.d1 }, { k: "2–3 天", v: R.d2 }, { k: "4–7 天", v: R.d4 }, { k: "8 天以上", v: R.d8 }]} fmt={pdays} />
            } table={
              <table className="w-full text-[13px]"><thead><tr><th className={TH}>天數</th><th className={`${TH} text-right`}>人數</th><th className={`${TH} text-right`}>比例</th></tr></thead>
                <tbody>{([["1 天", R.d1], ["2–3 天", R.d2], ["4–7 天", R.d4], ["8 天以上", R.d8]] as const).map(([k, v]) => <tr key={k}><td className={TD}>{k}</td><td className={`${TD} ${NUM}`}>{v}</td><td className={`${TD} ${NUM}`}>{totalP ? Math.round((v / totalP) * 100) : 0}%</td></tr>)}</tbody></table>
            } />
          </div>
          <p className="mt-3 text-[12px] text-[#6e7781]">7 天內回訪：第一次玩已滿 7 天的新玩家 {R.cohort} 位中，{R.back7} 位在 7 天內再來。</p>
        </Panel>

        <Panel id="funnel" title="進度流失">
          {/* 表格本身就是替代檢視：長條只是輔助 */}
          <div className="-mx-4 -mt-4 overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead><tr>
                <th className={`${TH} pl-4`}>步驟</th><th className={`${TH} hidden w-[34%] sm:table-cell`}><span className="sr-only">長條</span></th>
                <th className={`${TH} text-right`}>人數</th><th className={`${TH} text-right`}>佔開始</th><th className={`${TH} pr-4 text-right`}>比上一步</th>
              </tr></thead>
              <tbody>{steps.map((s, i) => {
                const w = steps[0].n ? (s.n / steps[0].n) * 100 : 0;
                const isWorst = i > 0 && i === worst && drops[i] > 0;
                return (
                  <tr key={s.k}>
                    <td className={`${TD} whitespace-nowrap pl-4`}>{s.k}</td>
                    <td className={`${TD} hidden sm:table-cell`}><span className="mt-1 block h-2.5 rounded-sm bg-[#eef1f4]"><span className="block h-full rounded-sm" style={{ width: `${Math.max(s.n ? 1 : 0, w)}%`, background: C.accent }} /></span></td>
                    <td className={`${TD} ${NUM}`}>{s.n}</td>
                    <td className={`${TD} ${NUM} text-[#57606a]`}>{Math.round(w)}%</td>
                    <td className={`${TD} ${NUM} whitespace-nowrap pr-4 ${isWorst ? "font-semibold text-[#1f2328]" : "text-[#6e7781]"}`}>
                      {i ? (drops[i] > 0 ? `−${Math.round(drops[i] * 100)}%` : "0%") : "—"}
                      {isWorst && <span className="block text-[11px] font-normal text-[#57606a]">流失最多</span>}
                    </td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
          <p className="mt-3 text-[12px] text-[#6e7781]">對象：本期有玩的玩家，看累積到目前的進度。</p>
        </Panel>
      </div>

      <Panel id="games" title="遊戲" right={<span className="text-[12px] text-[#6e7781]">另有知識卡閱讀 {n0(cardReads)} 次</span>}>
        <div className="-mx-4 -my-4 overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead><tr>
              <th className={`${TH} pl-4`}>遊戲</th><th className={`${TH} text-right`}>玩家</th><th className={`${TH} text-right`}>{days ? `比前 ${days} 天` : "比前期"}</th>
              <th className={`${TH} text-right`}>局數</th><th className={`${TH} hidden text-right sm:table-cell`}>每人局數</th><th className={`${TH} pr-4 text-right sm:pr-2`}>答對率</th><th className={`${TH} hidden pr-4 text-right sm:table-cell`}>平均星數</th>
            </tr></thead>
            <tbody>{G.map((g, i) => {
              const p = Gp.get(g.id), d = Pv ? deltaOf(g.players, p?.players ?? 0) : null, a = pct(g.ok, g.ng);
              return (
                <tr key={g.id} className="hover:bg-[#f6f8fa]">
                  <td className={`${TD} pl-4`}>
                    <span className="flex items-center gap-2">
                      <span>{g.name}</span>
                      {i === 0 && <span className="text-[12px] text-[#6e7781]">最多</span>}
                      {i === G.length - 1 && G.length > 2 && <span className="text-[12px] text-[#6e7781]">最少</span>}
                    </span>
                  </td>
                  <td className={`${TD} ${NUM}`}>
                    <span className="inline-flex items-center gap-2"><span className="hidden h-1.5 rounded-sm sm:block" style={{ width: `${Math.max(4, (g.players / G[0].players) * 64)}px`, background: C.accent }} />{g.players}</span>
                  </td>
                  <td className={`${TD} text-right`}>{d ? <DeltaText d={d} short /> : "—"}</td>
                  <td className={`${TD} ${NUM}`}>{g.approx ? "約 " : ""}{n0(g.rounds)}</td>
                  <td className={`${TD} ${NUM} hidden sm:table-cell`}>{g.players ? (g.rounds / g.players).toFixed(1) : "—"}</td>
                  <td className={`${TD} ${NUM} pr-4 sm:pr-2`}>{a != null ? `${a}%` : "—"}</td>
                  <td className={`${TD} ${NUM} hidden pr-4 sm:table-cell`}>{g.stars != null ? g.stars.toFixed(1) : "—"}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
        <p className="mt-6 text-[12px] text-[#6e7781]">「猜猜哪間比較貴」「找鄰居」一局 10 題，局數由題數換算。星數滿分 3。</p>
      </Panel>

      <Panel id="learn" title="學習成效" right={L.fa != null && L.ra != null && L.rn >= 10
        ? <span className="num text-[13px] tabular-nums text-[#57606a]">同一題再答　<b className="text-[#1f2328]">{L.fa}% → {L.ra}%</b></span> : undefined}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div>
            <ChartOrTable label="第一次與再答的答對率" legend={
              <span className="flex flex-wrap gap-x-4">
                <span className="font-medium text-[#6e7781]">依主題：第一次 vs 再答</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-4 rounded-sm bg-[#c4ccd3]" />第一次</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-4 rounded-sm" style={{ background: C.accent }} />再答</span>
              </span>
            } chart={
              <ul className="space-y-2">
                {L.rows.map((r) => (
                  <li key={r.grp} className="grid grid-cols-[minmax(4.5rem,36%)_minmax(0,1fr)_6.5rem] items-center gap-x-3 text-[13px]" title={`${grpName(r.grp)}：第一次 ${r.fa}%、再答 ${r.ra}%（再答 ${r.rn} 次）`}>
                    <span className="min-w-0 truncate">{grpName(r.grp)}</span>
                    <span className="min-w-0">
                      <span className="block h-1.5 rounded-sm bg-[#eef1f4]"><span className="block h-full rounded-sm bg-[#c4ccd3]" style={{ width: `${r.fa}%` }} /></span>
                      <span className="mt-0.5 block h-1.5 rounded-sm bg-[#eef1f4]"><span className="block h-full rounded-sm" style={{ width: `${r.ra}%`, background: C.accent }} /></span>
                    </span>
                    <span className="num text-right tabular-nums">{r.fa}% → <b className="font-semibold">{r.ra}%</b></span>
                  </li>
                ))}
                {!L.rows.length && <li className="text-[13px] text-[#6e7781]">再答紀錄不足。</li>}
              </ul>
            } table={
              <table className="w-full text-[13px]"><thead><tr><th className={TH}>主題</th><th className={`${TH} text-right`}>第一次</th><th className={`${TH} text-right`}>再答</th><th className={`${TH} text-right`}>再答次數</th></tr></thead>
                <tbody>{L.rows.map((r) => <tr key={r.grp}><td className={TD}>{grpName(r.grp)}</td><td className={`${TD} ${NUM}`}>{r.fa}%</td><td className={`${TD} ${NUM}`}>{r.ra}%</td><td className={`${TD} ${NUM}`}>{r.rn}</td></tr>)}</tbody></table>
            } />
          </div>
          <div>
            <ChartOrTable label="各主題答對率" legend={<span className="font-medium text-[#6e7781]">各主題答對率（快問快答）</span>} chart={
              <Bars rows={W.map((r) => ({ k: plain(r.w.name), v: r.p ?? 0 }))} max={100} fmt={(v) => `${v}%`} />
            } table={
              <table className="w-full text-[13px]"><thead><tr><th className={TH}>主題</th><th className={`${TH} text-right`}>作答</th><th className={`${TH} text-right`}>答對率</th></tr></thead>
                <tbody>{W.map((r) => <tr key={r.w.id}><td className={TD}>{plain(r.w.name)}</td><td className={`${TD} ${NUM}`}>{r.ok + r.ng}</td><td className={`${TD} ${NUM}`}>{r.p}%</td></tr>)}</tbody></table>
            } />
          </div>
        </div>
      </Panel>

      <Panel id="fix" title="題目檢查" right={<button onClick={exportQ} className={btn}><DownloadSimple size={14} />匯出 CSV</button>}>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <div className="space-y-6">
            <QList title="答對率低於 40%（10 人次以上）" rows={Q.hard} show={(q) => <><span style={{ color: C.down }}>{q.acc}%</span>　{q.n} 人次{q.lure && q.lure.share >= 40 ? `　錯答多選「${q.lure.chosen}」（${q.lure.share}%）` : ""}</>} />
            <QList title="答對率高於 95%（10 人次以上）" rows={Q.easy.slice(0, 10)} show={(q) => <>{q.acc}%　{q.n} 人次</>} />
          </div>
          <QList title="錯答集中在同一個選項（60% 以上）" rows={Q.lures.slice(0, 8)} total={Q.lures.length} show={(q) => <>錯 {q.ng} 次，{q.lure!.share}% 選「{q.lure!.chosen}」　正解「{q.correct}」</>} />
          <div className="xl:col-span-2">
            <Label>初階生活題草稿（待估價師審核，答對率低的在前）</Label>
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead><tr><th className={TH}>遊戲</th><th className={TH}>題目</th><th className={`${TH} text-right`}>作答</th><th className={`${TH} text-right`}>答對率</th></tr></thead>
                <tbody>{(allDrafts ? Q.drafts : Q.drafts.slice(0, 8)).map((d) => (
                  <tr key={d.game + d.question}><td className={`${TD} whitespace-nowrap text-[#57606a]`}>{gameName(d.game)}</td><td className={TD}>{d.question}</td><td className={`${TD} ${NUM}`}>{d.n}</td>
                    <td className={`${TD} ${NUM}`}>{d.acc == null ? <span className="text-[#6e7781]">—</span> : <span style={d.n >= 10 && d.acc < 40 ? { color: C.down } : undefined}>{d.acc}%</span>}</td></tr>
                ))}</tbody>
              </table>
            </div>
            {Q.drafts.length > 8 && <button onClick={() => setAllDrafts(!allDrafts)} aria-expanded={allDrafts} className="mt-2 min-h-8 rounded-md px-2 text-[13px] font-medium text-[#1176ad] hover:bg-[#f6f8fa]">{allDrafts ? "收合" : `顯示全部 ${Q.drafts.length} 題`}</button>}
          </div>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel id="share" title="分享">
          <table className="w-full text-[13px]">
            <thead><tr><th className={TH}>項目</th><th className={`${TH} text-right`}>本期</th>{Pv && <><th className={`${TH} text-right`}>前期</th><th className={`${TH} text-right`}>變化</th></>}</tr></thead>
            <tbody>{[...SH, { k: "經對戰連結加入的新玩家", g: "fresh", v: fresh, pv: freshPrev }].map((r) => (
              <tr key={r.g}>
                <td className={TD}>{r.k}</td>
                <td className={`${TD} ${NUM} text-[15px] font-semibold`}>{n0(r.v)}</td>
                {Pv && <><td className={`${TD} ${NUM} text-[#57606a]`}>{r.pv != null ? n0(r.pv) : "—"}</td><td className={`${TD} text-right`}><DeltaText d={deltaOf(r.v, r.pv)} short /></td></>}
              </tr>
            ))}</tbody>
          </table>
          <p className="mt-3 text-[12px] text-[#6e7781]">分享、對戰、證書列印從這一版開始記錄，正式站上線後才有數字。經對戰連結加入：開啟連結前沒有遊玩紀錄的玩家。</p>
        </Panel>

        <Panel id="levels" title="程度分布" right={<span className="text-[12px] text-[#6e7781]">本期玩家 {active.length} 位</span>}>
          <div className="grid gap-5 sm:grid-cols-2">
            <div><Label>等級</Label><Bars rows={lvRows} fmt={pdays} /></div>
            <div className="space-y-5">
              <div><Label>難度</Label><Bars rows={tierRows} fmt={pdays} /></div>
              <div><Label>帳號</Label><Bars rows={[{ k: "正式", v: active.length - guests }, { k: "訪客", v: guests }]} fmt={pdays} /></div>
            </div>
          </div>
        </Panel>
      </div>

      <div id="list" className="scroll-mt-28 lg:scroll-mt-20">{accountsSlot}</div>

      <p className="pb-2 text-[12px] leading-relaxed text-[#6e7781]">
        資料時間 {md(to)} {p2(to.getHours())}:{p2(to.getMinutes())}。只顯示玩家自訂的暱稱；網站不收集真實姓名、學校、位置、email 或其他聯絡方式。
      </p>
    </div>
  );
}

type QRow = { game: string; question: string; correct: string | null; n: number; ng: number; acc: number; draft: boolean; lure: { chosen: string; n: number; share: number } | null };
function QList({ title, rows, show, total }: { title: string; rows: QRow[]; show: (q: QRow) => React.ReactNode; total?: number }) {
  return (
    <div>
      <Label>{title}　<span className="num tabular-nums">{total ?? rows.length}</span>{total != null && total > rows.length ? `（列出前 ${rows.length} 題，完整見 CSV）` : ""}</Label>
      {rows.length ? (
        <ul className="divide-y divide-[#eef0f2] border-y border-[#eef0f2]">
          {rows.map((q) => (
            <li key={q.game + q.question} className="py-2 text-[13px]">
              <p className="leading-relaxed"><span className="text-[#6e7781]">{gameName(q.game)}・</span>{q.question}{q.draft && <span className="ml-1.5 text-[12px] text-[#6e7781]">（草稿）</span>}</p>
              <p className="num mt-0.5 text-[12px] tabular-nums text-[#57606a]">{show(q)}</p>
            </li>
          ))}
        </ul>
      ) : <p className="text-[13px] text-[#6e7781]">無。</p>}
    </div>
  );
}
