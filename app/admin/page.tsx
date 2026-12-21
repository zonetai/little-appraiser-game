"use client";
/* 管理後台（照舊版 admin.html / admin.js）：登入、第一次設定、總覽、帳號列表、單一帳號紀錄、重設密碼、匯出 CSV。
   資料都透過 /api/rpc/kid_admin_*（lib/server/admin.mjs）。token 存 sessionStorage，關掉分頁就登出。 */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowClockwise, CaretDown, CaretUp, DownloadSimple, Key, Lightning, MagnifyingGlass, SignOut, UserCircle, WarningCircle, X,
} from "@phosphor-icons/react";
import { BADGES, CARDS, CERTS, LEVELS, MISSIONS, WORLDS, plain, type Cert } from "@/lib/content";
import { gameName } from "@/lib/game/names";
import { Pic } from "@/components/Pic";

const API = "/api/rpc/";
const ATOK = "kid-admin-token", AUSER = "kid-admin-user";
const SCORED = ["quiz", "tf", "price", "estimate", "comp", "city", "mission", "calc"];
const TIERS = ["basic", "mid", "adv"];
const TIER_NAMES: Record<string, string> = { basic: "初階", mid: "中階", adv: "進階" };
const ERR: Record<string, string> = {
  NO_DB: "雲端資料庫還沒設定好", TOO_MANY: "嘗試太多次，請稍後再試", BAD_ADMIN_LOGIN: "帳號或密碼不對", ADMIN_LOCKED: "錯誤太多次，請 10 分鐘後再試",
  BAD_ADMIN: "登入已過期，請重新登入", SETUP_DONE: "後台帳號已經設定過了，請直接登入", BAD_CODE: "設定碼不對", USER_LEN: "帳號要 3 到 24 個字",
  ADMIN_PW_LEN: "密碼至少 10 個字", PW_LEN: "新密碼至少 6 個字", NO_ACCOUNT: "找不到這個帳號（訪客帳號不能重設密碼）",
};

type Account = { id: string; nickname: string; guest: boolean; xp: number; tier: string; badges: string[]; cards: number; missions: number; ev: number; ok: number; ng: number; fast: number; created: string | null; last: string | null };
type Overview = {
  now: string; accounts: Account[];
  daily: { day: string; players: number; ev: number; ok: number; ng: number }[];
  newacc: { day: string; guest: number; named: number }[];
  games: { game: string; tier: string; n: number; ok: number; ng: number; players: number }[];
  worlds: { world: string; ok: number; ng: number }[];
  wrong: { game: string; tier: string; question: string; correct: string | null; ng: number; n: number; players: number }[];
};
type Ev = { ts: string; game: string; world: string | null; question: string | null; chosen: string | null; correct: string | null; ok: boolean | null; extra: Record<string, unknown> | null };
type Detail = { events: Ev[]; progress: Record<string, number | undefined> };

async function arpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const r = await fetch(API + fn, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(args) });
  let j: unknown = null;
  try { j = await r.json(); } catch {}
  const msg = (j as { message?: string })?.message;
  /* 開發時沒資料庫，伺服器回 200 但內容是 NO_DB（見 lib/server/rpc.mjs） */
  if (!r.ok || msg === "NO_DB") throw new Error(msg || "HTTP " + r.status);
  return j as T;
}
function friendly(e: unknown) {
  const m = (e as { err?: string })?.err || (e as Error)?.message || String(e);
  for (const k in ERR) if (m.includes(k)) return ERR[k];
  if (/fetch|network/i.test(m)) return "連不上雲端，請檢查網路";
  return "發生問題：" + m;
}
const ss = {
  get: (k: string) => { try { return sessionStorage.getItem(k) || ""; } catch { return ""; } },
  set: (t: string, u = "") => { try { if (t) { sessionStorage.setItem(ATOK, t); sessionStorage.setItem(AUSER, u); } else { sessionStorage.removeItem(ATOK); sessionStorage.removeItem(AUSER); } } catch {} },
};
const p2 = (n: number) => String(n).padStart(2, "0");
const fmt = (ts: string | null) => { if (!ts) return "—"; const d = new Date(ts); return `${d.getMonth() + 1}/${d.getDate()} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const fmtS = (ts: string) => { const d = new Date(ts); return `${d.getMonth() + 1}/${d.getDate()} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`; };
const pct = (ok: number, ng: number) => (ok + ng ? Math.round((ok / (ok + ng)) * 100) : null);
const levelOf = (xp: number) => { let L = LEVELS[0]; LEVELS.forEach((l) => { if (xp >= l.xp) L = l; }); return L; };
const certOf = (badges: string[] | undefined): Cert | null => [...CERTS].reverse().find((c) => (badges || []).includes(c.badge)) ?? null;
const tierOfEv = (e: Ev) => String(e.extra?.tier ?? "basic");
function csvDownload(name: string, rows: (string | number | null | undefined)[][]) {
  const csv = "\uFEFF" + rows.map((r) => r.map((v) => '"' + String(v ?? "").replace(/"/g, '""') + '"').join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

function Pct({ ok, ng }: { ok: number; ng: number }) {
  const p = pct(ok, ng);
  if (p === null) return <span className="text-ink-3">—</span>;
  return <span className="whitespace-nowrap"><b className={`num ${p >= 80 ? "text-ok" : p >= 60 ? "text-sun-700" : "text-ng"}`}>{p}%</b> <span className="num hidden text-[12px] text-ink-3 sm:inline">({ok}/{ok + ng})</span></span>;
}
const Tag = ({ children, tone }: { children: React.ReactNode; tone: "guest" | "named" | "cert" | "warn" }) => (
  <span className={`inline-flex items-center gap-0.5 whitespace-nowrap rounded-full px-2 py-px text-[12px] font-semibold ${{ guest: "bg-paper text-ink-3", named: "bg-brand-50 text-brand-700", cert: "bg-gold-50 text-gold-700", warn: "bg-ng/10 text-ng" }[tone]}`}>{children}</span>
);
const Card = ({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) => (
  <section className="min-w-0 rounded-3xl bg-white p-4 shadow-card sm:p-5">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-[19px]">{title}</h2>{right}</div>
    {children}
  </section>
);
const TH = "border-b-2 border-line px-2.5 py-2 text-left text-[13px] font-semibold text-ink-3 whitespace-nowrap";
const TD = "border-b border-line px-2.5 py-2 align-top";
/* 寬表格：外框可左右捲動，捲軸保持看得到（後台常用電腦，捲軸是線索） */
const Scroll = ({ children, max }: { children: React.ReactNode; max?: boolean }) => <div className={`overflow-x-auto ${max ? "max-h-[360px] overflow-y-auto" : ""}`}>{children}</div>;

export default function Admin() {
  const [phase, setPhase] = useState<"boot" | "login" | "setup" | "dash">("boot");
  const [msg, setMsg] = useState("");
  const [D, setD] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [toastMsg, setToast] = useState("");
  useEffect(() => { if (!toastMsg) return; const t = setTimeout(() => setToast(""), 2600); return () => clearTimeout(t); }, [toastMsg]);

  const expired = useCallback(() => { ss.set(""); setD(null); setSel(null); setMsg(ERR.BAD_ADMIN); setPhase("login"); }, []);
  const load = useCallback(async () => {
    if (!ss.get(ATOK)) { setPhase("login"); return; }
    setPhase("dash"); setLoading(true);
    try { setD(await arpc<Overview>("kid_admin_overview", { p_token: ss.get(ATOK) })); }
    catch (ex) { if (String((ex as Error).message).includes("BAD_ADMIN")) expired(); else setToast(friendly(ex)); }
    finally { setLoading(false); }
  }, [expired]);
  useEffect(() => { void load(); }, [load]);

  const logout = async () => { try { await arpc("kid_admin_logout", { p_token: ss.get(ATOK) }); } catch {} ss.set(""); setD(null); setSel(null); setMsg(""); setPhase("login"); };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4">
          <img src="/assets/gxt-head.png" alt="" className="size-8" />
          <span className="whitespace-nowrap font-display text-[18px]"><span className="hidden sm:inline">小小估價師</span><span className="text-ink-3 sm:ml-1.5">後台</span></span>
          {phase === "dash" && (
            <div className="ml-auto flex items-center gap-1.5">
              <span className="hidden items-center gap-1 text-[14px] text-ink-2 sm:flex"><UserCircle size={18} weight="fill" />{ss.get(AUSER)}</span>
              <button onClick={() => void load()} disabled={loading} className="pillow flex h-9 items-center gap-1 whitespace-nowrap rounded-xl px-3 text-[14px] font-semibold text-ink-2 disabled:opacity-50" aria-label="重新整理"><ArrowClockwise size={16} weight="bold" className={loading ? "animate-spin" : ""} /><span className="hidden sm:inline">重新整理</span></button>
              <button onClick={logout} className="pillow flex h-9 items-center gap-1 whitespace-nowrap rounded-xl px-3 text-[14px] font-semibold text-ink-2"><SignOut size={16} weight="bold" />登出</button>
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-5">
        {phase === "boot" ? null : phase === "login" || phase === "setup" ? (
          <Login setup={phase === "setup"} msg={msg} onSwitch={() => { setMsg(""); setPhase(phase === "setup" ? "login" : "setup"); }}
            onDone={(token, user, note) => { ss.set(token, user); if (note) setToast(note); void load(); }} />
        ) : !D ? (
          <div className="grid gap-3 sm:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="h-24 animate-pulse rounded-3xl bg-white/80" />)}</div>
        ) : (
          <Dash D={D} onPick={setSel} sel={sel} />
        )}
      </main>
      {D && sel && <DetailPanel D={D} id={sel} onClose={() => setSel(null)} onExpired={expired} toast={setToast} />}
      {toastMsg && <div role="status" className="pop fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-5 py-2.5 text-[15px] text-white shadow-lift">{toastMsg}</div>}
    </>
  );
}

/* ---------- 登入、第一次設定 ---------- */
function Login({ setup, msg, onSwitch, onDone }: { setup: boolean; msg: string; onSwitch: () => void; onDone: (token: string, user: string, note?: string) => void }) {
  const [f, setF] = useState({ code: "", user: "", pw: "", pw2: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (setup) {
      if (f.pw !== f.pw2) { setErr("兩次輸入的密碼不一樣"); return; }
      if (f.pw.length < 10) { setErr(ERR.ADMIN_PW_LEN); return; }
    }
    setBusy(true);
    try {
      if (setup) await arpc("kid_admin_setup", { p_code: f.code, p_user: f.user, p_pw: f.pw });
      const r = await arpc<{ ok: boolean; err?: string; token: string; username: string }>("kid_admin_login", { p_user: f.user, p_pw: f.pw });
      if (!r.ok) throw r;
      onDone(r.token, r.username, setup ? "後台帳號建立完成" : undefined);
    } catch (ex) { setErr(friendly(ex)); setBusy(false); }
  };
  const input = "h-12 w-full rounded-2xl border-2 border-line bg-white px-3.5 text-[16px] outline-none focus:border-brand";
  return (
    <div className="rise mx-auto mt-6 max-w-sm rounded-4xl bg-white p-6 shadow-card">
      <Pic h={112} src="/assets/stk-zhuanye.png" alt="估小泰：交給專業的來" className="mx-auto h-28 w-auto" />
      <h1 className="mt-2 text-center font-display text-[24px]">{setup ? "第一次設定後台帳號" : "後台登入"}</h1>
      {msg && <p className="mt-3 rounded-2xl bg-sun-50 px-3 py-2 text-[14px] text-sun-700">{msg}</p>}
      <form onSubmit={submit} className="mt-4 space-y-3">
        {setup && <label className="block"><span className="mb-1 block text-[14px] font-semibold">設定碼 <small className="font-normal text-ink-3">（只能用一次）</small></span><input value={f.code} onChange={set("code")} autoComplete="off" required placeholder="GUGU-XXXXX-XXXXX-XXXXX-XXXXX" className={input} /></label>}
        <label className="block"><span className="mb-1 block text-[14px] font-semibold">後台帳號 {setup && <small className="font-normal text-ink-3">（3 到 24 個字，英文數字為佳）</small>}</span><input value={f.user} onChange={set("user")} autoComplete="username" required className={input} /></label>
        <label className="block"><span className="mb-1 block text-[14px] font-semibold">密碼 {setup && <small className="font-normal text-ink-3">（至少 10 個字）</small>}</span><input value={f.pw} onChange={set("pw")} type="password" autoComplete={setup ? "new-password" : "current-password"} required className={input} /></label>
        {setup && <label className="block"><span className="mb-1 block text-[14px] font-semibold">再輸入一次密碼</span><input value={f.pw2} onChange={set("pw2")} type="password" autoComplete="new-password" required className={input} /></label>}
        {err && <p className="flex items-center gap-1.5 rounded-2xl bg-ng/10 px-3 py-2 text-[14px] font-semibold text-ng" role="alert"><WarningCircle size={18} weight="fill" />{err}</p>}
        <button disabled={busy} className="btn-3d flex h-12 w-full items-center justify-center gap-1.5 rounded-2xl bg-brand font-display text-[17px] text-white disabled:opacity-60"><Key size={18} weight="bold" />{busy ? "請稍等…" : setup ? "建立後台帳號" : "登入"}</button>
      </form>
      <button onClick={onSwitch} className="mx-auto mt-3 block rounded-xl px-2 py-1 text-[14px] font-semibold text-brand hover:bg-brand-50">{setup ? "已經有帳號，回登入" : "第一次使用？建立後台帳號"}</button>
      <p className="mt-3 text-center text-[13px] leading-relaxed text-ink-3">後台只有管理者可以進入。連續輸入錯誤 5 次會鎖定 10 分鐘；登入後 12 小時自動登出。</p>
    </div>
  );
}

/* ---------- 總覽 ---------- */
function Dash({ D, sel, onPick }: { D: Overview; sel: string | null; onPick: (id: string) => void }) {
  const A = D.accounts;
  const ok = A.reduce((s, a) => s + a.ok, 0), ng = A.reduce((s, a) => s + a.ng, 0), ev = A.reduce((s, a) => s + a.ev, 0);
  const now = new Date(D.now).getTime(), day = 864e5;
  const in7 = A.filter((a) => a.last && now - new Date(a.last).getTime() < 7 * day && (a.ev > 0 || a.xp > 0)).length;
  const todayStr = (() => { const d = new Date(D.now); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; })();
  const today = D.daily.find((d) => d.day === todayStr);
  const p = pct(ok, ng);
  const tiles = [
    { v: A.length, k: "帳號總數", s: `正式 ${A.filter((a) => !a.guest).length} · 訪客 ${A.filter((a) => a.guest).length}` },
    { v: A.filter((a) => a.ev > 0 || a.xp > 0 || a.cards > 2).length, k: "有實際遊玩的帳號", s: "其餘只開過首頁" },
    { v: in7, k: "近 7 天活躍", s: `今天 ${today?.players ?? 0} 人` },
    { v: ev.toLocaleString(), k: "答題與閱讀紀錄", s: `計分題 ${(ok + ng).toLocaleString()} 題` },
    { v: p === null ? "—" : p + "%", k: "整體正確率", s: `${ok} 對 / ${ng} 錯` },
    { v: CERTS.map((c) => A.filter((a) => (a.badges || []).includes(c.badge)).length).join(" / "), k: "取得認證人數", s: "初階 / 中階 / 進階" },
  ];
  return (
    <div className="space-y-4">
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {tiles.map((t) => (
          <li key={t.k} className="rounded-3xl bg-white p-4 shadow-card">
            <p className="num text-[26px] font-semibold leading-none">{t.v}</p>
            <p className="mt-1.5 text-[14px] font-semibold">{t.k}</p>
            <p className="text-[12px] text-ink-3">{t.s}</p>
          </li>
        ))}
      </ul>
      <Daily D={D} />
      <Accounts D={D} sel={sel} onPick={onPick} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Games D={D} />
        <Worlds D={D} />
      </div>
      <Wrong D={D} />
      <p className="text-center text-[13px] text-ink-3">資料時間：{fmt(D.now)} · 後台只讀取暱稱與遊玩紀錄，沒有任何個人資料。</p>
    </div>
  );
}

function Daily({ D }: { D: Overview }) {
  const m: Record<string, { day: string; players: number; ev: number; ok: number; ng: number; guest: number; named: number }> = {};
  D.daily.forEach((d) => { m[d.day] = { guest: 0, named: 0, ...d }; });
  D.newacc.forEach((d) => { m[d.day] = { ...(m[d.day] ?? { day: d.day, players: 0, ev: 0, ok: 0, ng: 0 }), guest: d.guest, named: d.named }; });
  const rows = Object.values(m).sort((a, b) => (a.day < b.day ? 1 : -1)).slice(0, 14);
  const maxEv = Math.max(1, ...rows.map((r) => r.ev));
  return (
    <Card title="每日狀況（近 14 天有資料的日子）">
      {!rows.length ? <p className="text-ink-3">還沒有資料。</p> : (
        <Scroll>
          <table className="w-full text-[14px]">
            <thead><tr><th className={TH}>日期</th><th className={TH}>活躍<span className="hidden sm:inline">帳號</span></th><th className={TH}>紀錄<span className="hidden sm:inline">數</span></th><th className={`${TH} hidden w-[30%] md:table-cell`}></th><th className={TH}>正確率</th><th className={TH}>新<span className="hidden sm:inline">正式帳號</span><span className="sm:hidden">正式</span></th><th className={TH}>新訪客</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.day}>
                  <td className={`${TD} num whitespace-nowrap`}><span className="hidden sm:inline">{r.day.slice(0, 5)}</span>{r.day.slice(5)}</td><td className={`${TD} num`}>{r.players}</td><td className={`${TD} num`}>{r.ev}</td>
                  <td className={`${TD} hidden md:table-cell`}><span className="mt-1.5 block h-2.5 rounded-full bg-sky" style={{ width: `${Math.max(2, (r.ev / maxEv) * 100)}%` }} /></td>
                  <td className={TD}><Pct ok={r.ok} ng={r.ng} /></td><td className={`${TD} num`}>{r.named || 0}</td><td className={`${TD} num`}>{r.guest || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      )}
    </Card>
  );
}

type SortKey = "nickname" | "guest" | "xp" | "tier" | "cert" | "nb" | "cards" | "missions" | "ev" | "acc" | "created" | "last";
const COLS: [SortKey, string, boolean?][] = [["nickname", "暱稱"], ["guest", "類型"], ["xp", "XP / 等級", true], ["tier", "階層"], ["cert", "認證"], ["nb", "徽章", true], ["cards", "知識卡", true], ["missions", "任務", true], ["ev", "紀錄", true], ["acc", "正確率"], ["created", "建立"], ["last", "最後活動"]];
function sortVal(a: Account, k: SortKey): number | string {
  if (k === "nb") return (a.badges || []).length;
  if (k === "acc") return pct(a.ok, a.ng) ?? -1;
  if (k === "cert") { const c = certOf(a.badges); return c ? CERTS.indexOf(c) + 1 : 0; }
  if (k === "tier") return TIERS.indexOf(a.tier);
  if (k === "created" || k === "last") return a[k] ? new Date(a[k]!).getTime() : 0;
  if (k === "guest") return a.guest ? 1 : 0;
  return a[k];
}

function Accounts({ D, sel, onPick }: { D: Overview; sel: string | null; onPick: (id: string) => void }) {
  const [type, setType] = useState("all");
  const [hideIdle, setHideIdle] = useState(true);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: "last", dir: -1 });
  const list = useMemo(() => {
    let L = D.accounts.slice();
    if (type === "named") L = L.filter((a) => !a.guest);
    if (type === "guest") L = L.filter((a) => a.guest);
    if (hideIdle) L = L.filter((a) => a.ev > 0 || a.xp > 0 || a.cards > 2 || !a.guest);
    if (q) L = L.filter((a) => a.nickname.toLowerCase().includes(q.toLowerCase()));
    L.sort((x, y) => { const a = sortVal(x, sort.k), b = sortVal(y, sort.k); return (a > b ? 1 : a < b ? -1 : 0) * sort.dir; });
    return L;
  }, [D, type, hideIdle, q, sort]);
  const clickSort = (k: SortKey) => setSort((s) => (s.k === k ? { k, dir: (s.dir * -1) as 1 | -1 } : { k, dir: k === "nickname" ? 1 : -1 }));
  const exportCSV = () => {
    const rows: (string | number)[][] = [["暱稱", "類型", "XP", "等級", "階層", "認證", "徽章數", "知識卡", "任務", "紀錄數", "答對", "答錯", "正確率%", "快速連點題數", "建立", "最後活動"]];
    list.forEach((a) => { const c = certOf(a.badges); rows.push([a.nickname, a.guest ? "訪客" : "正式", a.xp, levelOf(a.xp).name, TIER_NAMES[a.tier] || a.tier, c ? c.name : "", (a.badges || []).length, a.cards, a.missions, a.ev, a.ok, a.ng, pct(a.ok, a.ng) ?? "", a.fast, a.created ? new Date(a.created).toLocaleString("zh-TW") : "", a.last ? new Date(a.last).toLocaleString("zh-TW") : ""]); });
    csvDownload(`帳號總覽_${new Date().toISOString().slice(0, 10)}.csv`, rows);
  };
  const ctl = "h-10 rounded-xl border-2 border-line bg-white px-3 text-[14px] outline-none focus:border-brand";
  return (
    <Card title="帳號列表" right={<span className="num text-[14px] text-ink-3">顯示 {list.length} / {D.accounts.length}</span>}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <select value={type} onChange={(e) => setType(e.target.value)} className={ctl} aria-label="帳號類型">
          <option value="all">全部類型</option><option value="named">只看正式帳號</option><option value="guest">只看訪客</option>
        </select>
        <label className="flex h-10 items-center gap-2 rounded-xl bg-paper px-3 text-[14px]"><input type="checkbox" checked={hideIdle} onChange={(e) => setHideIdle(e.target.checked)} className="size-4 accent-[var(--color-brand)]" />隱藏只開過首頁的訪客</label>
        <label className={`${ctl} flex min-w-[10rem] flex-1 items-center gap-1.5 sm:flex-none`}><MagnifyingGlass size={16} className="text-ink-3" /><input value={q} onChange={(e) => setQ(e.target.value.trim())} type="search" placeholder="搜尋暱稱" className="min-w-0 flex-1 bg-transparent outline-none" /></label>
        <button onClick={exportCSV} className="pillow flex h-10 items-center gap-1 rounded-xl px-3 text-[14px] font-semibold text-ink-2"><DownloadSimple size={16} weight="bold" />匯出 CSV</button>
        {/* 手機：排序用選單（表格欄位太多，改成卡片） */}
        <select value={`${sort.k}:${sort.dir}`} onChange={(e) => { const [k, d] = e.target.value.split(":"); setSort({ k: k as SortKey, dir: Number(d) as 1 | -1 }); }} className={`${ctl} md:hidden`} aria-label="排序">
          <option value="last:-1">最近活動</option><option value="xp:-1">XP 高到低</option><option value="acc:-1">正確率高到低</option><option value="acc:1">正確率低到高</option><option value="ev:-1">紀錄多到少</option><option value="created:-1">最新建立</option><option value="nickname:1">暱稱</option>
        </select>
      </div>

      {/* 電腦：可排序表格 */}
      <div className="hidden md:block">
        <Scroll>
          <table className="w-full min-w-[980px] text-[14px]">
            <thead><tr>{COLS.map(([k, label, num]) => (
              <th key={k} className={`${TH} ${num ? "text-right" : ""}`} aria-sort={sort.k === k ? (sort.dir > 0 ? "ascending" : "descending") : undefined}>
                <button onClick={() => clickSort(k)} className="inline-flex items-center gap-0.5 hover:text-ink">{label}{sort.k === k && (sort.dir > 0 ? <CaretUp size={12} weight="bold" /> : <CaretDown size={12} weight="bold" />)}</button>
              </th>
            ))}</tr></thead>
            <tbody>
              {list.map((a) => {
                const lv = levelOf(a.xp), c = certOf(a.badges);
                return (
                  <tr key={a.id} onClick={() => onPick(a.id)} className={`cursor-pointer hover:bg-brand-50/60 ${sel === a.id ? "bg-brand-50" : ""}`}>
                    <td className={TD}><button className="text-left font-semibold hover:text-brand" onClick={(e) => { e.stopPropagation(); onPick(a.id); }}>{a.nickname}</button>{a.fast >= 5 && <> <Tag tone="warn"><Lightning size={11} weight="fill" />{a.fast}</Tag></>}</td>
                    <td className={TD}><Tag tone={a.guest ? "guest" : "named"}>{a.guest ? "訪客" : "正式"}</Tag></td>
                    <td className={`${TD} text-right`}><span className="num">{a.xp.toLocaleString()}</span><br /><span className="text-[12px] text-ink-3">{lv.name}</span></td>
                    <td className={TD}>{TIER_NAMES[a.tier] || a.tier}</td>
                    <td className={TD}>{c ? <Tag tone="cert">{c.name}</Tag> : <span className="text-ink-3">—</span>}</td>
                    <td className={`${TD} num text-right`}>{(a.badges || []).length}</td>
                    <td className={`${TD} num text-right`}>{a.cards}</td>
                    <td className={`${TD} num text-right`}>{a.missions}</td>
                    <td className={`${TD} num text-right`}>{a.ev}</td>
                    <td className={TD}><Pct ok={a.ok} ng={a.ng} /></td>
                    <td className={`${TD} num whitespace-nowrap`}>{fmt(a.created)}</td>
                    <td className={`${TD} num whitespace-nowrap`}>{fmt(a.last)}</td>
                  </tr>
                );
              })}
              {!list.length && <tr><td colSpan={COLS.length} className={`${TD} text-ink-3`}>沒有符合條件的帳號</td></tr>}
            </tbody>
          </table>
        </Scroll>
      </div>

      {/* 手機：卡片 */}
      <ul className="space-y-2 md:hidden">
        {list.slice(0, 200).map((a) => {
          const lv = levelOf(a.xp), c = certOf(a.badges);
          return (
            <li key={a.id}>
              <button onClick={() => onPick(a.id)} className={`w-full rounded-2xl border-2 p-3 text-left ${sel === a.id ? "border-brand bg-brand-50" : "border-line bg-white"}`}>
                <span className="flex flex-wrap items-center gap-1.5"><b className="text-[16px]">{a.nickname}</b><Tag tone={a.guest ? "guest" : "named"}>{a.guest ? "訪客" : "正式"}</Tag>{c && <Tag tone="cert">{c.name}</Tag>}{a.fast >= 5 && <Tag tone="warn"><Lightning size={11} weight="fill" />{a.fast}</Tag>}</span>
                <span className="mt-1 flex flex-wrap gap-x-3 text-[13px] text-ink-2"><span className="num">{a.xp} XP</span><span>{lv.name}</span><span>{TIER_NAMES[a.tier]}</span><span className="num">紀錄 {a.ev}</span><Pct ok={a.ok} ng={a.ng} /></span>
                <span className="num mt-0.5 block text-[12px] text-ink-3">最後活動 {fmt(a.last)}</span>
              </button>
            </li>
          );
        })}
        {!list.length && <li className="text-ink-3">沒有符合條件的帳號</li>}
      </ul>
      <p className="mt-3 text-[13px] leading-relaxed text-ink-3">點任一個帳號可看錯題、各遊戲正確率與時間軸。<Lightning size={12} weight="fill" className="inline text-ng" /> 表示有多題在 1.5 秒內連續作答，可能是亂點，正確率僅供參考。</p>
    </Card>
  );
}

function Games({ D }: { D: Overview }) {
  const rows = D.games.filter((g) => SCORED.includes(g.game)).sort((a, b) => SCORED.indexOf(a.game) - SCORED.indexOf(b.game) || TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier));
  const cards = D.games.filter((g) => g.game === "card").reduce((s, g) => s + g.n, 0);
  return (
    <Card title="各遊戲正確率">
      {!rows.length ? <p className="text-ink-3">還沒有資料。</p> : (
        <Scroll>
          <table className="w-full min-w-[420px] text-[14px]">
            <thead><tr><th className={TH}>遊戲</th><th className={TH}>階層</th><th className={`${TH} text-right`}>題數</th><th className={`${TH} text-right`}>人數</th><th className={TH}>正確率</th></tr></thead>
            <tbody>{rows.map((g) => <tr key={g.game + g.tier}><td className={TD}>{gameName(g.game)}</td><td className={TD}>{TIER_NAMES[g.tier] || g.tier}</td><td className={`${TD} num text-right`}>{g.ok + g.ng}</td><td className={`${TD} num text-right`}>{g.players}</td><td className={TD}><Pct ok={g.ok} ng={g.ng} /></td></tr>)}</tbody>
          </table>
        </Scroll>
      )}
      <p className="mt-2 text-[13px] text-ink-3">另有知識卡閱讀紀錄 {cards.toLocaleString()} 筆。</p>
    </Card>
  );
}

function Worlds({ D }: { D: Overview }) {
  const rows = WORLDS.map((w) => { const d = D.worlds.find((x) => x.world === w.id) ?? { ok: 0, ng: 0 }; return { w, ...d }; }).filter((r) => r.ok + r.ng > 0);
  return (
    <Card title="各主題正確率">
      {!rows.length ? <p className="text-ink-3">還沒有帶主題標籤的作答（快問快答等題目才會標註主題）。</p> : (
        <table className="w-full text-[14px]">
          <thead><tr><th className={TH}>主題</th><th className={`${TH} text-right`}>題數</th><th className={TH}>正確率</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.w.id}><td className={TD}>{plain(r.w.name)}</td><td className={`${TD} num text-right`}>{r.ok + r.ng}</td><td className={TD}><Pct ok={r.ok} ng={r.ng} /></td></tr>)}</tbody>
        </table>
      )}
    </Card>
  );
}

function Wrong({ D }: { D: Overview }) {
  return (
    <Card title="最多人答錯的題目（快問快答、真假快答、任務）">
      {!D.wrong.length ? <p className="text-ink-3">目前沒有答錯紀錄。</p> : (
        <Scroll>
          <table className="w-full min-w-[720px] text-[14px]">
            <thead><tr><th className={TH}>遊戲</th><th className={TH}>階層</th><th className={TH}>題目</th><th className={TH}>正解</th><th className={`${TH} text-right`}>答錯</th><th className={`${TH} text-right`}>作答</th><th className={`${TH} text-right`}>人數</th></tr></thead>
            <tbody>{D.wrong.slice(0, 40).map((w, i) => (
              <tr key={i}><td className={`${TD} whitespace-nowrap`}>{gameName(w.game)}</td><td className={TD}>{TIER_NAMES[w.tier] || w.tier}</td><td className={`${TD} min-w-[16rem]`}>{w.question}</td><td className={TD}>{w.correct}</td><td className={`${TD} num text-right font-semibold text-ng`}>{w.ng}</td><td className={`${TD} num text-right`}>{w.n}</td><td className={`${TD} num text-right`}>{w.players}</td></tr>
            ))}</tbody>
          </table>
        </Scroll>
      )}
    </Card>
  );
}

/* ---------- 單一帳號（右側面板；手機全螢幕） ---------- */
function DetailPanel({ D, id, onClose, onExpired, toast }: { D: Overview; id: string; onClose: () => void; onExpired: () => void; toast: (m: string) => void }) {
  const a = D.accounts.find((x) => x.id === id);
  const [det, setDet] = useState<Detail | null>(null);
  const [err, setErr] = useState("");
  const [pw, setPw] = useState("");
  useEffect(() => {
    let alive = true;
    setDet(null); setErr("");
    arpc<Detail>("kid_admin_events", { p_token: ss.get(ATOK), p_account: id, p_limit: 2000 })
      .then((r) => { if (alive) setDet(r); })
      .catch((ex) => { if (!alive) return; if (String((ex as Error).message).includes("BAD_ADMIN")) onExpired(); else setErr(friendly(ex)); });
    return () => { alive = false; };
  }, [id, onExpired]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [onClose]);
  if (!a) return null;

  const E = det?.events ?? [], P = det?.progress ?? {};
  const sc = E.filter((e) => SCORED.includes(e.game) && typeof e.ok === "boolean");
  const byGame = Object.values(sc.reduce<Record<string, { game: string; tier: string; ok: number; ng: number }>>((m, e) => {
    const k = e.game + "|" + tierOfEv(e);
    m[k] ??= { game: e.game, tier: tierOfEv(e), ok: 0, ng: 0 };
    m[k][e.ok ? "ok" : "ng"]++;
    return m;
  }, {})).sort((x, y) => SCORED.indexOf(x.game) - SCORED.indexOf(y.game));
  const wrong = E.filter((e) => e.ok === false);
  const asc = [...sc].sort((x, y) => +new Date(x.ts) - +new Date(y.ts));
  let fast = 0;
  for (let i = 1; i < asc.length; i++) if (+new Date(asc[i].ts) - +new Date(asc[i - 1].ts) < 1500) fast++;
  const lv = levelOf(a.xp), c = certOf(a.badges);
  const best = ([["練習最佳", P.quizBest, "/10"], ["挑戰最佳", P.chalBest, "/15"], ["真假快答", P.tfBest, " 題"], ["比價連勝", P.priceStreakBest, ""], ["找鄰居", P.compCorrect, " 題"], ["猜價 3 星", P.est3, " 次"]] as const).filter((b) => b[1] != null);

  const exportCSV = () => {
    const rows: (string | number)[][] = [["時間", "遊戲", "階層", "主題", "題目", "作答", "正解", "結果", "作答秒數", "其他"]];
    E.forEach((e) => rows.push([new Date(e.ts).toLocaleString("zh-TW"), gameName(e.game), TIER_NAMES[tierOfEv(e)] || tierOfEv(e), e.world ? plain(WORLDS.find((w) => w.id === e.world)?.name ?? e.world) : "", e.question || "", e.chosen || "", e.correct || "", e.ok === true ? "對" : e.ok === false ? "錯" : "", e.extra?.ms != null ? (Number(e.extra.ms) / 1000).toFixed(1) : "", e.extra ? JSON.stringify(e.extra) : ""]));
    csvDownload(`答題紀錄_${a.nickname}_${new Date().toISOString().slice(0, 10)}.csv`, rows);
  };
  const resetPw = async () => {
    if (pw.length < 6) { toast(ERR.PW_LEN); return; }
    try { await arpc("kid_admin_reset_pw", { p_token: ss.get(ATOK), p_account: a.id, p_pw: pw }); setPw(""); toast("密碼已重設，請把新密碼告訴孩子"); }
    catch (ex) { if (String((ex as Error).message).includes("BAD_ADMIN")) onExpired(); else toast(friendly(ex)); }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-label={`${a.nickname} 的紀錄`}>
      <button className="absolute inset-0 bg-ink/30" aria-label="關閉" onClick={onClose} />
      <div className="sheet-in relative flex h-full w-full max-w-3xl flex-col bg-[#f7f3ea] shadow-lift">
        <div className="flex items-start gap-3 border-b border-line bg-white px-4 py-3">
          <div className="min-w-0 flex-1">
            <h2 className="flex flex-wrap items-center gap-1.5 font-display text-[21px]">{a.nickname}<Tag tone={a.guest ? "guest" : "named"}>{a.guest ? "訪客" : "正式"}</Tag>{c && <Tag tone="cert">{c.name}</Tag>}</h2>
            <p className="mt-0.5 text-[13px] text-ink-2">{lv.name} · <span className="num">{a.xp.toLocaleString()} XP</span> · {TIER_NAMES[a.tier]} · 徽章 {(a.badges || []).length}/{BADGES.length} · 知識卡 {a.cards}/{CARDS.length} · 任務 {a.missions}/{MISSIONS.length}</p>
            <p className="num text-[12px] text-ink-3">建立 {fmt(a.created)} · 最後活動 {fmt(a.last)}</p>
          </div>
          <button onClick={onClose} className="pillow grid size-10 shrink-0 place-items-center rounded-xl" aria-label="關閉"><X size={18} weight="bold" /></button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {err ? <p className="rounded-2xl bg-ng/10 p-3 text-ng">{err}</p> : !det ? (
            <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-3xl bg-white/80" />)}</div>
          ) : (
            <>
              {best.length > 0 && <p className="text-[14px] text-ink-2">初階最佳紀錄：{best.map((b) => `${b[0]} ${b[1]}${b[2]}`).join(" · ")}</p>}
              {fast >= 5 && <p className="rounded-2xl bg-sun-50 p-3 text-[14px] leading-relaxed text-sun-700"><Lightning size={15} weight="fill" className="inline" /> 有 <b>{fast}</b> 題是在前一題之後 1.5 秒內作答，可能是快速亂點（常見於想刷過關卡時）。這些題目的對錯不代表真實理解程度。</p>}
              <div className="grid gap-4 md:grid-cols-2">
                <Card title="各遊戲正確率">
                  {byGame.length ? (
                    <table className="w-full text-[14px]"><thead><tr><th className={TH}>遊戲</th><th className={TH}>階層</th><th className={TH}>正確率</th></tr></thead>
                      <tbody>{byGame.map((g) => <tr key={g.game + g.tier}><td className={TD}>{gameName(g.game)}</td><td className={TD}>{TIER_NAMES[g.tier]}</td><td className={TD}><Pct ok={g.ok} ng={g.ng} /></td></tr>)}</tbody></table>
                  ) : <p className="text-[14px] text-ink-3">還沒有計分題紀錄。</p>}
                </Card>
                <Card title="管理">
                  <button onClick={exportCSV} className="pillow flex h-10 items-center gap-1 rounded-xl px-3 text-[14px] font-semibold text-ink-2"><DownloadSimple size={16} weight="bold" />匯出這個帳號的紀錄 CSV</button>
                  {a.guest ? <p className="mt-3 text-[14px] text-ink-3">訪客帳號沒有密碼，孩子可在網站的「我的」頁自行設定暱稱與密碼。</p> : (
                    <div className="mt-3">
                      <div className="flex gap-2">
                        <input value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="off" placeholder="新密碼（至少 6 字）" aria-label="新密碼" className="h-10 min-w-0 flex-1 rounded-xl border-2 border-line bg-white px-3 text-[14px] outline-none focus:border-brand" />
                        <button onClick={resetPw} className="h-10 shrink-0 rounded-xl bg-brand px-3 text-[14px] font-semibold text-white">重設密碼</button>
                      </div>
                      <p className="mt-1.5 text-[13px] text-ink-3">孩子忘記密碼時使用。重設後請把新密碼告訴他。</p>
                    </div>
                  )}
                </Card>
              </div>
              <Card title={`答錯的題目（${wrong.length}）`}>
                {wrong.length ? (<>
                  <ul className="max-h-[420px] space-y-2 overflow-y-auto md:hidden">
                    {wrong.slice(0, 300).map((e, i) => (
                      <li key={i} className="rounded-2xl bg-paper p-3 text-[14px]">
                        <p className="num text-[12px] text-ink-3">{fmtS(e.ts)} · {gameName(e.game)}</p>
                        <p className="mt-0.5 leading-relaxed">{e.question}</p>
                        <p className="mt-1 flex flex-wrap gap-x-3 text-[13px]"><span className="text-ng">他選：{e.chosen || "—"}</span><span className="text-ok">正解：{e.correct || "—"}</span></p>
                      </li>
                    ))}
                  </ul>
                  <div className="hidden md:block"><Scroll max>
                    <table className="w-full min-w-[560px] text-[14px]"><thead className="sticky top-0 bg-white"><tr><th className={TH}>時間</th><th className={TH}>遊戲</th><th className={TH}>題目</th><th className={TH}>他選</th><th className={TH}>正解</th></tr></thead>
                      <tbody>{wrong.slice(0, 300).map((e, i) => <tr key={i}><td className={`${TD} num whitespace-nowrap`}>{fmtS(e.ts)}</td><td className={`${TD} whitespace-nowrap`}>{gameName(e.game)}</td><td className={TD}>{e.question}</td><td className={`${TD} text-ng`}>{e.chosen}</td><td className={`${TD} text-ok`}>{e.correct}</td></tr>)}</tbody></table>
                  </Scroll></div>
                </>) : <p className="text-[14px] text-ink-3">沒有答錯紀錄。</p>}
              </Card>
              <Card title={`最近紀錄（${E.length}）`}>
                {E.length ? (<>
                  <ul className="max-h-[420px] divide-y divide-line overflow-y-auto md:hidden">
                    {E.slice(0, 400).map((e, i) => (
                      <li key={i} className="py-2 text-[14px]">
                        <p className="num flex flex-wrap gap-x-2 text-[12px] text-ink-3"><span>{fmtS(e.ts)}</span><span>{gameName(e.game)} · {TIER_NAMES[tierOfEv(e)]}</span>{e.extra?.ms != null && <span>{(Number(e.extra.ms) / 1000).toFixed(1)} 秒</span>}</p>
                        <p className="leading-relaxed">{e.ok === true ? <b className="text-ok">對 </b> : e.ok === false ? <b className="text-ng">錯 </b> : null}{(e.question || "").slice(0, 90)}{e.chosen ? ` → ${e.chosen}` : ""}{e.extra?.stars != null ? ` ${"★".repeat(Number(e.extra.stars))}` : ""}{e.extra?.score != null ? ` ${e.extra.score}/${e.extra.n}` : ""}</p>
                      </li>
                    ))}
                  </ul>
                  <div className="hidden md:block"><Scroll max>
                    <table className="w-full min-w-[620px] text-[14px]"><thead className="sticky top-0 bg-white"><tr><th className={TH}>時間</th><th className={TH}>遊戲</th><th className={TH}>階層</th><th className={TH}>內容</th><th className={TH}>結果</th><th className={`${TH} text-right`}>秒數</th></tr></thead>
                      <tbody>{E.slice(0, 400).map((e, i) => (
                        <tr key={i}>
                          <td className={`${TD} num whitespace-nowrap`}>{fmtS(e.ts)}</td><td className={`${TD} whitespace-nowrap`}>{gameName(e.game)}</td><td className={TD}>{TIER_NAMES[tierOfEv(e)]}</td>
                          <td className={TD}>{(e.question || "").slice(0, 90)}{e.chosen ? ` → ${e.chosen}` : ""}</td>
                          <td className={`${TD} whitespace-nowrap`}>{e.ok === true ? <span className="text-ok">對</span> : e.ok === false ? <span className="text-ng">錯</span> : ""}{e.extra?.stars != null ? ` ${"★".repeat(Number(e.extra.stars))}` : ""}{e.extra?.score != null ? ` ${e.extra.score}/${e.extra.n}` : ""}</td>
                          <td className={`${TD} num text-right`}>{e.extra?.ms != null ? (Number(e.extra.ms) / 1000).toFixed(1) : ""}</td>
                        </tr>
                      ))}</tbody></table>
                  </Scroll></div>
                </>) : <p className="text-[14px] text-ink-3">這個帳號還沒有逐題紀錄。</p>}
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
