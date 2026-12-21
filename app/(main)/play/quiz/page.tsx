"use client";
/* 快問快答：練習（10 題不計時）與挑戰（15 題計時、連擊加分）。規則與計分照舊版 app.js＋tiers.js。 */
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Brain, CheckCircle, Fire, Lightning, Timer } from "@phosphor-icons/react";
import { QUIZ, WORLDS, leadEmoji, plain, tierInfo, type QuizQ, type TierId } from "@/lib/content";
import { addXP, checkBadges, getState, logEvent, tierOf, tstat, update, useGame, useHydrated, xpMult } from "@/lib/game/store";
import { sfx } from "@/lib/game/sfx";
import { shuffle } from "@/lib/game/util";
import { burstFrom } from "@/lib/ui/fx";
import { worldHue } from "@/lib/ui/hue";
import { ContentIcon } from "@/lib/ui/icons";
import { NG_FACES, OK_FACES, pick } from "@/lib/ui/mascot";
import { Dots, Explain, GameHeader, LockBar, ModeTile, NextBar, Option, ResultScreen, cheer, starsFor, useReadLock } from "@/components/game/ui";

type Mode = "practice" | "challenge";
type Run = {
  mode: Mode; world: string; tier: TierId; qs: QuizQ[]; i: number; score: number; combo: number; maxCombo: number;
  chosen: number | null; results: (boolean | null)[]; face: string; gain: number;
};

const LV = ["", "基礎", "基礎", "中階", "進階"];
const pool = (t: TierId) => QUIZ.filter((q) => (t === "basic" ? q.lv <= 2 : t === "mid" ? q.lv === 2 || q.lv === 3 : q.lv >= 3));
const secs = (t: TierId) => ({ basic: 20, mid: 15, adv: 10 })[t];

export default function Quiz() {
  const [run, setRun] = useState<Run | null>(null);
  const [done, setDone] = useState<Run | null>(null);

  const start = useCallback((mode: Mode, world = "all") => {
    const tier = tierOf();
    let p = pool(tier);
    if (mode !== "challenge" && world !== "all") { const p2 = p.filter((q) => q.w === world); if (p2.length >= 4) p = p2; }
    const n = mode === "challenge" ? 15 : Math.min(10, p.length);
    sfx.click();
    setDone(null);
    setRun({ mode, world, tier, qs: shuffle(p).slice(0, n), i: 0, score: 0, combo: 0, maxCombo: 0, chosen: null, results: Array(n).fill(null), face: "normal", gain: 0 });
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
    } else if (r.tier === "basic" && n === 10 && s > getState().quizBest) update((x) => { x.quizBest = s; });
    logEvent({ game: "quiz_done", question: `${r.mode === "challenge" ? "挑戰模式" : "練習模式"}（${tierInfo(r.tier).name}）`, extra: { score: s, n, maxCombo: r.maxCombo } });
    checkBadges();
    setRun(null); setDone(r);
    window.scrollTo({ top: 0 });
  }, []);

  if (run) return <Play run={run} setRun={setRun} finish={finish} />;
  if (done) return <Result r={done} again={() => start(done.mode, done.world)} menu={() => setDone(null)} />;
  return <Menu start={start} />;
}

function Menu({ start }: { start: (m: Mode, w?: string) => void }) {
  const S = useGame();
  const ready = useHydrated();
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
                  <span className="block truncate text-[13px] text-ink-3">{w.desc}</span>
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
    const xp = ok ? (run.mode === "challenge" ? 15 + Math.min(combo - 1, 5) * 5 : 10) : 0;
    const gain = xp ? Math.max(1, Math.round(xp * xpMult())) : 0;
    const results = run.results.slice(); results[run.i] = ok;
    if (ok) {
      sfx.ok();
      cheer(document.querySelector(`[data-opt="${k}"]`), gain);
      if (run.mode === "challenge" && (combo === 3 || combo === 5 || combo >= 8)) {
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
    if (run.mode !== "challenge" || answered) return;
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
    if (run.mode !== "challenge" || !answered) return;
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
  const hot = run.mode === "challenge" && !answered && left <= 5;
  return (
    <div className="mx-auto max-w-2xl pb-28">
      <Dots results={run.results} i={run.i} />
      <div className="mt-3 flex items-center gap-2 text-[15px]">
        <span className="num font-semibold">第 {run.i + 1} <span className="font-normal text-ink-3">/ {run.qs.length} 題</span></span>
        <span className="rounded-full bg-white px-2 py-0.5 text-[12px] font-semibold text-ink-2 shadow-card">{LV[q.lv] || ""}</span>
        <span className="ml-auto flex items-center gap-2">
          {run.mode === "challenge" && run.combo > 1 && (
            <span ref={comboRef} key={run.combo} className="combo-pop flex items-center gap-1 rounded-full bg-gold-50 px-2.5 py-0.5 font-display text-gold-700">
              <Fire size={18} weight="fill" className="flicker text-coral" />連擊 <span className="num text-[18px] font-bold">{run.combo}</span>
            </span>
          )}
          <span className="num flex items-center gap-1 rounded-full bg-ok-50 px-2.5 py-0.5 font-semibold text-ok-700"><CheckCircle size={17} weight="fill" />{run.score}</span>
          {run.mode === "challenge" && (
            <span className={`num flex min-w-14 items-center justify-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${hot ? "pulse-ng bg-ng text-white" : "bg-white text-ink-2 shadow-card"}`} aria-live="off">
              <Timer size={17} weight="bold" />{answered ? "–" : left}
            </span>
          )}
        </span>
      </div>
      {run.mode === "challenge" && (
        <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white shadow-[inset_0_0_0_2px_var(--color-line)]" aria-hidden>
          <div className={`h-full rounded-full transition-[width] duration-1000 ease-linear ${left <= 5 ? "bg-ng" : "bg-sky"}`} style={{ width: `${answered ? 0 : (left / T) * 100}%` }} />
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

      {answered && <NextBar onClick={next} label={last ? "看結果" : "下一題"} autoMs={run.mode === "challenge" ? 3500 : undefined} runKey={run.i} />}
    </div>
  );
}

function Result({ r, again, menu }: { r: Run; again: () => void; menu: () => void }) {
  const S = useGame();
  const s = r.score, n = r.qs.length, rate = s / n;
  const sticker = rate >= 0.8 ? "qingzhu" : rate >= 0.6 ? "xinkule" : "jiayou";
  const title = rate >= 0.9 ? "幾乎全對，很有估價師的樣子" : rate >= 0.8 ? "很棒，繼續保持" : rate >= 0.6 ? "不錯，再去知識庫複習一下" : "沒關係，先看看知識卡再來挑戰";
  const best = r.mode === "challenge" ? (r.tier === "basic" ? S.chalBest : S.t[r.tier]?.chalBest || 0) : S.quizBest;
  return (
    <ResultScreen sticker={sticker} label={`${r.mode === "challenge" ? "挑戰模式" : "練習模式"} · ${tierInfo(r.tier).name}`}
      score={s} of={n} stars={starsFor(rate)} title={title} onAgain={again} onMenu={menu}
      note={<>
        <div className="mx-auto flex max-w-xs justify-center gap-1">{r.results.map((x, i) => <span key={i} className={`h-2.5 flex-1 rounded-full ${x ? "bg-ok" : "bg-ng/70"}`} />)}</div>
        <p className="num mt-3">
          {r.mode === "challenge" ? <>最高連擊 {r.maxCombo} · </> : null}
          {r.mode === "challenge" || (r.tier === "basic" && n === 10) ? <>最佳紀錄 {best} 題</> : <>答對率 {Math.round(rate * 100)}%</>}
        </p>
      </>} />
  );
}
