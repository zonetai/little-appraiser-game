"use client";
/* 我的：名字與等級、雲端帳號（訪客升級／登入／註冊／登出）、紀錄與證書入口、重新開始。
   帳號流程照舊版 cloud.js，改成直接在頁面上操作（不跳視窗）。 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowClockwise, Baby, CaretRight, CheckCircle, Certificate, ChalkboardTeacher, CloudArrowUp, CloudCheck,
  CloudSlash, CloudWarning, Info, NotePencil, Notebook, SignOut, Trash, UserCircle, WarningCircle,
} from "@phosphor-icons/react";
import { CARDS, BADGES, MISSIONS } from "@/lib/content";
import { feedback, levelOf, levelProgress, toggleSound, toggleZhuyin, update, useGame, useHydrated } from "@/lib/game/store";
import { cloudClaim, cloudPull, cloudSignIn, cloudSignOut, cloudSignUp, resetProgress, useCloud, type CloudStatus } from "@/lib/game/cloud";
import { sfx } from "@/lib/game/sfx";
import { HUE, type Hue } from "@/lib/ui/hue";
import { iconFor } from "@/lib/ui/icons";
import { MyOwlPic } from "@/components/owl/MyOwl";
import { OwlPicker } from "@/components/owl/OwlPicker";

export default function Me() {
  return (
    <div className="space-y-6">
      <h1 className="rise px-1 font-display text-[30px]">我的</h1>
      <Profile />
      <OwlPicker />
      <Account />
      <Settings />
      <Shortcuts />
      <Reset />
    </div>
  );
}

/* ---------- 名字、等級、小統計 ---------- */
function Profile() {
  const S = useGame();
  const ready = useHydrated();
  const [name, setName] = useState("");
  useEffect(() => { if (ready) setName(S.name || ""); }, [ready, S.name]);
  const save = () => { const v = name.trim().slice(0, 12); if (v !== (S.name || "")) { update((s) => { s.name = v; }); sfx.click(); } };
  const L = levelOf(ready ? S.xp : 0);
  const I = iconFor(L.lv.ico);
  const pct = Math.round(levelProgress(ready ? S.xp : 0) * 100);
  const stats = [
    { k: "XP", v: ready ? S.xp.toLocaleString() : "0", hue: "sun" as Hue },
    { k: "知識卡", v: `${ready ? S.read.length : 0}/${CARDS.length}`, hue: "sky" as Hue },
    { k: "徽章", v: `${ready ? S.badges.length : 0}/${BADGES.length}`, hue: "grape" as Hue },
    { k: "任務", v: `${ready ? Object.keys(S.missions || {}).length : 0}/${MISSIONS.length}`, hue: "coral" as Hue },
  ];
  return (
    <section className="rise rounded-4xl bg-gradient-to-b from-white to-[#f4fbff] p-5 shadow-card" aria-label="我的資料">
      <div className="flex items-center gap-4">
        <a href="#myowl-h" className="w-20 shrink-0" aria-label="去選我的小泰"><MyOwlPic w={80} full className="bob block w-full" /></a>
        <div className="min-w-0 flex-1">
          <label htmlFor="my-name" className="text-[14px] text-ink-3">我的名字（會印在證書上）</label>
          <div className="mt-1 flex items-center gap-2 rounded-2xl border-2 border-line bg-white px-3 focus-within:border-brand">
            <NotePencil size={20} className="shrink-0 text-ink-3" />
            <input id="my-name" value={name} maxLength={12} onChange={(e) => setName(e.target.value)} onBlur={save}
              onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
              placeholder="輸入名字" className="h-12 min-w-0 flex-1 bg-transparent font-display text-[20px] outline-none placeholder:font-sans placeholder:text-[16px] placeholder:text-ink-3" />
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-3 rounded-3xl bg-gold-50 p-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gold text-ink shadow-[0_3px_0_var(--color-gold-700)]"><I size={26} weight="fill" /></span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[19px]">{L.lv.name}</p>
          <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-white" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="升級進度">
            <div className="h-full rounded-full bg-gold transition-[width] duration-700" style={{ width: `${Math.max(4, pct)}%` }} />
          </div>
          <p className="mt-1 text-[13px] text-ink-2">{L.next ? <>再 <b className="num">{(L.next.xp - (ready ? S.xp : 0)).toLocaleString()}</b> XP 變成「{L.next.name}」</> : "已經是最高等級了"}</p>
        </div>
      </div>
      <ul className="mt-3 grid grid-cols-4 gap-2">
        {stats.map((s) => (
          <li key={s.k} className={`rounded-2xl px-1 py-2.5 text-center ${HUE[s.hue].soft}`}>
            <p className={`num text-[17px] font-semibold ${HUE[s.hue].ink}`}>{s.v}</p>
            <p className="text-[12px] text-ink-2">{s.k}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- 雲端帳號 ---------- */
const ST: Record<CloudStatus, { label: string; Icon: typeof CloudCheck; cls: string }> = {
  off: { label: "沒有連上雲端", Icon: CloudSlash, cls: "text-ink-3" },
  syncing: { label: "同步中…", Icon: CloudArrowUp, cls: "text-sky-700" },
  ok: { label: "已同步", Icon: CloudCheck, cls: "text-ok" },
  err: { label: "同步失敗", Icon: CloudWarning, cls: "text-ng" },
  offline: { label: "離線", Icon: CloudSlash, cls: "text-ink-3" },
};

function Account() {
  const { user, status, msg } = useCloud();
  const ready = useHydrated();
  const [mode, setMode] = useState<"claim" | "login" | "signup">("login");
  useEffect(() => { setMode(user?.guest ? "claim" : "login"); }, [user?.guest]);
  const st = ST[status];

  if (!ready) return <div className="h-40 animate-pulse rounded-4xl bg-white/70" aria-hidden />;
  return (
    <section className="rise rounded-4xl bg-white p-5 shadow-card" style={{ animationDelay: "60ms" }} aria-labelledby="acct-h">
      <div className="flex items-start gap-3">
        <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ${user && !user.guest ? "bg-brand text-white" : "bg-brand-50 text-brand"}`}><UserCircle size={28} weight="fill" /></span>
        <div className="min-w-0 flex-1">
          <h2 id="acct-h" className="font-display text-[21px] leading-tight">
            {user ? (user.guest ? <>訪客 <span className="num">{user.nickname.replace(/^訪客-/, "")}</span></> : user.nickname) : "還沒登入"}
          </h2>
          <p className={`mt-0.5 flex items-center gap-1 text-[14px] ${st.cls}`} title={msg}><st.Icon size={17} weight="fill" />{user ? st.label : "進度只存在這台裝置"}</p>
        </div>
        {user && (
          <button onClick={() => { sfx.click(); void cloudPull(); }} disabled={status === "syncing"} className="pillow flex h-10 items-center gap-1 rounded-xl px-3 text-[14px] font-semibold text-ink-2 disabled:opacity-50">
            <ArrowClockwise size={16} weight="bold" className={status === "syncing" ? "animate-spin" : ""} />同步
          </button>
        )}
      </div>

      {user && !user.guest ? (
        <SignedIn />
      ) : (
        <>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
            {user?.guest && mode === "claim"
              ? <>進度已經自動存到雲端，但只有這台裝置認得你。<b className="text-ink">設定暱稱和密碼</b>之後，換電腦、平板或手機都能接著玩。</>
              : "用暱稱和密碼登入，XP、徽章和任務進度就會存到雲端，換裝置也能接著玩。不需要 email。"}
          </p>
          {!(user?.guest && mode === "claim") && (
            <div className="mt-4 grid grid-cols-2 gap-1 rounded-2xl bg-paper p-1" role="tablist">
              {(["login", "signup"] as const).map((m) => (
                <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
                  className={`h-11 rounded-xl text-[15px] font-semibold ${mode === m ? "bg-white text-ink shadow-card" : "text-ink-3"}`}>{m === "login" ? "登入" : "建立新帳號"}</button>
              ))}
            </div>
          )}
          <AuthForm key={mode} mode={user?.guest && mode === "claim" ? "claim" : mode === "claim" ? "login" : mode} />
          <p className="mt-3 text-center text-[13px] text-ink-3">
            {user?.guest
              ? mode === "claim"
                ? <button onClick={() => setMode("login")} className="font-semibold text-brand underline-offset-2 hover:underline">我已經有帳號了，改用登入</button>
                : <button onClick={() => setMode("claim")} className="font-semibold text-brand underline-offset-2 hover:underline">回到訪客設定</button>
              : "登入後，這台裝置上的進度會和雲端合併，不會不見。"}
          </p>
          {user?.guest && mode !== "claim" && <p className="mt-1 text-center text-[13px] text-ink-3">用已有帳號登入後，這台裝置上的進度會合併到那個帳號。</p>}
        </>
      )}
    </section>
  );
}

function AuthForm({ mode }: { mode: "claim" | "login" | "signup" }) {
  const [nick, setNick] = useState("");
  const [pw, setPw] = useState("");
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const nickRef = useRef<HTMLInputElement>(null);
  const isNew = mode !== "login";
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(""); setBusy(true);
    try {
      if (mode === "claim") {
        await cloudClaim(nick, pw);
        feedback({ kind: "confetti", n: 120 });
        feedback({ kind: "celebrate", sticker: "ganxie", title: `歡迎，${nick.trim()}`, msg: "帳號建立完成，以後換裝置也能接著玩" });
      } else if (mode === "signup") await cloudSignUp(nick, pw);
      else await cloudSignIn(nick, pw);
      sfx.ok();
    } catch (x) {
      setErr((x as Error).message); sfx.bad(); nickRef.current?.focus();
    } finally { setBusy(false); }
  };
  const label = mode === "claim" ? "設定暱稱與密碼" : mode === "signup" ? "建立帳號並登入" : "登入";
  return (
    <form onSubmit={submit} className="mt-4 space-y-3">
      <Field label="暱稱" hint="2–12 個字，可以用中文">
        <input ref={nickRef} value={nick} onChange={(e) => setNick(e.target.value)} maxLength={12} required autoComplete="username" placeholder="例如：小明"
          className="h-12 w-full rounded-2xl border-2 border-line bg-white px-3.5 text-[17px] outline-none focus:border-brand" />
      </Field>
      <Field label="密碼" hint="至少 6 個字">
        <input value={pw} onChange={(e) => setPw(e.target.value)} type="password" minLength={isNew ? 6 : undefined} required autoComplete={isNew ? "new-password" : "current-password"} placeholder="••••••"
          className="h-12 w-full rounded-2xl border-2 border-line bg-white px-3.5 text-[17px] outline-none focus:border-brand" />
      </Field>
      {isNew && (
        <label className="flex items-start gap-2.5 rounded-2xl bg-sun-50 p-3 text-[14px] leading-relaxed text-ink-2">
          <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} required className="mt-0.5 size-5 shrink-0 accent-[var(--color-brand)]" />
          我記住暱稱和密碼了（忘記的話要請老師幫忙重設）
        </label>
      )}
      {err && <p className="flex items-center gap-1.5 rounded-2xl bg-ng/10 px-3 py-2 text-[14px] font-semibold text-ng" role="alert"><WarningCircle size={18} weight="fill" />{err}</p>}
      <button type="submit" disabled={busy}
        className={`btn-3d h-13 w-full rounded-2xl font-display text-[18px] text-white disabled:opacity-60 ${isNew ? "bg-ok" : "bg-brand"}`}
        style={{ "--edge": isNew ? "#23804a" : "var(--color-brand-700)" } as React.CSSProperties}>
        {busy ? "請稍等…" : label}
      </button>
    </form>
  );
}

function Field({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[15px] font-semibold">{label} <small className="font-normal text-ink-3">（{hint}）</small></span>
      {children}
    </label>
  );
}

function SignedIn() {
  const [busy, setBusy] = useState(false);
  const out = async (clear: boolean) => { setBusy(true); try { await cloudSignOut(clear); } finally { setBusy(false); } };
  return (
    <>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-2">進度會自動同步到雲端。在別台電腦、平板或手機用同樣的暱稱和密碼登入，就能接著玩。</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button disabled={busy} onClick={() => out(false)} className="pillow flex h-12 items-center justify-center gap-1.5 rounded-2xl text-[15px] font-semibold text-ink-2 disabled:opacity-50">
          <SignOut size={18} weight="bold" />登出（保留這台的進度）
        </button>
        <button disabled={busy} onClick={() => out(true)} className="pillow flex h-12 items-center justify-center gap-1.5 rounded-2xl text-[15px] font-semibold text-ng disabled:opacity-50">
          <Trash size={18} weight="bold" />登出並清除這台的進度
        </button>
      </div>
      <p className="mt-2 text-[13px] leading-relaxed text-ink-3">在學校共用電腦時，請選「登出並清除」，下一位同學才不會接到你的進度。</p>
    </>
  );
}

/* ---------- 設定：音效、注音 ---------- */
function Settings() {
  const S = useGame();
  const ready = useHydrated();
  const rows = [
    { id: "sound", label: "音效", desc: "答對、蓋章、升級的聲音", on: !ready || S.sound, flip: toggleSound },
    { id: "zhuyin", label: "注音", desc: "估小泰說的話旁邊加上注音", on: !ready || S.zhuyin !== false, flip: () => { sfx.click(); toggleZhuyin(); } },
  ];
  return (
    <section className="rise rounded-4xl bg-white p-5 shadow-card" style={{ animationDelay: "80ms" }} aria-labelledby="set-h">
      <h2 id="set-h" className="font-display text-[21px]">設定</h2>
      <ul className="mt-2 divide-y-2 divide-dashed divide-ink/20">
        {rows.map((r) => (
          <li key={r.id} className="flex items-center gap-3 py-3">
            <span className="min-w-0 flex-1">
              <span className="block font-display text-[18px]">{r.label}</span>
              <span className={`block text-[14px] text-ink-3 ${r.id === "zhuyin" ? "zhuyin" : ""}`}>{r.desc}</span>
            </span>
            <button type="button" role="switch" aria-checked={r.on} aria-label={r.label} onClick={r.flip}
              className={`relative h-9 w-16 shrink-0 rounded-full border-[3px] border-ink transition-colors ${r.on ? "bg-ok" : "bg-[#e4e8eb]"}`}>
              <span className={`absolute top-[2px] size-6 rounded-full border-[3px] border-ink bg-white transition-[left] ${r.on ? "left-[30px]" : "left-[2px]"}`} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- 入口 ---------- */
function Shortcuts() {
  const items = [
    { href: "/me/records", label: "答題紀錄", desc: "正確率、錯題、匯出 CSV", Icon: Notebook, hue: "sky" as Hue },
    { href: "/me/cert", label: "我的證書", desc: "可以列印", Icon: Certificate, hue: "sun" as Hue },
    { href: "/teacher", label: "給老師與家長", desc: "教學目標與使用方式", Icon: ChalkboardTeacher, hue: "leaf" as Hue },
    { href: "/kids", label: "幼兒園版", desc: "不用識字，全程語音", Icon: Baby, hue: "coral" as Hue },
    { href: "/about", label: "關於本站", desc: "製作說明、授權、隱私", Icon: Info, hue: "grape" as Hue },
  ];
  return (
    <nav aria-label="更多">
      <ul className="grid gap-3 sm:grid-cols-2">
        {items.map(({ href, label, desc, Icon, hue }, i) => (
          <li key={href} className="rise" style={{ animationDelay: `${100 + i * 40}ms` }}>
            <Link href={href} className="pillow flex items-center gap-3 rounded-[24px] p-3">
              <span className={`btn-3d grid size-12 shrink-0 place-items-center rounded-2xl ${HUE[hue].solid}`} style={{ "--edge": HUE[hue].edge } as React.CSSProperties}><Icon size={26} weight="fill" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-[18px]">{label}</span>
                <span className="block text-[14px] text-ink-3">{desc}</span>
              </span>
              <CaretRight size={20} weight="bold" className="text-ink-3" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/* ---------- 重新開始：按兩次才會清除（舊版 resetAll） ---------- */
function Reset() {
  const { user } = useCloud();
  const [armed, setArmed] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 4000); return () => clearTimeout(t); }, [armed]);
  const click = async () => {
    if (!armed) { setArmed(true); sfx.bad(); return; }
    setArmed(false);
    await resetProgress();
    setDone(true); sfx.click();
    feedback({ kind: "toast", msg: user ? "已重新開始（雲端進度也一起清除）" : "已重新開始", tone: "info" });
    setTimeout(() => setDone(false), 2500);
  };
  return (
    <section className="pt-2 text-center">
      <button onClick={click} className={`inline-flex h-12 items-center gap-1.5 rounded-2xl px-5 text-[15px] font-semibold transition-colors ${armed ? "bg-ng text-white" : "text-ink-3 hover:bg-white"}`}>
        {done ? <><CheckCircle size={18} weight="fill" />已重新開始</> : armed ? <><WarningCircle size={18} weight="fill" />再按一次就會清除所有進度</> : <><ArrowClockwise size={18} weight="bold" />重新開始（清除所有進度）</>}
      </button>
      {armed && <p className="mt-1 text-[13px] text-ink-3">XP、徽章、讀過的卡片都會歸零{user ? "，雲端也一起清除" : ""}。</p>}
    </section>
  );
}
