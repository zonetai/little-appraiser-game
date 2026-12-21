"use client";
/* 估價計算所（中階以上）：一局 10 題四選一的計算題。規則、出題與計分照舊版 tiers.js（calcGen／calcAnswer／calcEnd＋防連點）。 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Calculator, CheckCircle, HourglassMedium, LockKey, PencilSimple } from "@phosphor-icons/react";
import { tierInfo, type TierId } from "@/lib/content";
import { addXP, checkBadges, logEvent, tierOf, update, useGame, useHydrated, xpMult } from "@/lib/game/store";
import { sfx } from "@/lib/game/sfx";
import { CALC_N, calcGen, calcLockMs, type CalcQ } from "@/lib/games/calc";
import { MASCOT, NG_FACES, OK_FACES, faceSrc, pick, stkSrc } from "@/lib/ui/mascot";
import { Dots, Explain, GameHeader, LockBar, ModeTile, NextBar, Option, ResultScreen, cheer, starsFor, useReadLock } from "@/components/game/ui";
import { Pic } from "@/components/Pic";

type Run = { tier: TierId; qs: CalcQ[]; i: number; score: number; chosen: number | null; results: (boolean | null)[]; face: string; gain: number; wrongRun: number };
const withUnit = (v: string, u: string) => `${v}${u ? " " + u : ""}`;

export default function Calc() {
  const [run, setRun] = useState<Run | null>(null);
  const [done, setDone] = useState<Run | null>(null);

  const start = useCallback(() => {
    const tier = tierOf();
    if (tier === "basic") return;
    sfx.click();
    setDone(null);
    setRun({ tier, qs: Array.from({ length: CALC_N }, () => calcGen(tier)), i: 0, score: 0, chosen: null, results: Array(CALC_N).fill(null), face: "normal", gain: 0, wrongRun: 0 });
    window.scrollTo({ top: 0 });
  }, []);

  const finish = useCallback((r: Run) => {
    if (r.score === CALC_N) {
      update((x) => { const ts = (x.t[r.tier as "mid" | "adv"] = x.t[r.tier as "mid" | "adv"] || {}); ts.calcPerfect = (ts.calcPerfect || 0) + 1; });
      addXP(40, "計算所全對");
    }
    checkBadges();
    logEvent({ game: "calc_done", question: `估價計算所（${tierInfo(r.tier).name}）`, extra: { score: r.score, n: CALC_N } });
    setRun(null); setDone(r);
    window.scrollTo({ top: 0 });
  }, []);

  if (run) return <Play run={run} setRun={setRun} finish={finish} />;
  if (done) return <Result r={done} again={start} menu={() => setDone(null)} />;
  return <Menu start={start} />;
}

function Menu({ start }: { start: () => void }) {
  const S = useGame();
  const ready = useHydrated();
  const tier = ready ? tierOf(S) : "basic";
  const ti = tierInfo(tier);
  if (ready && tier === "basic") {
    return (
      <div className="rise mx-auto max-w-sm pt-6 text-center">
        <Pic h={144} src={stkSrc("tiekou")} alt={`${MASCOT}：鐵口直斷`} className="bob mx-auto h-36 w-auto" />
        <p className="mt-4 inline-flex items-center gap-1 rounded-full bg-grape-50 px-3 py-1 text-[14px] font-semibold text-grape-700"><LockKey size={16} weight="fill" />中階解鎖</p>
        <h1 className="mt-2 font-display text-[24px]">估價計算所是中階以上的遊戲</h1>
        <p className="mt-2 leading-relaxed text-ink-2">集滿初階 13 枚徽章解鎖中階後，就可以來這裡練習容積、折舊、收益法的計算。</p>
        <Link href="/play" className="btn-3d mt-6 inline-flex h-14 items-center rounded-2xl bg-brand px-7 font-display text-[19px] text-white">回遊樂場</Link>
      </div>
    );
  }
  const best = ready ? (S.t[tier as "mid" | "adv"]?.calcPerfect || 0) : 0;
  return (
    <div>
      <GameHeader title="估價計算所" hue="grape" Icon={Calculator} tier={ready ? ti.name : undefined} face="smirk"
        say={tier === "adv"
          ? "兩步計算：容積＋公設、含殘值折舊、淨收益資本化、連乘調整、權變分配、法拍減價、加權平均、自備款、剩餘法、容積獎勵、樓層數、負擔率。"
          : "一步計算：容積率、建蔽率、折舊、收益法、貸款成數、公設比、坪數換算、調整率、期日修正、持分、房價所得比。"} />
      <div className="rise mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2" style={{ animationDelay: "80ms" }}>
        <ModeTile hue="grape" Icon={Calculator} title="開始計算" onClick={start}
          desc={`每局 10 題，答對一題 +10 XP（×${xpMult(S)}），10 題全對有徽章。`}
          best={ready ? `全對 ${best} 次` : ""} />
        <div className="flex items-start gap-3 rounded-[28px] border-2 border-dashed border-grape/30 bg-white/70 p-5">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-grape-50 text-grape-700"><PencilSimple size={28} weight="duotone" /></span>
          <p className="text-[15px] leading-relaxed text-ink-2">可以用紙筆或計算機。每題會先給你幾秒看題目；答錯時要先看完算法才能下一題。</p>
        </div>
      </div>
    </div>
  );
}

function Play({ run, setRun, finish }: { run: Run; setRun: (r: Run) => void; finish: (r: Run) => void }) {
  const q = run.qs[run.i];
  const answered = run.chosen !== null;
  const lockMs = calcLockMs(run.tier);
  const locked = useReadLock(lockMs, run.i);
  const exRef = useRef<HTMLDivElement>(null);
  /* 答錯冷卻：先看算法 3 秒，連錯三題 8 秒（同舊版） */
  const [cool, setCool] = useState(0);

  const answer = (k: number) => {
    if (answered || locked) return;
    const ok = q.opts[k] === q.ans;
    logEvent({ game: "calc", question: q.q, chosen: withUnit(q.opts[k], q.unit), correct: withUnit(q.ans, q.unit), ok });
    const gain = ok ? Math.max(1, Math.round(10 * xpMult())) : 0;
    const results = run.results.slice(); results[run.i] = ok;
    const wrongRun = ok ? 0 : run.wrongRun + 1;
    if (ok) { sfx.ok(); cheer(document.querySelector(`[data-opt="${k}"]`), gain); } else sfx.bad();
    setRun({ ...run, chosen: k, score: run.score + (ok ? 1 : 0), results, face: pick(ok ? OK_FACES : NG_FACES), gain, wrongRun });
    if (ok) addXP(10, "", true);
    else setCool(Math.ceil((wrongRun >= 3 ? 8000 : 3000) / 1000));
    setTimeout(() => exRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 80);
  };
  const answerRef = useRef(answer);
  answerRef.current = answer;

  useEffect(() => {
    if (cool <= 0) return;
    const t = setTimeout(() => setCool((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cool]);

  const next = () => {
    if (cool > 0) return;
    sfx.click();
    if (run.i + 1 >= run.qs.length) return finish(run);
    setRun({ ...run, i: run.i + 1, chosen: null });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const nextRef = useRef(next);
  nextRef.current = next;

  /* 鍵盤：1–4 或 A–D 作答，Enter 下一題 */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = "1234".indexOf(e.key) >= 0 ? "1234".indexOf(e.key) : "abcd".indexOf(e.key.toLowerCase());
      if (!answered && k >= 0 && k < q.opts.length) { e.preventDefault(); answerRef.current(k); }
      else if (answered && e.key === "Enter") { e.preventDefault(); nextRef.current(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answered, q.opts.length]);

  const ok = answered && q.opts[run.chosen!] === q.ans;
  const last = run.i + 1 >= run.qs.length;
  return (
    <div className="mx-auto max-w-2xl pb-28">
      <Dots results={run.results} i={run.i} />
      <div className="mt-3 flex items-center gap-2 text-[15px]">
        <span className="num font-semibold">第 {run.i + 1} <span className="font-normal text-ink-3">/ {run.qs.length} 題</span></span>
        <span className="rounded-full bg-grape-50 px-2 py-0.5 text-[12px] font-semibold text-grape-700">{tierInfo(run.tier).name}</span>
        <span className="num ml-auto flex items-center gap-1 rounded-full bg-ok-50 px-2.5 py-0.5 font-semibold text-ok-700"><CheckCircle size={17} weight="fill" />{run.score}</span>
      </div>

      <h1 key={run.i} className="rise mt-6 font-display text-[24px] leading-[1.5] sm:text-[27px]">{q.q}</h1>

      <LockBar ms={lockMs} locked={locked && !answered} runKey={run.i} />

      <div key={"o" + run.i} className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2" role="group" aria-label="選項">
        {q.opts.map((o, k) => (
          <Option key={k} k={k} onClick={() => answer(k)} locked={locked && !answered}
            state={!answered ? "idle" : o === q.ans ? "right" : k === run.chosen ? "wrong" : "dim"}>
            <span className="num text-[19px] font-semibold">{o}</span>{q.unit ? <span className="ml-1 text-[16px] text-ink-2">{q.unit}</span> : null}
          </Option>
        ))}
      </div>

      {answered && (
        <Explain innerRef={exRef} ok={ok} face={run.face} gain={run.gain} title={ok ? "答對了" : `正確答案是 ${withUnit(q.ans, q.unit)}`}>
          <span className="font-semibold">{MASCOT}這樣算：</span><span className="num">{q.e}</span>
          {!ok && run.wrongRun >= 3 && (
            <span className="mt-3 flex items-start gap-2 rounded-2xl bg-white/80 p-2.5 text-[15px] leading-relaxed text-ink-2">
              <Pic w={40} src={faceSrc("worried")} alt={`${MASCOT}：擔心`} className="size-10 shrink-0 object-contain" />
              {MASCOT}提醒：連續錯三題了。拿出紙筆，照上面的算式自己算一次再繼續，不用急。
            </span>
          )}
        </Explain>
      )}

      {answered && (cool > 0
        ? <CoolBar left={cool} total={run.wrongRun >= 3 ? 8 : 3} runKey={run.i} />
        : <NextBar onClick={next} label={last ? "看結果" : "下一題"} />)}
    </div>
  );
}

/* 答錯冷卻中的底部按鈕：跟 NextBar 同位置同大小，但按不下去，倒數結束才換回「下一題」 */
function CoolBar({ left, total, runKey }: { left: number; total: number; runKey: number }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-paper via-paper/95 to-paper/0 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-6">
      <button disabled aria-disabled className="relative mx-auto flex h-14 w-full max-w-2xl cursor-not-allowed items-center justify-center gap-2 overflow-hidden rounded-2xl border-[3px] border-dashed border-ink-3 bg-mute font-display text-[20px] text-ink-2">
        <span key={runKey} className="absolute inset-0 origin-left bg-white/45" style={{ animation: `drain ${total * 1000}ms linear both` }} aria-hidden />
        <span className="relative flex items-center gap-2"><HourglassMedium size={22} weight="fill" />先看算法（<span className="num">{left}</span>）</span>
      </button>
    </div>
  );
}

function Result({ r, again, menu }: { r: Run; again: () => void; menu: () => void }) {
  const S = useGame();
  const s = r.score, n = r.qs.length;
  const sticker = s === n ? "qingzhu" : s >= 7 ? "jingda" : "jiayou";
  const title = s === n ? "全對，真正的估價師也要這樣算" : s >= 7 ? "很好，把算錯的公式再看一次" : "多練幾次，公式會越來越熟";
  const perfect = S.t[r.tier as "mid" | "adv"]?.calcPerfect || 0;
  return (
    <ResultScreen sticker={sticker} label={`估價計算所 · ${tierInfo(r.tier).name}`} score={s} of={n} stars={starsFor(s / n)} title={title} onAgain={again} onMenu={menu}
      note={<>
        <div className="mx-auto flex max-w-xs justify-center gap-1">{r.results.map((x, i) => <span key={i} className={`h-2.5 flex-1 rounded-full ${x ? "bg-ok" : "bg-ng/70"}`} />)}</div>
        <p className="num mt-3">10 題全對紀錄 {perfect} 次</p>
      </>} />
  );
}
