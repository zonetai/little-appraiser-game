"use client";
/* 後台儀表板（給中泰的老闆和推廣同事看，不是給工程師）：
   每一區的標題是他們會問的問題，下面一句自動產生的重點，再來才是圖表或表格。
   數字都和「前一個同樣長度的期間」比較；每張圖都有「看表格」。資料來自 kid_admin_overview（lib/server/admin.mjs）。 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, DownloadSimple, Table, ChartBar, WarningCircle } from "@phosphor-icons/react";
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

export function csvDownload(name: string, rows: (string | number | null | undefined)[][]) {
  const csv = "\uFEFF" + rows.map((r) => r.map((v) => '"' + String(v ?? "").replace(/"/g, '""') + '"').join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* 和前期比：▲▼ 加文字，不只靠顏色 */
type Delta = { arrow: "▲" | "▼" | "＝" | ""; text: string; tone: "up" | "down" | "flat" | "none" };
function deltaOf(cur: number, prev: number | null | undefined, kind: "count" | "pp" = "count"): Delta {
  if (prev == null) return { arrow: "", text: "", tone: "none" };
  if (kind === "pp") {
    const d = Math.round(cur - prev);
    if (!d) return { arrow: "＝", text: "和前期一樣", tone: "flat" };
    return { arrow: d > 0 ? "▲" : "▼", text: `${d > 0 ? "多" : "少"} ${Math.abs(d)} 個百分點`, tone: d > 0 ? "up" : "down" };
  }
  if (!prev) return cur ? { arrow: "▲", text: "前期沒有", tone: "up" } : { arrow: "＝", text: "和前期一樣", tone: "flat" };
  const d = Math.round(((cur - prev) / prev) * 100);
  if (!d) return { arrow: "＝", text: "和前期差不多", tone: "flat" };
  return { arrow: d > 0 ? "▲" : "▼", text: `比前期${d > 0 ? "多" : "少"} ${Math.abs(d)}%`, tone: d > 0 ? "up" : "down" };
}
const DeltaTag = ({ d }: { d: Delta }) => d.tone === "none" ? null : (
  <span className={`inline-flex items-center gap-0.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-semibold ${d.tone === "up" ? "bg-ok-50 text-ok-700" : d.tone === "down" ? "bg-ng-50 text-ng-700" : "bg-[#eef1f3] text-ink-2"}`}>
    <span aria-hidden>{d.arrow}</span>{d.text}
  </span>
);

/* ---------- 共用外框 ---------- */
const Section = ({ id, n, q, lede, children, right }: { id: string; n: number; q: string; lede: React.ReactNode; children: React.ReactNode; right?: React.ReactNode }) => (
  <section id={id} className="scroll-mt-28 rounded-3xl border border-[#e4ded0] bg-white p-4 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <h2 className="font-display text-[20px] leading-snug sm:text-[22px]"><span className="num mr-2 text-ink-3">{n}</span>{q}</h2>
      {right}
    </div>
    <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2 [text-wrap:pretty]">{lede}</p>
    <div className="mt-4">{children}</div>
  </section>
);

/* 每張圖都有「看表格」 */
function ChartOrTable({ chart, table, label }: { chart: React.ReactNode; table: React.ReactNode; label: string }) {
  const [t, setT] = useState(false);
  return (
    <div>
      <div className="mb-2 flex justify-end">
        <button onClick={() => setT(!t)} aria-pressed={t} className="flex min-h-8 items-center gap-1 rounded-lg px-2 text-[13px] font-semibold text-brand hover:bg-brand-50">
          {t ? <><ChartBar size={15} weight="bold" />看圖</> : <><Table size={15} weight="bold" />看表格</>}<span className="sr-only">：{label}</span>
        </button>
      </div>
      {t ? <div className="overflow-x-auto">{table}</div> : chart}
    </div>
  );
}

export const TH = "border-b border-[#d9d3c4] px-2.5 py-2 text-left text-[13px] font-semibold text-ink-3 whitespace-nowrap";
export const TD = "border-b border-[#eee8db] px-2.5 py-2 align-top";

function Stat({ v, k, sub, d }: { v: string; k: string; sub?: string; d?: Delta }) {
  return (
    <li className="min-w-0 rounded-2xl bg-[#faf8f3] p-3.5">
      <p className="text-[13px] font-semibold text-ink-2">{k}</p>
      <p className="num mt-1 text-[28px] font-semibold leading-none text-ink">{v}</p>
      <div className="mt-2 flex flex-wrap items-center gap-1">{d && <DeltaTag d={d} />}{sub && <span className="text-[12px] text-ink-3">{sub}</span>}</div>
    </li>
  );
}

/* 橫條：數值文字用文字色，條是同一個色系；寬度依最大值 */
function Bars({ rows, max, color = "#1176ad", unit = "", fmt }: { rows: { k: string; v: number; note?: React.ReactNode; tag?: React.ReactNode; hint?: string }[]; max?: number; color?: string; unit?: string; fmt?: (v: number) => string }) {
  const M = max ?? Math.max(1, ...rows.map((r) => r.v));
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.k} className="group grid grid-cols-[minmax(5rem,38%)_minmax(0,1fr)] items-center gap-x-3 text-[14px]" title={r.hint ?? `${r.k}：${fmt ? fmt(r.v) : n0(r.v) + unit}`}>
          <span className="min-w-0 leading-tight text-ink">{r.k}{r.tag}</span>
          <span className="flex min-w-0 items-center gap-2">
            <span className="h-3.5 min-w-0 flex-1 rounded-r-[4px] bg-[#f0ece2]">
              <span className="block h-full rounded-r-[4px] transition-[width] group-hover:opacity-80" style={{ width: `${Math.max(r.v ? 1.5 : 0, (r.v / M) * 100)}%`, background: color }} />
            </span>
            <span className="num w-[4.25rem] shrink-0 text-right font-semibold text-ink">{fmt ? fmt(r.v) : n0(r.v) + unit}</span>
          </span>
          {r.note && <span className="col-start-2 text-[12px] text-ink-3">{r.note}</span>}
        </li>
      ))}
    </ul>
  );
}

/* 每日玩家／新玩家：一個 y 軸、細線、淡格線、圖例、滑過去有提示框 */
function TrendChart({ rows, from, to }: { rows: Overview["daily"]; from: Date; to: Date }) {
  const [hi, setHi] = useState<number | null>(null);
  /* 圖的座標寬度＝實際寬度：手機上字和線不會被縮小到看不見 */
  const box = useRef<HTMLDivElement>(null);
  const [cw, setCw] = useState(720);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setCw(Math.round(el.clientWidth) || 720));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  // 把沒有資料的日子補 0，期間太長就改成每週
  const pts = useMemo(() => {
    const m = new Map(rows.map((r) => [r.day, r]));
    const out: { label: string; players: number; newp: number }[] = [];
    const span = Math.ceil((+to - +from) / 864e5);
    const week = span > 100;
    for (let t = +from; t <= +to; t += 864e5) {
      const d = new Date(t), key = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
      const r = m.get(key);
      if (week && out.length && d.getDay() !== 1) { const o = out[out.length - 1]; o.players += r?.players ?? 0; o.newp += r?.new_players ?? 0; continue; }
      out.push({ label: week ? `${md(d)} 那週` : md(d), players: r?.players ?? 0, newp: r?.new_players ?? 0 });
    }
    return { out, week };
  }, [rows, from, to]);
  const P = pts.out, W = Math.max(280, cw), H = W < 520 ? 190 : 240, L = 30, R = 12, T = 12, B = 26;
  const max = Math.max(4, ...P.map((p) => p.players));
  const step = Math.ceil(max / 4), top = step * 4;
  const x = (i: number) => L + (P.length < 2 ? (W - L - R) / 2 : (i / (P.length - 1)) * (W - L - R));
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  const path = (k: "players" | "newp") => P.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p[k]).toFixed(1)}`).join("");
  const ticks = [0, 1, 2, 3, 4].map((i) => i * step);
  const every = Math.max(1, Math.ceil(P.length / (W < 520 ? 4 : 7)));
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - L) / (W - L - R)) * (P.length - 1));
    setHi(Math.max(0, Math.min(P.length - 1, i)));
  };
  const h = hi != null ? P[hi] : null;
  return (
    <ChartOrTable label="每日玩家與新玩家" chart={
      <div>
        <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-2" aria-hidden>
          <span className="flex items-center gap-1.5"><svg width="22" height="8"><line x1="1" y1="4" x2="21" y2="4" stroke="#1176ad" strokeWidth="2" /></svg>{pts.week ? "每週玩家" : "每日玩家"}</span>
          <span className="flex items-center gap-1.5"><svg width="22" height="8"><line x1="1" y1="4" x2="21" y2="4" stroke="#d9822b" strokeWidth="2" strokeDasharray="4 3" /></svg>新玩家</span>
        </div>
        <div className="relative" ref={box}>
          <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full touch-pan-y" role="img" aria-label={`${pts.week ? "每週" : "每日"}玩家與新玩家趨勢，共 ${P.length} 個點；可切換成表格`}
            onPointerMove={onMove} onPointerLeave={() => setHi(null)}>
            {ticks.map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#ece7dc" strokeWidth="1" /><text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#5b6870">{v}</text></g>)}
            {P.map((p, i) => (i % every === 0 || i === P.length - 1) && <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fontSize="11" fill="#5b6870">{p.label.replace(" 那週", "")}</text>)}
            <path d={path("players")} fill="none" stroke="#1176ad" strokeWidth="2" strokeLinejoin="round" />
            <path d={path("newp")} fill="none" stroke="#d9822b" strokeWidth="2" strokeDasharray="5 4" strokeLinejoin="round" />
            {h && hi != null && <>
              <line x1={x(hi)} x2={x(hi)} y1={T} y2={H - B} stroke="#9aa5ab" strokeWidth="1" />
              <circle cx={x(hi)} cy={y(h.players)} r="4.5" fill="#1176ad" stroke="#fff" strokeWidth="2" />
              <circle cx={x(hi)} cy={y(h.newp)} r="4.5" fill="#d9822b" stroke="#fff" strokeWidth="2" />
            </>}
          </svg>
          {h && hi != null && (
            <div className="pointer-events-none absolute top-1 rounded-xl bg-ink px-3 py-2 text-[13px] leading-snug text-white shadow-lg"
              style={{ left: `${(x(hi) / W) * 100}%`, transform: `translateX(${hi > P.length / 2 ? "calc(-100% - 10px)" : "10px"})` }}>
              <b>{h.label}</b><br />玩家 <b className="num">{h.players}</b> 人<br />新玩家 <b className="num">{h.newp}</b> 人
            </div>
          )}
        </div>
      </div>
    } table={
      <table className="w-full text-[14px]"><thead><tr><th className={TH}>{pts.week ? "週" : "日期"}</th><th className={`${TH} text-right`}>玩家</th><th className={`${TH} text-right`}>新玩家</th></tr></thead>
        <tbody>{[...P].reverse().map((p) => <tr key={p.label}><td className={`${TD} num`}>{p.label}</td><td className={`${TD} num text-right`}>{p.players}</td><td className={`${TD} num text-right`}>{p.newp}</td></tr>)}</tbody></table>
    } />
  );
}

/* ---------- 遊戲定義：哪些紀錄算「一局」 ---------- */
const GAMES: { id: string; round: string; unit: "局" | "題"; per?: number }[] = [
  { id: "quiz", round: "quiz_done", unit: "局" }, { id: "tf", round: "tf_done", unit: "局" }, { id: "mission", round: "mission_done", unit: "局" },
  { id: "calc", round: "calc_done", unit: "局" }, { id: "price", round: "price", unit: "局", per: 10 }, { id: "comp", round: "comp", unit: "局", per: 10 },
  { id: "estimate", round: "estimate", unit: "局" }, { id: "city", round: "city", unit: "局" }, { id: "match", round: "match", unit: "局" }, { id: "survey", round: "survey", unit: "局" },
];
const GAME_LABEL: Record<string, string> = { quiz: "快問快答", tf: "真假快答", mission: "估價師出任務", calc: "估價計算所", price: "猜猜哪間比較貴", comp: "找鄰居（比較法）", estimate: "價格猜猜樂", city: "城市規劃師", match: "名詞連連看", survey: "今日委託（現勘）" };
function gameStats(rows: GameRow[]) {
  const m = new Map(rows.map((r) => [r.game, r]));
  return GAMES.map((g) => {
    const base = m.get(g.id), rd = m.get(g.round);
    const rounds = g.per ? Math.round((rd?.n ?? 0) / g.per) : rd?.n ?? 0;
    const players = Math.max(base?.players ?? 0, rd?.players ?? 0);
    return { id: g.id, name: GAME_LABEL[g.id], players, rounds, ok: base?.ok ?? 0, ng: base?.ng ?? 0, stars: base?.stars ?? rd?.stars ?? null, approx: !!g.per };
  });
}

/* 題目分組（有沒有學到東西） */
const grpName = (g: string) => { const w = WORLDS.find((x) => x.id === g); return w ? plain(w.name) : g === "tf" ? "真假快答（各主題）" : g === "mission" ? "估價師出任務" : gameName(g); };
const DRAFT_Q = new Set(EASY.filter((q) => q.draft).map((q) => q.q));
const DRAFT_TF = new Set(EASY_TF.filter((q) => q.draft).map((q) => q.s));

export function Dashboard({ D, days, setDays, loading, accountsSlot }: { D: Overview; days: number; setDays: (d: number) => void; loading: boolean; accountsSlot: React.ReactNode }) {
  const to = new Date(D.now), from = new Date(D.from);
  const C = D.cur, Pv = D.prev;
  const periodName = days ? `近 ${days} 天` : "全部期間";
  const range = `${md(from)}–${md(to)}`;
  const acc = pct(C.ok, C.ng), accPrev = Pv ? pct(Pv.ok, Pv.ng) : null;
  const perDays = C.players ? C.player_days / C.players : 0;
  const mins = C.avg_secs / 60;

  /* 2. 回訪 */
  const R = D.ret, totalP = R.d1 + R.d2 + R.d4 + R.d8, back = totalP ? Math.round(((totalP - R.d1) / totalP) * 100) : 0;
  const back7 = R.cohort ? Math.round((R.back7 / R.cohort) * 100) : null;

  /* 3. 漏斗：期間內有玩的孩子，各自累積的進度 */
  const active = D.accounts.filter((a) => a.ev_p > 0);
  const steps = [
    { k: "開始玩", n: active.length },
    { k: "玩完第一輪", n: active.filter((a) => a.rounds > 0).length },
    { k: "拿到第一個徽章", n: active.filter((a) => (a.badges || []).length > 0).length },
    { k: `升到 Lv.2（${LEVELS[1].name}）`, n: active.filter((a) => a.xp >= LEVELS[1].xp).length },
    { k: "完成一個任務", n: active.filter((a) => a.missions > 0).length },
    { k: "拿到證書", n: active.filter((a) => certOf(a.badges)).length },
  ];
  const drops = steps.map((s, i) => (i && steps[i - 1].n ? 1 - s.n / steps[i - 1].n : 0));
  const worst = drops.indexOf(Math.max(...drops));

  /* 4. 遊戲 */
  const G = gameStats(D.games).filter((g) => g.players > 0).sort((a, b) => b.players - a.players || b.rounds - a.rounds);
  const Gp = new Map(gameStats(D.gamesPrev).map((g) => [g.id, g]));
  const cardReads = D.games.find((g) => g.game === "card");

  /* 5. 學到東西 */
  const L = useMemo(() => {
    const m = new Map<string, { grp: string; f: [number, number]; r: [number, number] }>();
    D.learn.forEach((x) => { const o = m.get(x.grp) ?? { grp: x.grp, f: [0, 0], r: [0, 0] }; (x.first ? o.f : o.r)[0] += x.ok; (x.first ? o.f : o.r)[1] += x.ng; m.set(x.grp, o); });
    const rows = [...m.values()].filter((o) => o.r[0] + o.r[1] >= 5).map((o) => ({ ...o, fa: pct(o.f[0], o.f[1]) ?? 0, ra: pct(o.r[0], o.r[1]) ?? 0, rn: o.r[0] + o.r[1] }))
      .sort((a, b) => (WORLDS.findIndex((w) => w.id === a.grp) + 100) % 100 - (WORLDS.findIndex((w) => w.id === b.grp) + 100) % 100);
    const all = [...m.values()].reduce((s, o) => ({ f: [s.f[0] + o.f[0], s.f[1] + o.f[1]], r: [s.r[0] + o.r[0], s.r[1] + o.r[1]] }), { f: [0, 0], r: [0, 0] });
    return { rows, fa: pct(all.f[0], all.f[1]), ra: pct(all.r[0], all.r[1]), rn: all.r[0] + all.r[1] };
  }, [D.learn]);
  const W = WORLDS.map((w) => { const d = D.worlds.find((x) => x.world === w.id) ?? { ok: 0, ng: 0 }; return { w, ...d, p: pct(d.ok, d.ng) }; }).filter((r) => r.ok + r.ng >= 5);
  const weakest = [...W].sort((a, b) => (a.p ?? 0) - (b.p ?? 0))[0];

  /* 6. 題目 */
  const Q = useMemo(() => {
    const m = new Map<string, { game: string; question: string; correct: string | null; n: number; ng: number; players: number; tiers: Set<string> }>();
    D.wrong.forEach((w) => { const k = w.game + "|" + w.question; const o = m.get(k) ?? { game: w.game, question: w.question, correct: w.correct, n: 0, ng: 0, players: 0, tiers: new Set<string>() }; o.n += w.n; o.ng += w.ng; o.players = Math.max(o.players, w.players); o.tiers.add(w.tier); m.set(k, o); });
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
    /* 草稿題：答對率低的排前面，還沒人答的放最後 */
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

  /* 7. 分享 */
  const sum = (rows: ShareRow[], game: string, f: (r: ShareRow) => number = (r) => r.n) => rows.filter((r) => r.game === game).reduce((s, r) => s + f(r), 0);
  const SH = [
    { k: "分享出去", g: "share", note: "對戰連結、今日委託成績卡" },
    { k: "建立對戰", g: "duel_create", note: "快問快答「約朋友對戰」" },
    { k: "對戰連結被打開", g: "duel_open", note: "朋友點開連結" },
    { k: "列印證書", g: "cert_download", note: "我的證書頁" },
  ].map((s) => ({ ...s, v: sum(D.share, s.g), pv: Pv ? sum(D.sharePrev, s.g) : null }));
  const fresh = sum(D.share, "duel_open", (r) => r.fresh), freshPrev = Pv ? sum(D.sharePrev, "duel_open", (r) => r.fresh) : null;

  /* 8. 程度 */
  const lvRows = [...LEVELS.slice(0, 5).map((l, i) => ({ k: `Lv.${i + 1} ${l.name}`, v: active.filter((a) => levelIdx(a.xp) === i).length })),
    { k: "Lv.6 以上", v: active.filter((a) => levelIdx(a.xp) >= 5).length }];
  const tierRows = ["basic", "mid", "adv"].map((t) => ({ k: TIER_NAMES[t], v: active.filter((a) => a.tier === t).length }));
  const guests = active.filter((a) => a.guest).length;

  /* 本期摘要：老闆可以直接複製去寫報告 */
  const dPlayers = deltaOf(C.players, Pv?.players);
  const top = G[0];
  const summary = [
    `${periodName}（${range}）有 ${n0(C.players)} 個孩子玩了小小估價師${Pv ? (Pv.players ? `，${dPlayers.text.replace("比前期", "比前一期")}` : "（前一期還沒有人玩）") : ""}，其中 ${n0(C.new_players)} 個是第一次來。`,
    `孩子們一共答了 ${n0(C.answers)} 題，答對率 ${acc ?? "—"}%；平均每人玩 ${perDays.toFixed(1)} 天，每次大約 ${Math.max(1, Math.round(mins))} 分鐘。`,
    L.fa != null && L.ra != null && L.rn >= 10 ? `同一題第一次答對率 ${L.fa}%，再答一次提高到 ${L.ra}%，代表孩子看了解說之後真的有學到。` : "",
    `${top ? `最受歡迎的是「${top.name}」（${top.players} 人玩）` : ""}${steps[0].n && worst > 0 ? `；進度上最多孩子停在「${steps[worst - 1].k}」之後，還沒「${steps[worst].k}」。` : "。"}`,
  ].filter(Boolean).join("");
  const [copied, setCopied] = useState(false);
  const [allDrafts, setAllDrafts] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(summary); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {} };

  const NAV = [["players", "玩家"], ["back", "回訪"], ["funnel", "進度"], ["games", "遊戲"], ["learn", "學習"], ["fix", "題目"], ["share", "分享"], ["levels", "程度"], ["list", "名單"]];

  return (
    <div className="space-y-5">
      {/* 期間切換＋分區導覽 */}
      <div className="sticky top-14 z-20 -mx-4 border-b border-[#e4ded0] bg-[#f7f3ea]/95 px-4 py-2 backdrop-blur">
        <div className="flex flex-wrap items-center gap-2">
          <div role="radiogroup" aria-label="期間" className="flex rounded-xl border border-[#d9d3c4] bg-white p-0.5">
            {[[7, "近 7 天"], [30, "近 30 天"], [90, "近 90 天"], [0, "全部"]].map(([d, l]) => (
              <button key={d} role="radio" aria-checked={days === d} onClick={() => setDays(d as number)} disabled={loading}
                className={`min-h-9 rounded-[10px] px-2.5 text-[14px] font-semibold sm:px-3.5 ${days === d ? "bg-brand text-white" : "text-ink-2 hover:bg-brand-50"}`}>{l}</button>
            ))}
          </div>
          <span className="num hidden text-[13px] text-ink-3 sm:inline">{range}{Pv && D.prevFrom ? `，比較 ${md(new Date(D.prevFrom))}–${md(new Date(+from - 864e5))}` : ""}</span>
        </div>
        <nav aria-label="分區" className="-mx-1 mt-1.5 flex gap-0.5 overflow-x-auto whitespace-nowrap [scrollbar-width:none] sm:flex-wrap">
          {NAV.map(([id, l]) => <a key={id} href={`#${id}`} className="min-h-8 rounded-lg px-2 py-1 text-[13px] font-semibold text-ink-2 hover:bg-white hover:text-ink">{l}</a>)}
        </nav>
      </div>

      {/* 本期摘要 */}
      <section className="rounded-3xl border-2 border-brand/25 bg-brand-50/60 p-4 sm:p-6" aria-label="本期摘要">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-[20px]">本期摘要</h2>
          <button onClick={copy} className="flex min-h-9 items-center gap-1.5 rounded-xl border border-[#d9d3c4] bg-white px-3 text-[14px] font-semibold text-ink-2 hover:border-brand">
            <Copy size={16} weight="bold" />{copied ? "複製好了" : "複製"}
          </button>
        </div>
        <p className="mt-2 text-[16px] leading-[1.8] text-ink">{summary}</p>
      </section>

      <Section id="players" n={1} q="有多少孩子在玩？" lede={<>{periodName}有 <b>{n0(C.players)}</b> 個孩子玩{Pv && <>，{dPlayers.text}</>}；其中 <b>{n0(C.new_players)}</b> 個是新玩家。</>}>
        <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6">
          <Stat k="玩家" v={n0(C.players)} d={deltaOf(C.players, Pv?.players)} sub="有作答的不重複帳號" />
          <Stat k="新玩家" v={n0(C.new_players)} d={deltaOf(C.new_players, Pv?.new_players)} sub="第一次玩" />
          <Stat k="總作答" v={n0(C.answers)} d={deltaOf(C.answers, Pv?.answers)} sub="題" />
          <Stat k="答對率" v={acc == null ? "—" : `${acc}%`} d={acc != null && accPrev != null ? deltaOf(acc, accPrev, "pp") : undefined} />
          <Stat k="平均每人玩" v={`${perDays.toFixed(1)} 天`} d={Pv && Pv.players ? deltaOf(perDays, Pv.player_days / Pv.players) : undefined} />
          <Stat k="每次遊玩（估計）" v={`${mins < 1 ? "<1" : Math.round(mins)} 分`} sub={`共 ${n0(C.sessions)} 次`} />
        </ul>
        <div className="mt-5"><TrendChart rows={D.daily} from={from} to={to} /></div>
        <p className="mt-2 text-[12px] text-ink-3">「每次遊玩」是估計：同一個帳號前後兩筆紀錄相隔 30 分鐘以內算同一次。</p>
      </Section>

      <Section id="back" n={2} q="他們會回來嗎？" lede={totalP ? <><b>{back}%</b> 的孩子玩了 2 天以上{back7 != null ? <>；新玩家第一次玩之後 7 天內有回來的佔 <b>{back7}%</b>（{R.back7}/{R.cohort} 人）</> : null}。</> : "這段期間還沒有人玩。"}>
        <div className="grid gap-5 lg:grid-cols-[1fr_16rem]">
          <ChartOrTable label="玩的天數分布" chart={
            <Bars rows={[{ k: "只玩 1 天", v: R.d1 }, { k: "2–3 天", v: R.d2 }, { k: "4–7 天", v: R.d4 }, { k: "8 天以上", v: R.d8 }]} unit=" 人"
              fmt={(v) => `${v} 人`} />
          } table={
            <table className="w-full text-[14px]"><thead><tr><th className={TH}>玩的天數</th><th className={`${TH} text-right`}>人數</th><th className={`${TH} text-right`}>比例</th></tr></thead>
              <tbody>{[["只玩 1 天", R.d1], ["2–3 天", R.d2], ["4–7 天", R.d4], ["8 天以上", R.d8]].map(([k, v]) => <tr key={k}><td className={TD}>{k}</td><td className={`${TD} num text-right`}>{v}</td><td className={`${TD} num text-right`}>{totalP ? Math.round((Number(v) / totalP) * 100) : 0}%</td></tr>)}</tbody></table>
          } />
          <ul className="grid content-start gap-2.5">
            <Stat k="回訪率" v={`${back}%`} sub="玩了 2 天以上的比例" />
            <Stat k="新玩家 7 天內回來" v={back7 == null ? "—" : `${back7}%`} sub={R.cohort ? `已滿 7 天的新玩家 ${R.cohort} 人` : "還沒有滿 7 天的新玩家"} />
          </ul>
        </div>
      </Section>

      <Section id="funnel" n={3} q="卡在哪一步？" lede={steps[0].n ? <>{periodName}有玩的 {steps[0].n} 個孩子裡，最多人停在「<b>{steps[worst - 1]?.k}</b>」之後：只有 {Math.round((1 - drops[worst]) * 100)}% 接著「{steps[worst]?.k}」。</> : "這段期間還沒有人玩。"}>
        <ChartOrTable label="進度漏斗" chart={
          <ol className="space-y-2">
            {steps.map((s, i) => {
              const w = steps[0].n ? (s.n / steps[0].n) * 100 : 0;
              return (
                <li key={s.k} className="grid grid-cols-[8.5rem_1fr] items-center gap-3 text-[14px] sm:grid-cols-[12rem_1fr]">
                  <span className="leading-tight">{i + 1}. {s.k}</span>
                  <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="h-6 min-w-[4px] rounded-r-[4px] bg-[#1176ad]" style={{ width: `calc(${w}% * 0.62)`, opacity: 1 - i * 0.1 }} title={`${s.k}：${s.n} 人`} />
                    <span className="num font-semibold">{s.n} 人</span>
                    <span className="num text-[12px] text-ink-3">{steps[0].n ? Math.round(w) : 0}%</span>
                    {i > 0 && i === worst && drops[i] > 0 && <span className="inline-flex items-center gap-0.5 rounded-full bg-ng-50 px-2 py-0.5 text-[12px] font-semibold text-ng-700"><WarningCircle size={13} weight="fill" />最大流失：少了 {Math.round(drops[i] * 100)}%</span>}
                    {i > 0 && i !== worst && drops[i] > 0 && <span className="num text-[12px] text-ink-3">少了 {Math.round(drops[i] * 100)}%</span>}
                  </span>
                </li>
              );
            })}
          </ol>
        } table={
          <table className="w-full text-[14px]"><thead><tr><th className={TH}>步驟</th><th className={`${TH} text-right`}>人數</th><th className={`${TH} text-right`}>佔開始玩</th><th className={`${TH} text-right`}>比上一步少</th></tr></thead>
            <tbody>{steps.map((s, i) => <tr key={s.k}><td className={TD}>{i + 1}. {s.k}</td><td className={`${TD} num text-right`}>{s.n}</td><td className={`${TD} num text-right`}>{steps[0].n ? Math.round((s.n / steps[0].n) * 100) : 0}%</td><td className={`${TD} num text-right`}>{i ? `${Math.round(drops[i] * 100)}%` : "—"}</td></tr>)}</tbody></table>
        } />
        <p className="mt-3 text-[12px] text-ink-3">看的是這段期間有玩的孩子「到目前為止」的進度。玩完一輪＝玩完一局快問快答、真假快答、任務、計算所、連連看、城市規劃或今日委託。</p>
      </Section>

      <Section id="games" n={4} q="最喜歡哪些遊戲？" lede={G.length ? <>最多孩子玩的是「<b>{G[0].name}</b>」（{G[0].players} 人）{G.length > 1 && <>，最少的是「<b>{G[G.length - 1].name}</b>」（{G[G.length - 1].players} 人）</>}。{cardReads ? `另外知識卡被翻了 ${n0(cardReads.n)} 次。` : ""}</> : "這段期間還沒有人玩。"}>
        {/* 手機：一個遊戲一列 */}
        <ul className="space-y-3 md:hidden">
          {G.map((g, i) => {
            const p = Gp.get(g.id), d = Pv ? deltaOf(g.players, p?.players ?? 0) : null, a = pct(g.ok, g.ng);
            return (
              <li key={g.id} className="border-b border-[#eee8db] pb-3 text-[14px]">
                <p className="flex flex-wrap items-center gap-1.5"><b>{g.name}</b>
                  {i === 0 && <span className="rounded-full bg-gold-50 px-2 py-0.5 text-[12px] font-semibold text-gold-700">最熱門</span>}
                  {i === G.length - 1 && G.length > 2 && <span className="rounded-full bg-[#eef1f3] px-2 py-0.5 text-[12px] font-semibold text-ink-2">最冷門</span>}</p>
                <p className="mt-1 flex items-center gap-2"><span className="h-3 rounded-r-[4px] bg-[#1176ad]" style={{ width: `${Math.max(3, (g.players / G[0].players) * 60)}%` }} /><span className="num font-semibold">{g.players} 人</span>{d && d.tone !== "none" && <DeltaTag d={d} />}</p>
                <p className="num mt-1 text-[13px] text-ink-2">{g.approx ? "約 " : ""}{n0(g.rounds)} 局 · 每人 {g.players ? (g.rounds / g.players).toFixed(1) : "—"} 局{a != null ? ` · 答對 ${a}%` : ""}{g.stars != null ? ` · ★${g.stars.toFixed(1)}` : ""}</p>
              </li>
            );
          })}
        </ul>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-[14px]">
            <thead><tr><th className={TH}>遊戲</th><th className={`${TH} w-[34%]`}>玩家數</th><th className={`${TH} text-right`}>局數</th><th className={`${TH} text-right`}>平均每人</th><th className={`${TH} text-right`}>答對率／星數</th></tr></thead>
            <tbody>{G.map((g, i) => {
              const p = Gp.get(g.id), d = Pv ? deltaOf(g.players, p?.players ?? 0) : null;
              const a = pct(g.ok, g.ng);
              return (
                <tr key={g.id}>
                  <td className={TD}><span className="font-semibold">{g.name}</span>
                    {i === 0 && <span className="ml-1.5 whitespace-nowrap rounded-full bg-gold-50 px-2 py-0.5 text-[12px] font-semibold text-gold-700">最熱門</span>}
                    {i === G.length - 1 && G.length > 2 && <span className="ml-1.5 whitespace-nowrap rounded-full bg-[#eef1f3] px-2 py-0.5 text-[12px] font-semibold text-ink-2">最冷門</span>}</td>
                  <td className={TD}>
                    <span className="flex items-center gap-2" title={`${g.name}：${g.players} 人`}>
                      <span className="h-3 rounded-r-[4px] bg-[#1176ad]" style={{ width: `${Math.max(3, (g.players / G[0].players) * 70)}%` }} />
                      <span className="num font-semibold">{g.players}</span>
                    </span>
                    {d && d.tone !== "none" && <span className="mt-1 block"><DeltaTag d={d} /></span>}
                  </td>
                  <td className={`${TD} num text-right`}>{g.approx ? "約 " : ""}{n0(g.rounds)}</td>
                  <td className={`${TD} num text-right`}>{g.players ? (g.rounds / g.players).toFixed(1) : "—"} 局</td>
                  <td className={`${TD} num text-right`}>{a != null ? `${a}%` : "—"}{g.stars != null ? <span className="text-ink-3"> · ★{g.stars.toFixed(1)}</span> : null}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
        <p className="mt-2 text-[12px] text-ink-3">「猜猜哪間比較貴」「找鄰居」一局 10 題，局數是用題數換算的。星數是 3 星滿分。</p>
      </Section>

      <Section id="learn" n={5} q="有沒有學到東西？" lede={L.fa != null && L.ra != null && L.rn >= 10
        ? <>同一題第一次答對率 <b>{L.fa}%</b>，之後再遇到同一題，答對率變成 <b>{L.ra}%</b>{L.ra > L.fa ? <>，提高了 {L.ra - L.fa} 個百分點</> : null}。{weakest ? <>最需要加強的主題是「{plain(weakest.w.name)}」（答對率 {weakest.p}%）。</> : null}</>
        : "再答同一題的紀錄還不夠多，等孩子多玩幾次會更準。"}>
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="mb-2 text-[15px] font-semibold">第一次答 vs 再答一次（依主題）</h3>
            <ChartOrTable label="第一次與再答的答對率" chart={
              <div>
                <div className="mb-2 flex flex-wrap gap-x-4 text-[13px] text-ink-2" aria-hidden>
                  <span className="flex items-center gap-1.5"><span className="h-3 w-5 rounded-sm bg-[#9fb7c6]" />第一次</span>
                  <span className="flex items-center gap-1.5"><span className="h-3 w-5 rounded-sm bg-[#1176ad]" />再答</span>
                </div>
                <ul className="space-y-3">
                  {L.rows.map((r) => (
                    <li key={r.grp} className="text-[14px]" title={`${grpName(r.grp)}：第一次 ${r.fa}%、再答 ${r.ra}%（再答 ${r.rn} 次）`}>
                      <p className="leading-tight">{grpName(r.grp)} <span className="num text-[12px] text-ink-3">再答 {r.rn} 次</span></p>
                      <div className="mt-1 grid grid-cols-[1fr_3.5rem] items-center gap-x-2 gap-y-[2px]">
                        <span className="h-2.5 rounded-r-[4px] bg-[#f0ece2]"><span className="block h-full rounded-r-[4px] bg-[#9fb7c6]" style={{ width: `${r.fa}%` }} /></span><span className="num text-right text-[13px]">{r.fa}%</span>
                        <span className="h-2.5 rounded-r-[4px] bg-[#f0ece2]"><span className="block h-full rounded-r-[4px] bg-[#1176ad]" style={{ width: `${r.ra}%` }} /></span><span className="num text-right text-[13px] font-semibold">{r.ra}%</span>
                      </div>
                    </li>
                  ))}
                  {!L.rows.length && <li className="text-ink-3">還沒有足夠的再答紀錄。</li>}
                </ul>
              </div>
            } table={
              <table className="w-full text-[14px]"><thead><tr><th className={TH}>主題</th><th className={`${TH} text-right`}>第一次</th><th className={`${TH} text-right`}>再答</th><th className={`${TH} text-right`}>再答次數</th></tr></thead>
                <tbody>{L.rows.map((r) => <tr key={r.grp}><td className={TD}>{grpName(r.grp)}</td><td className={`${TD} num text-right`}>{r.fa}%</td><td className={`${TD} num text-right`}>{r.ra}%</td><td className={`${TD} num text-right`}>{r.rn}</td></tr>)}</tbody></table>
            } />
          </div>
          <div>
            <h3 className="mb-2 text-[15px] font-semibold">各主題答對率（快問快答）</h3>
            <ChartOrTable label="各主題答對率" chart={
              <Bars rows={W.map((r) => ({ k: plain(r.w.name), v: r.p ?? 0, note: `${r.ok + r.ng} 題` }))} max={100} fmt={(v) => `${v}%`} />
            } table={
              <table className="w-full text-[14px]"><thead><tr><th className={TH}>主題</th><th className={`${TH} text-right`}>作答</th><th className={`${TH} text-right`}>答對率</th></tr></thead>
                <tbody>{W.map((r) => <tr key={r.w.id}><td className={TD}>{plain(r.w.name)}</td><td className={`${TD} num text-right`}>{r.ok + r.ng}</td><td className={`${TD} num text-right`}>{r.p}%</td></tr>)}</tbody></table>
            } />
          </div>
        </div>
      </Section>

      <Section id="fix" n={6} q="哪些題目要修？" right={<button onClick={exportQ} className="flex min-h-9 items-center gap-1 rounded-xl border border-[#d9d3c4] bg-white px-3 text-[14px] font-semibold text-ink-2 hover:border-brand"><DownloadSimple size={16} weight="bold" />匯出全部題目 CSV</button>}
        lede={<>給估價師看：{Q.hard.length} 題太難、{Q.easy.length} 題太簡單、{Q.lures.length} 題有特別多人選同一個錯答；{Q.drafts.length} 題草稿等審核。</>}>
        <div className="space-y-6">
          <QList title="太難：答對率低於 40%（至少 10 人次）" empty="沒有太難的題目。" rows={Q.hard} show={(q) => <><b className="text-ng-700">答對 {q.acc}%</b>（{q.n} 人次）{q.lure && q.lure.share >= 40 ? <>，答錯的有 {q.lure.share}% 選「{q.lure.chosen}」</> : null}</>} />
          <QList title="有誘答：答錯時大多選同一個答案" empty="沒有特別集中的錯答。" rows={Q.lures.slice(0, 12)} show={(q) => <>答錯 {q.ng} 次，其中 <b className="text-ng-700">{q.lure!.share}%</b> 選「{q.lure!.chosen}」。正解是「{q.correct}」</>} />
          <QList title="太簡單：答對率超過 95%（至少 10 人次）" empty="沒有太簡單的題目。" rows={Q.easy.slice(0, 12)} show={(q) => <><b className="text-ok-700">答對 {q.acc}%</b>（{q.n} 人次），可以考慮移到更早的關卡或拿掉</>} />
          <div>
            <h3 className="text-[15px] font-semibold">初階生活題草稿（easy.ts、easyTf.ts），答對率低的在前<span className="ml-2 whitespace-nowrap rounded-full bg-sun-50 px-2 py-0.5 text-[12px] font-semibold text-sun-700">草稿，待估價師審核</span></h3>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[560px] text-[14px]">
                <thead><tr><th className={TH}>遊戲</th><th className={TH}>題目</th><th className={`${TH} text-right`}>作答</th><th className={`${TH} text-right`}>答對率</th></tr></thead>
                <tbody>{(allDrafts ? Q.drafts : Q.drafts.slice(0, 8)).map((d) => (
                  <tr key={d.game + d.question}><td className={`${TD} whitespace-nowrap`}>{gameName(d.game)}</td><td className={TD}>{d.question}</td><td className={`${TD} num text-right`}>{d.n}</td>
                    <td className={`${TD} num text-right`}>{d.acc == null ? <span className="text-ink-3">還沒人答</span> : <span className={d.n >= 10 && d.acc < 40 ? "font-semibold text-ng-700" : ""}>{d.acc}%</span>}</td></tr>
                ))}</tbody>
              </table>
            </div>
            {Q.drafts.length > 8 && (
              <button onClick={() => setAllDrafts(!allDrafts)} aria-expanded={allDrafts} className="mt-2 min-h-9 rounded-xl px-2 text-[14px] font-semibold text-brand hover:bg-brand-50">
                {allDrafts ? "收起來" : `顯示全部 ${Q.drafts.length} 題草稿`}
              </button>
            )}
          </div>
        </div>
      </Section>

      <Section id="share" n={7} q="有分享出去嗎？" lede={<>{periodName}孩子分享了 <b>{SH[0].v}</b> 次、建立 {SH[1].v} 場對戰，對戰連結被打開 {SH[2].v} 次；有 <b>{fresh}</b> 個新玩家是被對戰連結帶進來的。</>}>
        <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">
          {SH.map((s) => <Stat key={s.g} k={s.k} v={n0(s.v)} d={deltaOf(s.v, s.pv)} sub={s.note} />)}
          <Stat k="被連結帶來的新玩家" v={n0(fresh)} d={deltaOf(fresh, freshPrev)} sub="打開對戰連結前沒玩過" />
        </ul>
        <p className="mt-3 text-[12px] text-ink-3">分享、對戰、證書列印是這一版才開始記錄的，正式站要等這版上線後才會有數字。</p>
      </Section>

      <Section id="levels" n={8} q="孩子們到什麼程度？" lede={active.length ? <>{periodName}有玩的 {active.length} 個孩子：初階 {tierRows[0].v} 人、中階 {tierRows[1].v} 人、進階 {tierRows[2].v} 人；{guests} 個是訪客（沒設密碼），{active.length - guests} 個是正式帳號。</> : "這段期間還沒有人玩。"}>
        <div className="grid gap-6 md:grid-cols-3">
          <div><h3 className="mb-2 text-[15px] font-semibold">選的難度</h3><Bars rows={tierRows} fmt={(v) => `${v} 人`} /></div>
          <div><h3 className="mb-2 text-[15px] font-semibold">等級</h3><Bars rows={lvRows} fmt={(v) => `${v} 人`} /></div>
          <div><h3 className="mb-2 text-[15px] font-semibold">帳號類型</h3><Bars rows={[{ k: "正式帳號", v: active.length - guests }, { k: "訪客", v: guests }]} fmt={(v) => `${v} 人`} /></div>
        </div>
      </Section>

      <div id="list" className="scroll-mt-28">{accountsSlot}</div>

      <p className="pb-4 text-center text-[13px] leading-relaxed text-ink-3">
        資料時間 {md(to)} {p2(to.getHours())}:{p2(to.getMinutes())}。後台只看得到孩子自己取的暱稱和遊玩紀錄；網站不收集真實姓名、學校、位置、email 或任何聯絡方式。
      </p>
    </div>
  );
}

type QRow = { game: string; question: string; correct: string | null; n: number; ng: number; acc: number; draft: boolean; lure: { chosen: string; n: number; share: number } | null };
function QList({ title, rows, show, empty }: { title: string; rows: QRow[]; show: (q: QRow) => React.ReactNode; empty: string }) {
  return (
    <div>
      <h3 className="text-[15px] font-semibold">{title}<span className="num ml-1.5 text-ink-3">{rows.length}</span></h3>
      {rows.length ? (
        <ul className="mt-2 divide-y divide-[#eee8db] rounded-2xl border border-[#eee8db]">
          {rows.map((q) => (
            <li key={q.game + q.question} className="px-3 py-2.5 text-[14px]">
              <p className="leading-relaxed"><span className="mr-1.5 whitespace-nowrap rounded-md bg-[#eef1f3] px-1.5 py-0.5 text-[12px] text-ink-2">{gameName(q.game)}</span>{q.question}
                {q.draft && <span className="ml-1.5 whitespace-nowrap rounded-full bg-sun-50 px-2 py-0.5 text-[12px] font-semibold text-sun-700">草稿，待估價師審核</span>}</p>
              <p className="mt-0.5 text-[13px] text-ink-2">{show(q)}</p>
            </li>
          ))}
        </ul>
      ) : <p className="mt-1.5 text-[14px] text-ink-3">{empty}</p>}
    </div>
  );
}
