"use client";
/* 管理後台（照舊版 admin.html / admin.js）：登入、第一次設定、總覽、帳號列表、單一帳號紀錄、重設密碼、匯出 CSV。
   資料都透過 /api/rpc/kid_admin_*（lib/server/admin.mjs）。token 存 sessionStorage，關掉分頁就登出。 */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowClockwise, CaretDown, CaretUp, DownloadSimple, MagnifyingGlass, X,
} from "@phosphor-icons/react";
import { BADGES, CARDS, CERTS, LEVELS, MISSIONS, WORLDS, plain } from "@/lib/content";
import { gameName } from "@/lib/game/names";
import { Dashboard, Panel, SECTIONS, TH, TD, TIER_NAMES, btn, certOf, csvDownload, pct, type Account, type Overview } from "./Dashboard";

const API = "/api/rpc/";
const ATOK = "kid-admin-token", AUSER = "kid-admin-user";
const SCORED = ["quiz", "tf", "price", "estimate", "comp", "city", "mission", "calc"];
const TIERS = ["basic", "mid", "adv"];
const ERR: Record<string, string> = {
  NO_DB: "雲端資料庫還沒設定好", TOO_MANY: "嘗試太多次，請稍後再試", BAD_ADMIN_LOGIN: "帳號或密碼不對", ADMIN_LOCKED: "錯誤太多次，請 10 分鐘後再試",
  BAD_ADMIN: "登入已過期，請重新登入", SETUP_DONE: "後台帳號已經設定過了，請直接登入", BAD_CODE: "設定碼不對", USER_LEN: "帳號要 3 到 24 個字",
  ADMIN_PW_LEN: "密碼至少 10 個字", PW_LEN: "新密碼至少 6 個字", NO_ACCOUNT: "找不到這個帳號（訪客帳號不能重設密碼）",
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
const levelOf = (xp: number) => { let L = LEVELS[0]; LEVELS.forEach((l) => { if (xp >= l.xp) L = l; }); return L; };
const tierOfEv = (e: Ev) => String(e.extra?.tier ?? "basic");
function Pct({ ok, ng }: { ok: number; ng: number }) {
  const p = pct(ok, ng);
  if (p === null) return <span className="text-[#6e7781]">—</span>;
  return <span className="num whitespace-nowrap tabular-nums">{p}%<span className="ml-1 hidden text-[12px] text-[#6e7781] sm:inline">{ok}/{ok + ng}</span></span>;
}
/* 標籤：灰字細框；只有「亂按」用紅字 */
const Tag = ({ children, tone }: { children: React.ReactNode; tone: "plain" | "warn" }) => (
  <span className={`inline-flex items-center whitespace-nowrap rounded border px-1.5 text-[12px] leading-[18px] ${tone === "warn" ? "border-[#ffcecb] text-[#cf222e]" : "border-[#d0d7de] text-[#57606a]"}`}>{children}</span>
);
const Card = ({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) => <Panel title={title} right={right}>{children}</Panel>;
/* 寬表格：外框可左右捲動（頁面本身不會橫向捲動）。不再有限高的內層捲動區：滾輪一律捲整頁 */
const Scroll = ({ children }: { children: React.ReactNode }) => <div className="overflow-x-auto">{children}</div>;

export default function Admin() {
  const [phase, setPhase] = useState<"boot" | "login" | "setup" | "dash">("boot");
  const [msg, setMsg] = useState("");
  const [D, setD] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [toastMsg, setToast] = useState("");
  const [days, setDays] = useState(30);
  useEffect(() => { if (!toastMsg) return; const t = setTimeout(() => setToast(""), 2600); return () => clearTimeout(t); }, [toastMsg]);

  const expired = useCallback(() => { ss.set(""); setD(null); setSel(null); setMsg(ERR.BAD_ADMIN); setPhase("login"); }, []);
  const load = useCallback(async (d = days) => {
    if (!ss.get(ATOK)) { setPhase("login"); return; }
    setPhase("dash"); setLoading(true);
    try { setD(await arpc<Overview>("kid_admin_overview", { p_token: ss.get(ATOK), p_days: d })); }
    catch (ex) { if (String((ex as Error).message).includes("BAD_ADMIN")) expired(); else setToast(friendly(ex)); }
    finally { setLoading(false); }
  }, [expired, days]);
  useEffect(() => { void load(); }, [load]);

  const logout = async () => { try { await arpc("kid_admin_logout", { p_token: ss.get(ATOK) }); } catch {} ss.set(""); setD(null); setSel(null); setMsg(""); setPhase("login"); };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#e1e4e8] bg-white">
        <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-2 px-4 sm:gap-3">
          <img src="/assets/gxt-head.png" alt="" className="size-7" />
          <span className="whitespace-nowrap text-[15px] font-semibold"><span className="max-[400px]:hidden">小小估價師 </span><span className="font-normal text-[#57606a]">後台</span></span>
          {phase === "dash" && (
            <div className="ml-auto flex min-w-0 items-center gap-3">
              <div role="radiogroup" aria-label="期間" className="flex h-8 overflow-hidden rounded-md border border-[#d0d7de] text-[13px]">
                {([[7, "7 天"], [30, "30 天"], [90, "90 天"], [0, "全部"]] as const).map(([d, l]) => (
                  <button key={d} role="radio" aria-checked={days === d} onClick={() => setDays(d)}
                    className={`whitespace-nowrap border-l border-[#d0d7de] px-2 first:border-l-0 sm:px-2.5 ${days === d ? "bg-[#1176ad] font-medium text-white" : "bg-white text-[#1f2328] hover:bg-[#f6f8fa]"}`}>{l}</button>
                ))}
              </div>
              {D && (
                <button onClick={() => void load()} disabled={loading} title="重新整理" className="hidden items-center gap-1 whitespace-nowrap text-[12px] text-[#6e7781] hover:text-[#1f2328] disabled:opacity-60 sm:inline-flex">
                  <ArrowClockwise size={12} className={loading ? "animate-spin" : ""} />{loading ? "更新中…" : `更新於 ${p2(new Date(D.now).getHours())}:${p2(new Date(D.now).getMinutes())}`}
                </button>
              )}
              <span className="hidden text-[12px] text-[#6e7781] lg:inline">{ss.get(AUSER)}</span>
              <button onClick={logout} className="whitespace-nowrap text-[12px] text-[#6e7781] hover:text-[#1f2328] hover:underline">登出</button>
            </div>
          )}
        </div>
      </header>
      {phase === "dash" && D && (
        /* 手機、平板：區塊導覽是頁首下面一列可左右滑的文字連結 */
        <nav aria-label="區塊" className="sticky top-14 z-20 border-b border-[#e1e4e8] bg-[#f6f7f9]/95 backdrop-blur lg:hidden">
          <ul className="mx-auto flex max-w-[1240px] gap-1 overflow-x-auto whitespace-nowrap px-3 py-1.5 text-[13px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {SECTIONS.map(([id, label]) => <li key={id}><a href={`#${id}`} className="block rounded-md px-2 py-1 text-[#57606a] hover:bg-[#eaeef2] hover:text-[#1f2328]">{label}</a></li>)}
          </ul>
        </nav>
      )}
      <div className={`mx-auto max-w-[1240px] px-4 pb-16 pt-5 ${phase === "dash" && D ? "lg:grid lg:grid-cols-[148px_minmax(0,1fr)] lg:gap-6" : ""}`}>
        {phase === "dash" && D && (
          <nav aria-label="區塊" className="hidden lg:block">
            <ul className="sticky top-[76px] space-y-0.5 text-[13px]">
              {SECTIONS.map(([id, label]) => <li key={id}><a href={`#${id}`} className="block rounded-md px-2.5 py-1.5 text-[#57606a] hover:bg-[#eaeef2] hover:text-[#1f2328]">{label}</a></li>)}
            </ul>
          </nav>
        )}
        <main className="min-w-0">
          {phase === "boot" ? null : phase === "login" || phase === "setup" ? (
            <Login setup={phase === "setup"} msg={msg} onSwitch={() => { setMsg(""); setPhase(phase === "setup" ? "login" : "setup"); }}
              onDone={(token, user, note) => { ss.set(token, user); if (note) setToast(note); void load(); }} />
          ) : !D ? (
            <div className="grid gap-4 sm:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="h-24 animate-pulse rounded-lg border border-[#e1e4e8] bg-white" />)}</div>
          ) : (
            <div className={loading ? "opacity-60 transition-opacity" : ""}>
              <Dashboard D={D} days={days} accountsSlot={<Accounts D={D} sel={sel} onPick={setSel} />} />
            </div>
          )}
        </main>
      </div>
      {D && sel && <DetailPanel D={D} id={sel} onClose={() => setSel(null)} onExpired={expired} toast={setToast} />}
      {toastMsg && <div role="status" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-md bg-[#1f2328] px-4 py-2 text-[14px] text-white shadow-md">{toastMsg}</div>}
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
  const input = "h-10 w-full rounded-md border border-[#d0d7de] bg-white px-3 text-[15px] outline-none focus:border-[#1176ad] focus:ring-2 focus:ring-[#1176ad]/20";
  const lab = "mb-1 block text-[13px] font-medium";
  return (
    <div className="mx-auto mt-10 max-w-sm rounded-lg border border-[#e1e4e8] bg-white p-6">
      <h1 className="text-[18px] font-semibold">{setup ? "設定後台帳號" : "登入後台"}</h1>
      {msg && <p className="mt-3 rounded-md border border-[#d4a72c66] bg-[#fff8c5] px-3 py-2 text-[13px] text-[#6c5000]">{msg}</p>}
      <form onSubmit={submit} className="mt-4 space-y-3">
        {setup && <div><label htmlFor="setup-code" className={lab}>設定碼 <span className="font-normal text-[#6e7781]">（只能用一次）</span></label><input id="setup-code" name="setup-code" value={f.code} onChange={set("code")} autoComplete="off" required placeholder="GUGU-XXXXX-XXXXX-XXXXX-XXXXX" className={input} /></div>}
        <div><label htmlFor="username" className={lab}>帳號 {setup && <span className="font-normal text-[#6e7781]">（3 到 24 個字）</span>}</label><input id="username" name="username" value={f.user} onChange={set("user")} autoComplete="username" required className={input} /></div>
        <div><label htmlFor="password" className={lab}>密碼 {setup && <span className="font-normal text-[#6e7781]">（至少 10 個字）</span>}</label><input id="password" name="password" value={f.pw} onChange={set("pw")} type="password" autoComplete={setup ? "new-password" : "current-password"} required className={input} /></div>
        {setup && <div><label htmlFor="password2" className={lab}>再輸入一次密碼</label><input id="password2" name="password2" value={f.pw2} onChange={set("pw2")} type="password" autoComplete="new-password" required className={input} /></div>}
        {err && <p className="rounded-md border border-[#ffcecb] bg-[#ffebe9] px-3 py-2 text-[13px] text-[#cf222e]" role="alert">{err}</p>}
        <button disabled={busy} className="h-10 w-full rounded-md bg-[#1176ad] text-[14px] font-medium text-white hover:bg-[#0e5f8c] disabled:opacity-60">{busy ? "請稍等…" : setup ? "建立帳號" : "登入"}</button>
      </form>
      <button onClick={onSwitch} className="mt-3 text-[13px] text-[#1176ad] hover:underline">{setup ? "已有帳號，返回登入" : "第一次使用：建立後台帳號"}</button>
      <p className="mt-4 border-t border-[#eef0f2] pt-3 text-[12px] leading-relaxed text-[#6e7781]">連續輸入錯誤 5 次鎖定 10 分鐘；登入 12 小時後自動登出。</p>
    </div>
  );
}

/* ---------- 玩家列表 ---------- */
type SortKey = "nickname" | "guest" | "xp" | "tier" | "cert" | "nb" | "days" | "missions" | "ev" | "acc" | "created" | "last";
const COLS: [SortKey, string, boolean?][] = [["nickname", "暱稱"], ["guest", "類型"], ["xp", "XP / 等級", true], ["tier", "難度"], ["cert", "證書"], ["nb", "徽章", true], ["days", "天數", true], ["missions", "任務", true], ["ev", "紀錄", true], ["acc", "答對率", true], ["created", "建立"], ["last", "最後活動"]];
function sortVal(a: Account, k: SortKey): number | string {
  if (k === "nb") return (a.badges || []).length;
  if (k === "acc") return pct(a.ok, a.ng) ?? -1;
  if (k === "cert") { const c = certOf(a.badges); return c ? CERTS.indexOf(c) + 1 : 0; }
  if (k === "tier") return TIERS.indexOf(a.tier);
  if (k === "days") return a.days;
  if (k === "created" || k === "last") return a[k] ? new Date(a[k]!).getTime() : 0;
  if (k === "guest") return a.guest ? 1 : 0;
  return a[k];
}

function Accounts({ D, sel, onPick }: { D: Overview; sel: string | null; onPick: (id: string) => void }) {
  const [type, setType] = useState("all");
  const [hideIdle, setHideIdle] = useState(true);
  const [inPeriod, setInPeriod] = useState(false);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: "last", dir: -1 });
  const list = useMemo(() => {
    let L = D.accounts.slice();
    if (type === "named") L = L.filter((a) => !a.guest);
    if (type === "guest") L = L.filter((a) => a.guest);
    if (hideIdle) L = L.filter((a) => a.ev > 0 || a.xp > 0 || a.cards > 2 || !a.guest);
    if (inPeriod) L = L.filter((a) => a.ev_p > 0);
    if (q) L = L.filter((a) => a.nickname.toLowerCase().includes(q.toLowerCase()));
    L.sort((x, y) => { const a = sortVal(x, sort.k), b = sortVal(y, sort.k); return (a > b ? 1 : a < b ? -1 : 0) * sort.dir; });
    return L;
  }, [D, type, hideIdle, inPeriod, q, sort]);
  const clickSort = (k: SortKey) => setSort((s) => (s.k === k ? { k, dir: (s.dir * -1) as 1 | -1 } : { k, dir: k === "nickname" ? 1 : -1 }));
  const exportCSV = () => {
    const rows: (string | number)[][] = [["暱稱", "類型", "XP", "等級", "難度", "證書", "徽章數", "知識卡", "任務", "玩幾天", "紀錄數", "答對", "答錯", "答對率%", "可能亂按的題數", "建立", "最後活動"]];
    list.forEach((a) => { const c = certOf(a.badges); rows.push([a.nickname, a.guest ? "訪客" : "正式", a.xp, levelOf(a.xp).name, TIER_NAMES[a.tier] || a.tier, c ? c.name : "", (a.badges || []).length, a.cards, a.missions, a.days, a.ev, a.ok, a.ng, pct(a.ok, a.ng) ?? "", a.fast, a.created ? new Date(a.created).toLocaleString("zh-TW") : "", a.last ? new Date(a.last).toLocaleString("zh-TW") : ""]); });
    csvDownload(`帳號總覽_${new Date().toISOString().slice(0, 10)}.csv`, rows);
  };
  const ctl = "h-8 rounded-md border border-[#d0d7de] bg-white px-2.5 text-[13px] outline-none focus:border-[#1176ad]";
  return (
    <Card title="玩家名單" right={<span className="num text-[12px] text-[#6e7781]">{list.length} / {D.accounts.length}</span>}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <select value={type} onChange={(e) => setType(e.target.value)} className={ctl} aria-label="帳號類型">
          <option value="all">全部類型</option><option value="named">只看正式帳號</option><option value="guest">只看訪客</option>
        </select>
        <label className="flex h-8 items-center gap-1.5 text-[13px]"><input type="checkbox" checked={hideIdle} onChange={(e) => setHideIdle(e.target.checked)} className="size-3.5 accent-[#1176ad]" />隱藏未遊玩的訪客</label>
        <label className="flex h-8 items-center gap-1.5 text-[13px]"><input type="checkbox" checked={inPeriod} onChange={(e) => setInPeriod(e.target.checked)} className="size-3.5 accent-[#1176ad]" />只看本期有玩</label>
        <label className={`${ctl} flex min-w-[10rem] flex-1 items-center gap-1.5 sm:flex-none`}><MagnifyingGlass size={14} className="text-[#6e7781]" /><input value={q} onChange={(e) => setQ(e.target.value.trim())} type="search" placeholder="搜尋暱稱" className="min-w-0 flex-1 bg-transparent outline-none" /></label>
        <button onClick={exportCSV} className={btn}><DownloadSimple size={14} />匯出 CSV</button>
        {/* 手機：排序用選單（表格欄位太多，改成卡片） */}
        <select value={`${sort.k}:${sort.dir}`} onChange={(e) => { const [k, d] = e.target.value.split(":"); setSort({ k: k as SortKey, dir: Number(d) as 1 | -1 }); }} className={`${ctl} lg:hidden`} aria-label="排序">
          <option value="last:-1">最近活動</option><option value="days:-1">玩最多天</option><option value="xp:-1">XP 高到低</option><option value="acc:-1">正確率高到低</option><option value="acc:1">正確率低到高</option><option value="ev:-1">紀錄多到少</option><option value="created:-1">最新建立</option><option value="nickname:1">暱稱</option>
        </select>
      </div>

      {/* 電腦：可排序表格 */}
      <div className="hidden lg:block">
        <Scroll>
          <table className="w-full text-[13px]">
            <thead><tr>{COLS.map(([k, label, num]) => (
              <th key={k} className={`${TH} ${num ? "text-right" : ""}`} aria-sort={sort.k === k ? (sort.dir > 0 ? "ascending" : "descending") : undefined}>
                <button onClick={() => clickSort(k)} className="inline-flex items-center gap-0.5 hover:text-[#1f2328]">{label}{sort.k === k && (sort.dir > 0 ? <CaretUp size={12} weight="bold" /> : <CaretDown size={12} weight="bold" />)}</button>
              </th>
            ))}</tr></thead>
            <tbody>
              {list.map((a) => {
                const lv = levelOf(a.xp), c = certOf(a.badges);
                return (
                  <tr key={a.id} onClick={() => onPick(a.id)} className={`cursor-pointer hover:bg-[#f6f8fa] ${sel === a.id ? "bg-[#ddf4ff]" : ""}`}>
                    <td className={TD}><button className="text-left font-medium hover:text-[#1176ad] hover:underline" onClick={(e) => { e.stopPropagation(); onPick(a.id); }}>{a.nickname}</button>{a.fast >= 5 && <> <Tag tone="warn">亂按 {a.fast}</Tag></>}</td>
                    <td className={`${TD} text-[#57606a]`}>{a.guest ? "訪客" : "正式"}</td>
                    <td className={`${TD} text-right`}><span className="num">{a.xp.toLocaleString()}</span><br /><span className="text-[12px] text-[#6e7781]">{lv.name}</span></td>
                    <td className={TD}>{TIER_NAMES[a.tier] || a.tier}</td>
                    <td className={TD}>{c ? c.name : <span className="text-[#6e7781]">—</span>}</td>
                    <td className={`${TD} num text-right`}>{(a.badges || []).length}</td>
                    <td className={`${TD} num text-right`}>{a.days}</td>
                    <td className={`${TD} num text-right`}>{a.missions}</td>
                    <td className={`${TD} num text-right`}>{a.ev}</td>
                    <td className={`${TD} text-right`}><Pct ok={a.ok} ng={a.ng} /></td>
                    <td className={`${TD} num whitespace-nowrap`}>{fmt(a.created)}</td>
                    <td className={`${TD} num whitespace-nowrap`}>{fmt(a.last)}</td>
                  </tr>
                );
              })}
              {!list.length && <tr><td colSpan={COLS.length} className={`${TD} text-[#6e7781]`}>沒有符合條件的帳號</td></tr>}
            </tbody>
          </table>
        </Scroll>
      </div>

      {/* 手機：卡片 */}
      <ul className="-mx-4 divide-y divide-[#eef0f2] border-y border-[#eef0f2] lg:hidden">
        {list.slice(0, 200).map((a) => {
          const lv = levelOf(a.xp), c = certOf(a.badges);
          return (
            <li key={a.id}>
              <button onClick={() => onPick(a.id)} className={`w-full px-4 py-2.5 text-left hover:bg-[#f6f8fa] ${sel === a.id ? "bg-[#ddf4ff]" : ""}`}>
                <span className="flex flex-wrap items-center gap-1.5 text-[14px]"><b className="font-medium">{a.nickname}</b><Tag tone="plain">{a.guest ? "訪客" : "正式"}</Tag>{c && <Tag tone="plain">{c.name}</Tag>}{a.fast >= 5 && <Tag tone="warn">亂按 {a.fast}</Tag>}<span className="num ml-auto text-[12px] text-[#6e7781]">{fmt(a.last)}</span></span>
                <span className="num mt-0.5 flex flex-wrap gap-x-3 text-[12px] text-[#57606a]"><span>{a.xp} XP · {lv.name}</span><span>{TIER_NAMES[a.tier]}</span><span>{a.days} 天</span><span>紀錄 {a.ev}</span><span>答對 <Pct ok={a.ok} ng={a.ng} /></span></span>
              </button>
            </li>
          );
        })}
        {!list.length && <li className="px-4 py-3 text-[#6e7781]">沒有符合條件的帳號</li>}
      </ul>
      <p className="mt-3 text-[12px] leading-relaxed text-[#6e7781]">點帳號看錯題、各遊戲答對率與紀錄。「亂按 N」：有 N 題在前一題之後 1.5 秒內作答，答對率僅供參考。</p>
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
      <button className="absolute inset-0 bg-[#1f2328]/30" aria-label="關閉" onClick={onClose} />
      <div className="relative flex h-full w-full max-w-3xl flex-col border-l border-[#d0d7de] bg-[#f6f7f9]">
        <div className="flex items-start gap-3 border-b border-[#e1e4e8] bg-white px-4 py-3">
          <div className="min-w-0 flex-1">
            <h2 className="flex flex-wrap items-center gap-1.5 text-[17px] font-semibold">{a.nickname}<Tag tone="plain">{a.guest ? "訪客" : "正式"}</Tag>{c && <Tag tone="plain">{c.name}</Tag>}</h2>
            <p className="mt-0.5 text-[13px] text-[#57606a]">{lv.name} · <span className="num">{a.xp.toLocaleString()} XP</span> · {TIER_NAMES[a.tier]} · 徽章 {(a.badges || []).length}/{BADGES.length} · 知識卡 {a.cards}/{CARDS.length} · 任務 {a.missions}/{MISSIONS.length}</p>
            <p className="num text-[12px] text-[#6e7781]">建立 {fmt(a.created)} · 最後活動 {fmt(a.last)}</p>
          </div>
          <button onClick={onClose} className={`${btn} size-9 shrink-0 justify-center px-0`} aria-label="關閉"><X size={16} /></button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {err ? <p className="rounded-md border border-[#ffcecb] bg-[#ffebe9] p-3 text-[13px] text-[#cf222e]">{err}</p> : !det ? (
            <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-lg border border-[#e1e4e8] bg-white" />)}</div>
          ) : (
            <>
              {best.length > 0 && <p className="text-[13px] text-[#57606a]">初階最佳紀錄：{best.map((b) => `${b[0]} ${b[1]}${b[2]}`).join(" · ")}</p>}
              {fast >= 5 && <p className="rounded-md border border-[#d4a72c66] bg-[#fff8c5] px-3 py-2 text-[13px] leading-relaxed text-[#6c5000]">{fast} 題在前一題之後 1.5 秒內作答，可能是快速亂按；這些題目的對錯僅供參考。</p>}
              <div className="grid gap-4 md:grid-cols-2">
                <Card title="各遊戲答對率">
                  {byGame.length ? (
                    <table className="w-full text-[13px]"><thead><tr><th className={TH}>遊戲</th><th className={TH}>難度</th><th className={`${TH} text-right`}>答對率</th></tr></thead>
                      <tbody>{byGame.map((g) => <tr key={g.game + g.tier}><td className={TD}>{gameName(g.game)}</td><td className={TD}>{TIER_NAMES[g.tier]}</td><td className={`${TD} text-right`}><Pct ok={g.ok} ng={g.ng} /></td></tr>)}</tbody></table>
                  ) : <p className="text-[13px] text-[#6e7781]">尚無計分紀錄。</p>}
                </Card>
                <Card title="管理">
                  <button onClick={exportCSV} className={btn}><DownloadSimple size={14} />匯出紀錄 CSV</button>
                  {a.guest ? <p className="mt-3 text-[13px] text-[#6e7781]">訪客帳號沒有密碼；玩家可在「我的」頁自行設定。</p> : (
                    <div className="mt-3">
                      <div className="flex gap-2">
                        <input value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="off" placeholder="新密碼（至少 6 字）" aria-label="新密碼" className="h-8 min-w-0 flex-1 rounded-md border border-[#d0d7de] bg-white px-2.5 text-[13px] outline-none focus:border-[#1176ad]" />
                        <button onClick={resetPw} className="h-8 shrink-0 rounded-md bg-[#1176ad] px-3 text-[13px] font-medium text-white hover:bg-[#0e5f8c]">重設密碼</button>
                      </div>
                      <p className="mt-1.5 text-[12px] text-[#6e7781]">玩家忘記密碼時使用，重設後告知新密碼。</p>
                    </div>
                  )}
                </Card>
              </div>
              <Card title="答錯的題目" right={<span className="num text-[12px] text-[#6e7781]">{wrong.length}</span>}>
                {wrong.length ? (<>
                  <ul className="space-y-2 md:hidden">
                    {wrong.slice(0, 300).map((e, i) => (
                      <li key={i} className="border-b border-[#eef0f2] pb-2 text-[13px]">
                        <p className="num text-[12px] text-[#6e7781]">{fmtS(e.ts)} · {gameName(e.game)}</p>
                        <p className="mt-0.5 leading-relaxed">{e.question}</p>
                        <p className="mt-1 flex flex-wrap gap-x-3 text-[13px]"><span className="text-[#cf222e]">選：{e.chosen || "—"}</span><span className="text-[#57606a]">正解：{e.correct || "—"}</span></p>
                      </li>
                    ))}
                  </ul>
                  <div className="hidden md:block"><Scroll>
                    <table className="w-full min-w-[560px] text-[13px]"><thead><tr><th className={TH}>時間</th><th className={TH}>遊戲</th><th className={TH}>題目</th><th className={TH}>選</th><th className={TH}>正解</th></tr></thead>
                      <tbody>{wrong.slice(0, 300).map((e, i) => <tr key={i}><td className={`${TD} num whitespace-nowrap`}>{fmtS(e.ts)}</td><td className={`${TD} whitespace-nowrap`}>{gameName(e.game)}</td><td className={TD}>{e.question}</td><td className={`${TD} text-[#cf222e]`}>{e.chosen}</td><td className={TD}>{e.correct}</td></tr>)}</tbody></table>
                  </Scroll></div>
                </>) : <p className="text-[13px] text-[#6e7781]">沒有答錯紀錄。</p>}
              </Card>
              <Card title="最近紀錄" right={<span className="num text-[12px] text-[#6e7781]">{E.length}</span>}>
                {E.length ? (<>
                  <ul className="divide-y divide-[#eef0f2] md:hidden">
                    {E.slice(0, 400).map((e, i) => (
                      <li key={i} className="py-2 text-[13px]">
                        <p className="num flex flex-wrap gap-x-2 text-[12px] text-[#6e7781]"><span>{fmtS(e.ts)}</span><span>{gameName(e.game)} · {TIER_NAMES[tierOfEv(e)]}</span>{e.extra?.ms != null && <span>{(Number(e.extra.ms) / 1000).toFixed(1)} 秒</span>}</p>
                        <p className="leading-relaxed">{e.ok === true ? <span className="text-[#1a7f37]">對 </span> : e.ok === false ? <span className="text-[#cf222e]">錯 </span> : null}{(e.question || "").slice(0, 90)}{e.chosen ? ` → ${e.chosen}` : ""}{e.extra?.stars != null ? ` ${"★".repeat(Number(e.extra.stars))}` : ""}{e.extra?.score != null ? ` ${e.extra.score}/${e.extra.n}` : ""}</p>
                      </li>
                    ))}
                  </ul>
                  <div className="hidden md:block"><Scroll>
                    <table className="w-full min-w-[620px] text-[13px]"><thead><tr><th className={TH}>時間</th><th className={TH}>遊戲</th><th className={TH}>階層</th><th className={TH}>內容</th><th className={TH}>結果</th><th className={`${TH} text-right`}>秒數</th></tr></thead>
                      <tbody>{E.slice(0, 400).map((e, i) => (
                        <tr key={i}>
                          <td className={`${TD} num whitespace-nowrap`}>{fmtS(e.ts)}</td><td className={`${TD} whitespace-nowrap`}>{gameName(e.game)}</td><td className={TD}>{TIER_NAMES[tierOfEv(e)]}</td>
                          <td className={TD}>{(e.question || "").slice(0, 90)}{e.chosen ? ` → ${e.chosen}` : ""}</td>
                          <td className={`${TD} whitespace-nowrap`}>{e.ok === true ? <span className="text-[#1a7f37]">對</span> : e.ok === false ? <span className="text-[#cf222e]">錯</span> : ""}{e.extra?.stars != null ? ` ${"★".repeat(Number(e.extra.stars))}` : ""}{e.extra?.score != null ? ` ${e.extra.score}/${e.extra.n}` : ""}</td>
                          <td className={`${TD} num text-right`}>{e.extra?.ms != null ? (Number(e.extra.ms) / 1000).toFixed(1) : ""}</td>
                        </tr>
                      ))}</tbody></table>
                  </Scroll></div>
                </>) : <p className="text-[13px] text-[#6e7781]">尚無逐題紀錄。</p>}
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
