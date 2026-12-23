"use client";
/* 快問快答：練習（10 題不計時）、挑戰（15 題計時、連擊加分）、錯題本（答錯過的題目再練一次）、
   約朋友對戰（同一組 10 題，網址帶著題組代碼和分數，朋友打開就是同一組題目）。規則與計分照舊版 app.js＋tiers.js。 */
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Brain, CheckCircle, Copy, Fire, Lightning, NotebookIcon, ShareNetwork, Sword, Timer } from "@phosphor-icons/react";
import { EASY, tooHardForBasic } from "@/lib/content/easy";
import { QUIZ, WORLDS, leadEmoji, plain, tierInfo, type QuizQ, type TierId } from "@/lib/content";
import { addXP, checkBadges, getState, logEvent, readLog, tierOf, toast, tstat, update, useGame, useHydrated, xpMult } from "@/lib/game/store";
import { sfx } from "@/lib/game/sfx";
import { seeded, shuffle, shuffleOpts } from "@/lib/game/util";
import { burstFrom } from "@/lib/ui/fx";
import { worldHue } from "@/lib/ui/hue";
import { ContentIcon } from "@/lib/ui/icons";
import { NG_FACES, OK_FACES, pick } from "@/lib/ui/mascot";
import { Dots, Explain, GameHeader, LockBar, ModeTile, NextBar, Option, ResultScreen, cheer, starsFor, useReadLock } from "@/components/game/ui";
import { Pic } from "@/components/Pic";

type Mode = "practice" | "challenge" | "review" | "duel";
type Duel = { seed: number; tier: TierId; them?: { name: string; score: number } };
type Run = {
  mode: Mode; world: string; tier: TierId; qs: QuizQ[]; i: number; score: number; combo: number; maxCombo: number;
  chosen: number | null; results: (boolean | null)[]; face: string; gain: number; duel?: Duel;
};
const timed = (m: Mode) => m === "challenge" || m === "duel";
const MODE_NAME: Record<Mode, string> = { practice: "練習模式", challenge: "挑戰模式", review: "錯題本", duel: "約朋友對戰" };

/* 同一個代碼 → 同一組題目、同樣的選項順序 */
function seededPick(a: readonly QuizQ[], n: number, seed: number) {
  const r = seeded(seed);
  return shuffle(a, r).slice(0, n).map((q) => shuffleOpts(q, r));
}
/* 錯題本：每題看最後一次的作答，最後一次答錯的就還在本子裡 */
function wrongQs(): QuizQ[] {
  const last = new Map<string, boolean>();
  for (const e of readLog()) if (e.game === "quiz" && e.question) last.set(e.question, !!e.ok);
  const wrong = new Set([...last].filter(([, ok]) => !ok).map(([q]) => q));
  return ALL_Q.filter((q) => wrong.has(q.q));
}
const TIERS_OK: TierId[] = ["basic", "mid", "adv"];
let loggedOpen = 0;   // 開發模式的 effect 會跑兩次：同一個對戰連結只記一次
function readDuelFromUrl(): Duel | null {
  if (typeof window === "undefined") return null;
  const u = new URLSearchParams(location.search);
  const seed = Number(u.get("duel"));
  if (!seed) return null;
  const t = (TIERS_OK.includes(u.get("t") as TierId) ? u.get("t") : "basic") as TierId;
  const sc = u.get("s");
  return { seed, tier: t, them: sc != null ? { name: (u.get("n") || "朋友").slice(0, 12), score: Math.max(0, Math.min(10, Number(sc) || 0)) } : undefined };
}

const LV = ["", "基礎", "基礎", "中階", "進階"];
/* 題庫：原本的題目＋初階生活題（lib/content/easy.ts）。初階只放 lv1、而且沒有專業名詞的題目；
   原本標 lv1 但有公設比、容積率這類名詞的，移到中階 */
const ALL_Q: QuizQ[] = [...QUIZ, ...EASY];
const pool = (t: TierId) => t === "basic" ? ALL_Q.filter((q) => q.lv === 1 && !tooHardForBasic(q))
  : t === "mid" ? ALL_Q.filter((q) => q.lv === 2 || q.lv === 3 || (q.lv === 1 && tooHardForBasic(q)))
  : ALL_Q.filter((q) => q.lv >= 3);
const secs = (t: TierId) => ({ basic: 20, mid: 15, adv: 10 })[t];

export default function Quiz() {
  const [run, setRun] = useState<Run | null>(null);
  const [done, setDone] = useState<Run | null>(null);
  const [invite, setInvite] = useState<Duel | null>(null);
  useEffect(() => {
    const d = readDuelFromUrl();
    setInvite(d);
    /* 後台「有分享出去嗎？」：有人打開對戰連結（fresh＝這台裝置之前沒玩過，算是被連結帶進來的新玩家） */
    if (d && loggedOpen !== d.seed) { loggedOpen = d.seed; const S0 = getState(); logEvent({ game: "duel_open", question: "打開對戰連結", extra: { seed: d.seed, fresh: !S0.plays && !S0.xp } }); }
  }, []);

  const start = useCallback((mode: Mode, world = "all", duel?: Duel) => {
    let tier = tierOf();
    let qs: QuizQ[];
    if (mode === "review") qs = shuffle(wrongQs()).slice(0, 10).map((q) => shuffleOpts(q));
    else if (mode === "duel") {
      const d = duel ?? { seed: Math.floor(Math.random() * 2 ** 31) + 1, tier };
      if (!duel) logEvent({ game: "duel_create", question: "建立對戰", extra: { seed: d.seed } });
      duel = d; tier = d.tier;
      qs = seededPick(pool(tier), 10, d.seed);
    } else {
      let p = pool(tier);
      if (mode !== "challenge" && world !== "all") { const p2 = p.filter((q) => q.w === world); if (p2.length >= 4) p = p2; }
      qs = shuffle(p).slice(0, mode === "challenge" ? 15 : Math.min(10, p.length)).map((q) => shuffleOpts(q));
    }
    if (!qs.length) return;
    sfx.click();
    setDone(null); setInvite(null);
    setRun({ mode, world, tier, qs, i: 0, score: 0, combo: 0, maxCombo: 0, chosen: null, results: Array(qs.length).fill(null), face: "normal", gain: 0, duel });
    window.scrollTo({ top: 0 });
  }, []);

  const finish = useCallback((r: Run) => {
    const s = r.score, n = r.qs.length;
    if (r.mode === "challenge") {
      update((x) => {
        if (r.tier === "basic") { if (s > x.chalBest) x.chalBest = s; }
        else { const t = (x.t[r.tier] = x.t[r.tier] || {}); if (s > (t.chalBest || 0)) t.chalBest = s; }
      });
      if (s >= 12) addXP(50, "挑戰完成獎勵");
    } else if (r.mode === "duel") {
      if (r.duel?.them && s > r.duel.them.score) addXP(30, "對戰獲勝");
    } else if (r.mode === "review") {
      if (s > 0) addXP(s * 5, "錯題清掉了");
    } else if (r.tier === "basic" && n === 10 && s > getState().quizBest) update((x) => { x.quizBest = s; });
    logEvent({ game: "quiz_done", question: `${MODE_NAME[r.mode]}（${tierInfo(r.tier).name}）`, extra: { score: s, n, maxCombo: r.maxCombo } });
    checkBadges();
    setRun(null); setDone(r);
    window.scrollTo({ top: 0 });
  }, []);

  if (run) return <Play run={run} setRun={setRun} finish={finish} />;
  if (done) return <Result r={done} again={() => (done.mode === "review" && !wrongQs().length ? setDone(null) : start(done.mode, done.world))} menu={() => setDone(null)} />;
  if (invite) return <Invite d={invite} go={() => start("duel", "all", invite)} skip={() => { setInvite(null); history.replaceState(null, "", location.pathname); }} />;
  return <Menu start={start} />;
}

/* 朋友傳來的對戰連結 */
function Invite({ d, go, skip }: { d: Duel; go: () => void; skip: () => void }) {
  return (
    <div className="rise mx-auto max-w-md pt-4 text-center">
      <Pic h={176} src="/assets/stk-tiekou.png" alt="估小泰：鐵口直斷" className="mascot-in mx-auto h-44 w-auto" />
      <p className="mt-2 rounded-full border-[3px] border-ink bg-gold px-3 py-1 font-display text-[15px] inline-block">約朋友對戰・{tierInfo(d.tier).name}</p>
      {d.them ? (
        <h1 className="mt-4 font-display text-[26px] leading-snug">{d.them.name} 答對了 <span className="num text-[34px] text-brand">{d.them.score}</span> 題<br />換你挑戰同一組題目！</h1>
      ) : (
        <h1 className="mt-4 font-display text-[26px] leading-snug">朋友找你比快問快答！</h1>
      )}
      <p className="zhuyin mt-2 text-[16px] text-ink-2">一共 10 題，每題有時間限制，連續答對分數更高。</p>
      <div className="mt-6 grid gap-3">
        <button onClick={go} className="btn-3d flex h-14 items-center justify-center gap-2 rounded-2xl bg-coral font-display text-[20px] text-ink"><Sword size={22} weight="fill" />接受挑戰</button>
        <button onClick={skip} className="pillow flex h-12 items-center justify-center rounded-2xl font-display text-[16px] text-ink-2">先看看別的玩法</button>
      </div>
    </div>
  );
}

function Menu({ start }: { start: (m: Mode, w?: string) => void }) {
  const S = useGame();
  const ready = useHydrated();
  const [nWrong, setNWrong] = useState(0);
  useEffect(() => { setNWrong(wrongQs().length); }, []);
  const tier = ready ? tierOf(S) : "basic";
  const t = tstat(S);
  const ti = tierInfo(tier);
  return (
    <div>
      <GameHeader title="快問快答" hue="teal" Icon={Brain} tier={ti.name} face="ok"
        say={tier === "basic" ? "選一種玩法吧！每題答完，我都會告訴你為什麼。" : `${ti.name}題目要動筆算，準備好紙筆或計算機再開始。`} />

      <div className="rise mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2" style={{ animationDelay: "80ms" }}>
        <ModeTile hue="sky" Icon={Brain} title="練習模式" desc="10 題、不計時，慢慢想、看解說。" onClick={() => start("practice")}
          best={ready ? (tier === "basic" ? `最佳 ${S.quizBest} / 10` : `${ti.name}題庫 ${pool(tier).length} 題`) : ""} />
        <ModeTile hue="coral" Icon={Lightning} title="挑戰模式" desc={`15 題、每題 ${secs(tier)} 秒，連續答對加分更多。`} onClick={() => start("challenge")}
          best={ready ? `最佳 ${tier === "basic" ? S.chalBest : t.chalBest || 0} / 15` : ""} />
        <ModeTile hue="grape" Icon={Sword} title="約朋友對戰" desc="同一組 10 題，玩完把連結傳給朋友，看誰答對比較多。" onClick={() => start("duel")} />
        <button onClick={() => nWrong && start("review")} disabled={!nWrong}
          className={`flex items-center gap-3 rounded-[28px] p-5 text-left ${nWrong ? "pillow" : "border-[2.5px] border-dashed border-ink/30 bg-white/60"}`}>
          <span className={`grid size-12 shrink-0 place-items-center rounded-2xl border-[2.5px] border-ink ${nWrong ? "bg-gold" : "bg-paper"}`}><NotebookIcon size={28} weight="fill" /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-[21px]">錯題本 <span className="num text-[17px] text-ink-3">{nWrong} 題</span></span>
            <span className="block text-[14px] leading-relaxed text-ink-3">{nWrong ? "答錯過的題目再練一次，答對就從本子裡清掉。" : "目前沒有錯題，答錯的題目會自動收進來。"}</span>
          </span>
        </button>
      </div>

      {tier === "basic" && (
        <section className="rise mt-8" aria-labelledby="topic-h" style={{ animationDelay: "140ms" }}>
          <h2 id="topic-h" className="px-1 font-display text-[21px]">挑一個主題練習</h2>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {WORLDS.map((w) => (
              <button key={w.id} onClick={() => start("practice", w.id)} className="pillow flex items-center gap-3 rounded-[22px] px-3.5 py-3 text-left">
                <ContentIcon emoji={leadEmoji(w.name)} size={46} hue={worldHue(w.id)} weight="fill" />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[17px]">{plain(w.name)}</span>
                  <span className="block text-[13px] leading-snug text-ink-3">{w.desc}</span>
                </span>
                <ArrowRight size={18} weight="bold" className="shrink-0 text-ink-3" />
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Play({ run, setRun, finish }: { run: Run; setRun: (r: Run) => void; finish: (r: Run) => void }) {
  const q = run.qs[run.i];
  const T = secs(run.tier);
  const [left, setLeft] = useState(T);
  const answered = run.chosen !== null;
  const exRef = useRef<HTMLDivElement>(null);
  const comboRef = useRef<HTMLSpanElement>(null);
  /* 看題時間（舊版 tiers.js）：基礎 1 秒、中階 2 秒、進階 2.5 秒內不能作答；時間到（k = -1）不受限 */
  const lockMs = q.lv >= 4 ? 2500 : q.lv === 3 ? 2000 : 1000;
  const locked = useReadLock(lockMs, run.i);

  const answer = (k: number) => {
    if (answered || (k >= 0 && locked)) return;
    const ok = k === q.a;
    logEvent({ game: "quiz", world: q.w, question: q.q, chosen: k >= 0 ? q.o[k] : "（時間到，未作答）", correct: q.o[q.a], ok, extra: { mode: run.mode, lv: q.lv } });
    const combo = ok ? run.combo + 1 : 0;
    const xp = ok ? (timed(run.mode) ? 15 + Math.min(combo - 1, 5) * 5 : 10) : 0;
    const gain = xp ? Math.max(1, Math.round(xp * xpMult())) : 0;
    const results = run.results.slice(); results[run.i] = ok;
    if (ok) {
      if (timed(run.mode)) sfx.combo(combo); else sfx.ok();
      cheer(document.querySelector(`[data-opt="${k}"]`), gain);
      if (timed(run.mode) && (combo === 3 || combo === 5 || combo >= 8)) {
        setTimeout(() => { burstFrom(comboRef.current, 18, 120); sfx.badge(); }, 250);
      }
    } else sfx.bad();
    setRun({ ...run, chosen: k, score: run.score + (ok ? 1 : 0), combo, maxCombo: Math.max(run.maxCombo, combo), results, face: pick(ok ? OK_FACES : NG_FACES), gain });
    if (xp) addXP(xp, "", true);
    setTimeout(() => exRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 80);
  };
  const answerRef = useRef(answer);
  answerRef.current = answer;

  const next = () => {
    sfx.click();
    if (run.i + 1 >= run.qs.length) return finish(run);
    setRun({ ...run, i: run.i + 1, chosen: null });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const nextRef = useRef(next);
  nextRef.current = next;

  /* 挑戰模式：倒數計時，時間到算答錯；答完 3.5 秒自動下一題 */
  useEffect(() => {
    if (!timed(run.mode) || answered) return;
    setLeft(T);
    const id = setInterval(() => {
      setLeft((v) => {
        const n = v - 1;
        if (n <= 5 && n > 0) sfx.tick();
        if (n <= 0) { clearInterval(id); setTimeout(() => answerRef.current(-1), 0); }
        return Math.max(0, n);
      });
    }, 1000);
    return () => clearInterval(id);
  }, [run.i, run.mode, answered, T]);
  useEffect(() => {
    if (!timed(run.mode) || !answered) return;
    const id = setTimeout(() => nextRef.current(), 3500);
    return () => clearTimeout(id);
  }, [run.mode, answered, run.i]);

  /* 鍵盤：1–4 或 A–D 作答，Enter 下一題 */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = "1234".indexOf(e.key) >= 0 ? "1234".indexOf(e.key) : "abcd".indexOf(e.key.toLowerCase());
      if (!answered && k >= 0 && k < q.o.length) { e.preventDefault(); answerRef.current(k); }
      else if (answered && e.key === "Enter") { e.preventDefault(); nextRef.current(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answered, q.o.length]);

  const ok = answered && run.chosen === q.a;
  const last = run.i + 1 >= run.qs.length;
  const hot = timed(run.mode) && !answered && left <= 5;
  return (
    <div className="mx-auto max-w-2xl pb-28">
      <Dots results={run.results} i={run.i} />
      <div className="mt-3 flex items-center gap-2 text-[15px]">
        <span className="num font-semibold">第 {run.i + 1} <span className="font-normal text-ink-3">/ {run.qs.length} 題</span></span>
        <span className="rounded-full bg-white px-2 py-0.5 text-[12px] font-semibold text-ink-2 shadow-card">{LV[q.lv] || ""}</span>
        <span className="ml-auto flex items-center gap-2">
          {timed(run.mode) && run.combo > 1 && (
            <span ref={comboRef} key={run.combo} className="combo-pop flex items-center gap-1 rounded-full bg-gold-50 px-2.5 py-0.5 font-display text-gold-700">
              <Fire size={18} weight="fill" className="flicker text-coral" />連擊 <span className="num text-[18px] font-bold">{run.combo}</span>
            </span>
          )}
          <span className="num flex items-center gap-1 rounded-full bg-ok-50 px-2.5 py-0.5 font-semibold text-ok-700"><CheckCircle size={17} weight="fill" />{run.score}</span>
        </span>
      </div>
      {/* 計時列：秒數和剩餘時間條排成一行 */}
      {timed(run.mode) && (
        <div className="mt-3 flex items-center gap-3">
          <span className={`num flex min-w-16 shrink-0 items-center justify-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${hot ? "pulse-ng bg-ng text-white" : "bg-white text-ink-2 shadow-card"}`} aria-live="off">
            <Timer size={17} weight="bold" />{answered ? "–" : <>{left}<span className="text-[12px] font-medium">秒</span></>}
          </span>
          <div className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-white shadow-[inset_0_0_0_2px_var(--color-line)]" aria-hidden>
            <div className={`h-full rounded-full transition-[width] duration-1000 ease-linear ${left <= 5 ? "bg-ng" : "bg-sky"}`} style={{ width: `${answered ? 0 : (left / T) * 100}%` }} />
          </div>
        </div>
      )}

      <h1 key={run.i} className="rise mt-6 font-display text-[24px] leading-[1.5] sm:text-[27px]">{q.q}</h1>

      <LockBar ms={lockMs} locked={locked && !answered} runKey={run.i} />

      <div key={"o" + run.i} className="mt-5 space-y-3" role="group" aria-label="選項">
        {q.o.map((o, k) => (
          <Option key={k} k={k} onClick={() => answer(k)} locked={locked && !answered}
            state={!answered ? "idle" : k === q.a ? "right" : k === run.chosen ? "wrong" : "dim"}>{o}</Option>
        ))}
      </div>

      {answered && (
        <Explain innerRef={exRef} ok={ok} face={run.face} gain={run.gain}
          title={ok ? (run.combo >= 3 ? `答對了，連續 ${run.combo} 題` : "答對了") : run.chosen === -1 ? `時間到，答案是 ${"ABCD"[q.a]}` : `答案是 ${"ABCD"[q.a]}`}>
          {q.e}
        </Explain>
      )}

      {answered && <NextBar onClick={next} label={last ? "看結果" : "下一題"} autoMs={timed(run.mode) ? 3500 : undefined} runKey={run.i} />}
    </div>
  );
}

function Result({ r, again, menu }: { r: Run; again: () => void; menu: () => void }) {
  const S = useGame();
  const s = r.score, n = r.qs.length, rate = s / n;
  const them = r.duel?.them;
  const won = them ? s > them.score : false, tie = them ? s === them.score : false;
  const sticker = them ? (won ? "qingzhu" : tie ? "ok" : "jiayou") : rate >= 0.8 ? "qingzhu" : rate >= 0.6 ? "xinkule" : "jiayou";
  const title = them
    ? won ? `你贏了 ${them.name}！` : tie ? `跟 ${them.name} 平手` : `${them.name} 這次贏了，再來一場`
    : r.mode === "review" ? (s === n ? "錯題全部清光了" : `清掉了 ${s} 題錯題`)
    : rate >= 0.9 ? "幾乎全對，很有估價師的樣子" : rate >= 0.8 ? "很棒，繼續保持" : rate >= 0.6 ? "不錯，再去知識庫複習一下" : "沒關係，先看看知識卡再來挑戰";
  const best = r.mode === "challenge" ? (r.tier === "basic" ? S.chalBest : S.t[r.tier]?.chalBest || 0) : S.quizBest;

  /* 對戰：把題組代碼和自己的分數做成連結 */
  const link = r.duel ? `${location.origin}/play/quiz?duel=${r.duel.seed}&t=${r.tier}&s=${s}${S.name ? `&n=${encodeURIComponent(S.name)}` : ""}` : "";
  const shareText = `我在小小估價師快問快答答對 ${s} 題，你敢挑戰同一組題目嗎？`;
  const shareDuel = async () => {
    sfx.click();
    logEvent({ game: "share", question: "分享對戰連結", extra: { kind: "duel", how: "share" in navigator ? "share" : "copy" } });
    try {
      if (navigator.share) await navigator.share({ title: "小小估價師：約你對戰", text: shareText, url: link });
      else { await navigator.clipboard.writeText(`${shareText}\n${link}`); toast("連結複製好了，貼給朋友吧", "info"); }
    } catch {}
  };
  const copy = async () => { logEvent({ game: "share", question: "複製對戰連結", extra: { kind: "duel", how: "copy" } }); try { await navigator.clipboard.writeText(`${shareText}\n${link}`); toast("連結複製好了，貼給朋友吧", "info"); } catch {} };

  return (
    <ResultScreen sticker={sticker} label={`${MODE_NAME[r.mode]}・${tierInfo(r.tier).name}`}
      score={s} of={n} stars={starsFor(rate)} title={title} onAgain={again} onMenu={menu}
      note={<>
        <div className="mx-auto flex max-w-xs justify-center gap-1">{r.results.map((x, i) => <span key={i} className={`h-2.5 flex-1 rounded-full border-2 border-ink ${x ? "bg-ok" : "bg-ng/70"}`} />)}</div>
        {them && (
          <div className="mx-auto mt-4 grid max-w-xs grid-cols-2 gap-2">
            <div className={`rounded-2xl border-[3px] border-ink p-2 ${won || tie ? "bg-gold" : "bg-white"}`}><p className="text-[13px]">我</p><p className="num text-[30px] font-extrabold leading-none">{s}</p></div>
            <div className={`rounded-2xl border-[3px] border-ink p-2 ${!won ? "bg-gold" : "bg-white"}`}><p className="truncate text-[13px]">{them.name}</p><p className="num text-[30px] font-extrabold leading-none">{them.score}</p></div>
          </div>
        )}
        <p className="num mt-3">
          {timed(r.mode) ? <>最高連擊 {r.maxCombo}{r.mode === "challenge" ? "・" : ""}</> : null}
          {r.mode === "challenge" || (r.mode === "practice" && r.tier === "basic" && n === 10) ? <>最佳紀錄 {best} 題</> : r.mode === "duel" ? null : <>答對率 {Math.round(rate * 100)}%</>}
        </p>
      </>}
      more={r.duel ? (
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <button onClick={shareDuel} className="btn-3d flex h-14 items-center justify-center gap-2 rounded-2xl bg-gold font-display text-[18px]"><ShareNetwork size={20} weight="bold" />{them ? "換我出題給朋友" : "把題目傳給朋友"}</button>
          <button onClick={copy} className="pillow grid h-14 w-14 place-items-center rounded-2xl" aria-label="複製對戰連結"><Copy size={22} weight="bold" /></button>
        </div>
      ) : undefined} />
  );
}
