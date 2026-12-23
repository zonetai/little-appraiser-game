"use client";
/* 估價師出任務：選任務 → 故事開場 → 五個關鍵決定 → 結算。規則與計分照舊版 app.js＋tiers.js（依難度列出任務）。 */
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle, Detective, SealCheck, Star } from "@phosphor-icons/react";
import { MISSIONS, tierInfo, type Mission, type TierId } from "@/lib/content";
import { addXP, checkBadges, feedback, getState, logEvent, tierOf, update, useGame, useHydrated, xpMult } from "@/lib/game/store";
import { sfx } from "@/lib/game/sfx";
import { shuffleOpts } from "@/lib/game/util";
import { HUE } from "@/lib/ui/hue";
import { ContentIcon } from "@/lib/ui/icons";
import { MASCOT, NG_FACES, OK_FACES, pick, stkSrc } from "@/lib/ui/mascot";
import { Dots, Explain, GameHeader, LockBar, NextBar, Option, ResultScreen, cheer, useReadLock } from "@/components/game/ui";
import { Pic } from "@/components/Pic";

/* 每個任務開場用的估小泰貼圖（同舊版；中階、進階任務用預設） */
const MSTK: Record<string, string> = { qc: "tongxiao", committee: "zhuanye", mediation: "ok", bank: "jingda", court: "tiekou", renewal: "xiankan", expro: "xiankan", shop: "qiazhi", ethics: "duck" };
const LOCK_MS = 1800;
const SAY: Record<TierId, string> = {
  basic: "你是剛拿到證書的估價師。每個任務有 5 個關鍵決定，全部答對拿 3 顆星。",
  mid: "你已經是能獨立作業的估價師，現在要面對瑕疵、審議會與政策案。",
  adv: "進階任務要你一步一步計算，並在壓力下守住專業。",
};
const listFor = (t: TierId) => MISSIONS.map((m, i) => ({ m, i })).filter((x) => (t === "basic" ? !x.m.tier : x.m.tier === t));
const edge = { "--edge": HUE.coral.edge } as React.CSSProperties;

type Run = { m: Mission; idx: number; started: boolean; i: number; correct: number; chosen: number | null; results: (boolean | null)[]; face: string; gain: number };
type Done = { m: Mission; idx: number; c: number; n: number; sc: number };

export default function MissionGame() {
  const [run, setRun] = useState<Run | null>(null);
  const [done, setDone] = useState<Done | null>(null);

  const open = useCallback((idx: number) => {
    /* 每次接任務都把每個決定的選項打亂（題庫裡正確答案大多寫在 B） */
    const m0 = MISSIONS[idx];
    const m = { ...m0, steps: m0.steps.map((st) => shuffleOpts(st)) };
    sfx.click();
    setDone(null);
    setRun({ m, idx, started: false, i: 0, correct: 0, chosen: null, results: Array(m.steps.length).fill(null), face: "normal", gain: 0 });
    window.scrollTo({ top: 0 });
  }, []);

  const finish = useCallback((r: Run) => {
    const m = r.m, c = r.correct, n = m.steps.length;
    const sc = c === n ? 3 : c >= n - 1 ? 2 : c >= n - 2 ? 1 : 0;
    logEvent({ game: "mission_done", question: m.title, extra: { id: m.id, stars: sc, correct: c } });
    update((x) => { const prev = x.missions[m.id] as number | undefined; if (prev == null || sc > prev) x.missions[m.id] = sc; });
    addXP(30, "完成任務");
    if (sc === 3) feedback({ kind: "confetti", n: 150 });
    checkBadges();
    setRun(null); setDone({ m, idx: r.idx, c, n, sc });
    window.scrollTo({ top: 0 });
  }, []);

  if (run && !run.started) return <Intro r={run} go={() => { sfx.click(); setRun({ ...run, started: true }); window.scrollTo({ top: 0 }); }} back={() => setRun(null)} />;
  if (run) return <Step run={run} setRun={setRun} finish={finish} />;
  if (done) return <Result d={done} again={() => open(done.idx)} menu={() => setDone(null)} next={open} />;
  return <Menu open={open} />;
}

function MiniStars({ n }: { n: number }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${n} 顆星`}>
      {[0, 1, 2].map((k) => <Star key={k} size={16} weight="fill" className={k < n ? "text-gold" : "text-dim"} />)}
    </span>
  );
}

function Menu({ open }: { open: (idx: number) => void }) {
  const S = useGame();
  const ready = useHydrated();
  const tier = ready ? tierOf(S) : "basic";
  const ti = tierInfo(tier);
  const list = listFor(tier);
  const cleared = ready ? list.filter(({ m }) => S.missions[m.id] != null).length : 0;
  return (
    <div>
      <GameHeader title="估價師出任務" hue="coral" Icon={Detective} tier={ti.name} face="ok" say={SAY[tier]} />
      <section className="rise mt-7" aria-labelledby="ms-h" style={{ animationDelay: "80ms" }}>
        <div className="flex items-baseline justify-between px-1">
          <h2 id="ms-h" className="font-display text-[21px]">挑一個任務</h2>
          <span className="num text-[14px] font-semibold text-coral-700">完成 {cleared} / {list.length}</span>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          {list.map(({ m, i }) => {
            const st = ready ? (S.missions[m.id] as number | undefined) : undefined;
            return (
              <button key={m.id} onClick={() => open(i)} className="pillow group flex items-start gap-3 rounded-[24px] p-3.5 text-left">
                <span className="relative shrink-0">
                  <ContentIcon emoji={m.ico} size={54} hue="coral" weight="duotone" />
                  {st != null && <SealCheck size={24} weight="fill" className="absolute -right-2 -top-2 rounded-full bg-white text-ok" aria-label="已完成" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[18px] leading-snug">{m.title}</span>
                  <span className="mt-1 text-[14px] leading-relaxed text-ink-2">{m.intro}</span>
                  <span className="mt-2 flex items-center gap-2 text-[13px]">
                    {st != null ? <><MiniStars n={st} /><span className="font-semibold text-ok-700">已完成</span></> : <span className="rounded-full bg-mute px-2 py-0.5 font-medium text-ink-2">尚未完成</span>}
                  </span>
                </span>
                <ArrowRight size={18} weight="bold" className="mt-1 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5" />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

/* 故事開場：估小泰貼圖＋任務說明，按「接下任務」開始 */
function Intro({ r, go, back }: { r: Run; go: () => void; back: () => void }) {
  const m = r.m;
  const stk = MSTK[m.id] || "zhuanye";
  return (
    <div className="mx-auto max-w-md pb-6 pt-1">
      <button onClick={back} className="flex items-center gap-1 px-1 text-[15px] font-semibold text-ink-2 hover:text-brand"><ArrowLeft size={18} weight="bold" />任務列表</button>
      <div className="rise relative mt-3 overflow-hidden rounded-[30px] bg-white p-5 pt-6 shadow-lift">
        <span aria-hidden className="absolute -right-10 -top-10 size-40 rounded-full bg-coral-50" />
        <div className="relative flex items-end gap-3">
          <Pic h={112} src={stkSrc(stk)} alt={`${MASCOT}貼圖`} className="mascot-in h-28 w-auto shrink-0" />
          <div className="mb-1 min-w-0">
            <span className="inline-flex items-center gap-1 rounded-full bg-coral px-2.5 py-0.5 text-[13px] font-semibold text-ink"><Detective size={15} weight="fill" />新任務</span>
            <h1 className="mt-1.5 font-display text-[23px] leading-snug">{m.title}</h1>
          </div>
        </div>
        <p className="relative mt-4 text-[17px] leading-[1.85]">{m.intro}</p>
        <div className="relative mt-4 flex items-center gap-2 rounded-2xl bg-coral-50 px-3 py-2 text-[14px] text-coral-700">
          <ContentIcon emoji={m.ico} size={30} hue="coral" />
          要做 {m.steps.length} 個關鍵決定，全部做對拿 3 顆星。
        </div>
      </div>
      <button onClick={go} className="btn-3d rise mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-coral font-display text-[20px] text-ink" style={{ ...edge, animationDelay: "120ms" }}>
        <Detective size={24} weight="fill" />接下任務
      </button>
    </div>
  );
}

function Step({ run, setRun, finish }: { run: Run; setRun: (r: Run) => void; finish: (r: Run) => void }) {
  const m = run.m;
  const s = m.steps[run.i];
  const n = m.steps.length;
  const answered = run.chosen !== null;
  const exRef = useRef<HTMLDivElement>(null);
  const locked = useReadLock(LOCK_MS, run.i);

  const answer = (k: number) => {
    if (answered || locked) return;
    const ok = k === s.a;
    logEvent({ game: "mission", question: `${m.title}｜${s.q}`, chosen: s.o[k], correct: s.o[s.a], ok, extra: { id: m.id, step: run.i + 1 } });
    const gain = ok ? Math.max(1, Math.round(10 * xpMult())) : 0;
    const results = run.results.slice(); results[run.i] = ok;
    if (ok) { sfx.ok(); cheer(document.querySelector(`[data-opt="${k}"]`), gain); } else sfx.bad();
    setRun({ ...run, chosen: k, correct: run.correct + (ok ? 1 : 0), results, face: pick(ok ? OK_FACES : NG_FACES), gain });
    if (ok) addXP(10, "", true);
    setTimeout(() => exRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 80);
  };
  const answerRef = useRef(answer);
  answerRef.current = answer;

  const next = () => {
    sfx.click();
    if (run.i + 1 >= n) return finish(run);
    setRun({ ...run, i: run.i + 1, chosen: null });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const nextRef = useRef(next);
  nextRef.current = next;

  /* 鍵盤：1–3 或 A–C 作答，Enter 下一個決定 */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = "1234".indexOf(e.key) >= 0 ? "1234".indexOf(e.key) : "abcd".indexOf(e.key.toLowerCase());
      if (!answered && k >= 0 && k < s.o.length) { e.preventDefault(); answerRef.current(k); }
      else if (answered && e.key === "Enter") { e.preventDefault(); nextRef.current(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answered, s.o.length]);

  const ok = answered && run.chosen === s.a;
  return (
    <div className="mx-auto max-w-2xl pb-28">
      <Dots results={run.results} i={run.i} />
      <div className="mt-3 flex items-center gap-2 text-[15px]">
        <ContentIcon emoji={m.ico} size={30} hue="coral" />
        <span className="num font-semibold">決定 {run.i + 1} <span className="font-normal text-ink-3">/ {n}</span></span>
        <span className="num ml-auto flex items-center gap-1 rounded-full bg-ok-50 px-2.5 py-0.5 font-semibold text-ok-700"><CheckCircle size={17} weight="fill" />{run.correct}</span>
      </div>
      <p className="mt-2 truncate px-0.5 text-[14px] text-ink-3">{m.title}</p>

      <h1 key={run.i} className="rise mt-4 font-display text-[24px] leading-[1.5] sm:text-[27px]">{s.q}</h1>

      <LockBar ms={LOCK_MS} locked={locked && !answered} runKey={run.i} />

      <div key={"o" + run.i} className="mt-5 space-y-3" role="group" aria-label="選項">
        {s.o.map((o, k) => (
          <Option key={k} k={k} onClick={() => answer(k)} locked={locked && !answered}
            state={!answered ? "idle" : k === s.a ? "right" : k === run.chosen ? "wrong" : "dim"}>{o}</Option>
        ))}
      </div>

      {answered && (
        <Explain innerRef={exRef} ok={ok} face={run.face} gain={run.gain} title={ok ? "正確的決定" : `這樣做會有問題，答案是 ${"ABCD"[s.a]}`}>
          {s.e}
        </Explain>
      )}

      {answered && <NextBar onClick={next} label={run.i + 1 < n ? "下一個決定" : "看結果"} />}
    </div>
  );
}

function Result({ d, again, menu, next }: { d: Done; again: () => void; menu: () => void; next: (idx: number) => void }) {
  const { m, c, n, sc } = d;
  const nm = MISSIONS[d.idx + 1];
  /* 下一個任務：同一個難度才顯示（同舊版） */
  const hasNext = !!nm && (nm.tier || "basic") === (m.tier || "basic") && (nm.tier || "basic") === tierOf(getState());
  const sticker = sc === 3 ? "qingzhu" : sc >= 1 ? "xinkule" : "jiayou";
  const title = sc === 3 ? "完美，你做出了專業估價師會做的每個決定" : sc >= 2 ? "很好，只差一點點就完美了" : "再試一次，想想估價師最重視的「證據」和「公正」";
  return (
    <ResultScreen sticker={sticker} label={`${m.title} · 正確決定`} score={c} of={n} stars={sc} title={title} onAgain={again} onMenu={menu} menuLabel="任務列表"
      more={hasNext ? (
        <button onClick={() => next(d.idx + 1)} className="pillow flex min-h-14 items-center justify-center gap-2 rounded-2xl px-4 py-2 font-display text-[18px] text-coral-700">
          <ContentIcon emoji={nm.ico} size={30} hue="coral" /><span className="truncate">下一個任務</span><ArrowRight size={20} weight="bold" />
        </button>
      ) : null} />
  );
}
