"use client";
/* 真假快答：限時判斷每句話是真是假，答得越多越好。
   規則照舊版 app.js＋tiers.js：初階 60 秒、中階 45 秒、進階 35 秒，各階層題庫不同；
   答對 +5 XP，連續答對 5 題以上再 +5；初階最佳存 tfBest，中階／進階存 t.mid／t.adv.tfBest。 */
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, CheckCircle, Circle, Fire, Lightning, Timer, X, XCircle } from "@phosphor-icons/react";
import { BADGES, TF, tierInfo, type TfQ, type TierId } from "@/lib/content";
import { BASIC_TF_KEEP, EASY_TF } from "@/lib/content/easyTf";
import { GAMES } from "@/lib/game/games";
import { addXP, checkBadges, getState, logEvent, tierOf, update, useGame, useHydrated, xpMult } from "@/lib/game/store";
import { sfx } from "@/lib/game/sfx";
import { shuffle } from "@/lib/game/util";
import { burstFrom } from "@/lib/ui/fx";
import { HUE, type Hue } from "@/lib/ui/hue";
import { GameHeader, HowTo, ModeTile, ResultScreen, cheer, useReadLock } from "@/components/game/ui";

const G = GAMES.find((g) => g.id === "tf")!;
const SECS: Record<TierId, number> = { basic: 60, mid: 45, adv: 35 };
const BADGE: Record<TierId, { id: string; at: number }> = { basic: { id: "speed", at: 15 }, mid: { id: "tf_mid", at: 18 }, adv: { id: "tf_adv", at: 15 } };
/* 換句之後先等一下再接受作答（免得連點跳過一句）；太長的話孩子點了沒反應會以為壞掉 */
const LOCK_MS = 350;

/* 題庫：
   初階＝國小中年級的生活題（EASY_TF）＋原本第 1 級裡孩子看得懂的（BASIC_TF_KEEP），約 41 題；
   中階＝第 1 級其他題（比較法、房價所得比這類專業句）＋第 2 級；進階＝第 2 級以上（照舊）。 */
const KEEP = new Set(BASIC_TF_KEEP);
const lv1 = (q: TfQ) => (q.lv ?? 1) === 1;
const BASIC_POOL = [...EASY_TF, ...TF.filter((q) => lv1(q) && KEEP.has(q.s))];
const MID_POOL = TF.filter((q) => (lv1(q) && !KEEP.has(q.s)) || q.lv === 2);
const ADV_POOL = TF.filter((q) => (q.lv ?? 1) >= 2);
const pool = (t: TierId) => (t === "basic" ? BASIC_POOL : t === "mid" ? MID_POOL : ADV_POOL);
const deck = (t: TierId) => shuffle(pool(t));
const bestOf = (s: ReturnType<typeof getState>, t: TierId) => (t === "basic" ? s.tfBest : s.t[t]?.tfBest || 0);
const edge = (h: Hue) => ({ "--edge": HUE[h].edge }) as React.CSSProperties;

type Run = {
  tier: TierId; secs: number; qs: TfQ[]; i: number; correct: number; wrong: TfQ[]; combo: number; maxCombo: number;
  chosen: boolean | null; gain: number;
};
type Done = Run & { best: number; isNew: boolean };

export default function TrueFalse() {
  const [run, setRun] = useState<Run | null>(null);
  const [done, setDone] = useState<Done | null>(null);

  const start = useCallback(() => {
    const tier = tierOf();
    sfx.click();
    setDone(null);
    setRun({ tier, secs: SECS[tier], qs: deck(tier), i: 0, correct: 0, wrong: [], combo: 0, maxCombo: 0, chosen: null, gain: 0 });
    window.scrollTo({ top: 0 });
  }, []);

  const finish = useCallback((r: Run) => {
    const before = bestOf(getState(), r.tier);
    update((x) => {
      if (r.tier === "basic") { if (r.correct > x.tfBest) x.tfBest = r.correct; }
      else { const t = (x.t[r.tier] = x.t[r.tier] || {}); if (r.correct > (t.tfBest || 0)) t.tfBest = r.correct; }
    });
    logEvent({ game: "tf_done", question: `${r.secs} 秒真假快答`, extra: { correct: r.correct, wrong: r.wrong.length } });
    checkBadges();
    setRun(null);
    setDone({ ...r, best: bestOf(getState(), r.tier), isNew: r.correct > before && r.correct > 0 });
    window.scrollTo({ top: 0 });
  }, []);

  if (run) return <Play run={run} setRun={setRun} finish={finish} />;
  if (done) return <Result r={done} again={start} />;
  return <Menu start={start} />;
}

function Menu({ start }: { start: () => void }) {
  const S = useGame();
  const ready = useHydrated();
  const tier = ready ? tierOf(S) : "basic";
  const secs = SECS[tier];
  return (
    <div>
      <GameHeader title={G.name} hue={G.hue} Icon={G.Icon} tier={tierInfo(tier).name} face="ok"
        say={`${secs} 秒內，判斷每句話是「真」還是「假」。答得越多越好，先看完再按喔。`} />
      <div className="rise mt-6 grid gap-4 sm:max-w-md" style={{ animationDelay: "80ms" }}>
        <ModeTile hue="grape" Icon={Lightning} title="開始快答" onClick={start}
          desc={`${secs} 秒、題目不限。答對 +5 XP，連續答對 5 題以上每題再 +5。`}
          best={ready ? `最佳 ${bestOf(S, tier)} 題` : ""} />
      </div>
      <HowTo title="怎麼玩" className="mt-6">
        <p className="flex flex-wrap items-center gap-2">每句話按
          <span className="flex items-center gap-1.5 rounded-full bg-paper px-3 py-1 text-ink"><Circle size={18} weight="bold" className="text-sky" />真的</span>或
          <span className="flex items-center gap-1.5 rounded-full bg-paper px-3 py-1 text-ink"><X size={18} weight="bold" className="text-coral" />假的</span>
        </p>
        <p className="mt-2 hidden text-[13px] text-ink-3 sm:block">鍵盤：← 或 1 是「真的」，→ 或 2 是「假的」</p>
      </HowTo>
    </div>
  );
}

function Play({ run, setRun, finish }: { run: Run; setRun: (r: Run) => void; finish: (r: Run) => void }) {
  const [ready, setReady] = useState(3);
  const [left, setLeft] = useState(run.secs);
  const q = run.qs[run.i];
  const answered = run.chosen !== null;
  const ok = answered && run.chosen === q.t;
  const locked = useReadLock(ready > 0 ? 0 : LOCK_MS, ready > 0 ? -1 : run.i);
  const runRef = useRef(run);
  runRef.current = run;
  const finishRef = useRef(finish);
  finishRef.current = finish;
  const over = useRef(false);
  const advT = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /* 答錯看解說的時候暫停倒數，不吃掉 60 秒 */
  const paused = useRef(false);
  const comboRef = useRef<HTMLSpanElement>(null);

  /* 預備：3、2、1 之後才開始計時 */
  useEffect(() => {
    if (ready <= 0) return;
    sfx.tick();
    const t = setTimeout(() => setReady((v) => v - 1), 650);
    return () => clearTimeout(t);
  }, [ready]);

  /* 倒數：時間到就結算（答到一半也一樣，照舊版） */
  useEffect(() => {
    if (ready > 0) return;
    sfx.click();
    let n = run.secs;
    const id = setInterval(() => {
      if (paused.current) return;
      n -= 1;
      setLeft(n);
      if (n <= 5 && n > 0) sfx.tick();
      if (n <= 0) {
        clearInterval(id);
        over.current = true;
        clearTimeout(advT.current);
        finishRef.current(runRef.current);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [ready, run.secs]);
  useEffect(() => () => clearTimeout(advT.current), []);

  const answer = (v: boolean) => {
    const r = runRef.current;
    if (ready > 0 || over.current || r.chosen !== null || locked) return;
    const cq = r.qs[r.i];
    const good = v === cq.t;
    logEvent({ game: "tf", question: cq.s, chosen: v ? "真" : "假", correct: cq.t ? "真" : "假", ok: good });
    const combo = good ? r.combo + 1 : 0;
    const xp = good ? 5 + (combo >= 5 ? 5 : 0) : 0;
    const gain = xp ? Math.max(1, Math.round(xp * xpMult())) : 0;
    if (good) {
      sfx.ok();
      cheer(document.querySelector(`[data-tf="${v ? 1 : 0}"]`), gain);
      if (combo === 5 || (combo > 5 && combo % 5 === 0)) setTimeout(() => { burstFrom(comboRef.current, 18, 110); sfx.badge(); }, 200);
    } else sfx.bad();
    const next: Run = { ...r, chosen: v, correct: r.correct + (good ? 1 : 0), combo, maxCombo: Math.max(r.maxCombo, combo), wrong: good ? r.wrong : [...r.wrong, cq], gain };
    setRun(next);
    if (xp) addXP(xp, "", true);
    /* 答對 0.6 秒後換下一句；答錯停 2.5 秒看解說（倒數暫停，點一下可以跳過）。
       題目用完就把這個階層的題庫洗牌接在後面 */
    if (!good) paused.current = true;
    advT.current = setTimeout(goNext, good ? 600 : 2500);
  };
  const goNext = () => {
    clearTimeout(advT.current);
    paused.current = false;
    if (over.current) return;
    const cur = runRef.current;
    if (cur.chosen === null) return;
    const qs = cur.i + 1 >= cur.qs.length ? cur.qs.concat(shuffle(pool(cur.tier))) : cur.qs;
    setRun({ ...cur, qs, i: cur.i + 1, chosen: null });
  };
  const answerRef = useRef(answer);
  answerRef.current = answer;

  /* 鍵盤：← / 1 / O 是真的，→ / 2 / X 是假的 */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (["arrowleft", "1", "o", "t"].includes(k)) { e.preventDefault(); answerRef.current(true); }
      else if (["arrowright", "2", "x", "f"].includes(k)) { e.preventDefault(); answerRef.current(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const hot = ready <= 0 && left <= 5;
  const warn = ready <= 0 && left <= 10;
  const off = answered || locked || ready > 0;
  const btn = (v: boolean) => {
    const hue: Hue = v ? "sky" : "coral";
    const I = v ? Circle : X;
    const state = !answered ? "" : run.chosen === v ? (ok ? "boing" : "shake") : "opacity-40";
    return (
      <button data-tf={v ? 1 : 0} onClick={() => answer(v)} disabled={off} aria-label={v ? "真的" : "假的"}
        className={`btn-3d flex h-28 flex-col items-center justify-center gap-1 rounded-[28px] font-display text-[26px] transition-opacity ${HUE[hue].solid} ${state} ${!answered && (locked || ready > 0) ? "opacity-60" : ""}`}
        style={edge(hue)}>
        <I size={40} weight="bold" />{v ? "真的" : "假的"}
      </button>
    );
  };

  return (
    <div className="mx-auto max-w-2xl pb-10">
      {/* 計時列：秒數、剩餘時間條、答對數排成一行 */}
      <div className="flex items-center gap-3">
        <span className={`num flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1 text-[20px] font-semibold ${hot ? "pulse-ng bg-ng text-white" : warn ? "bg-ng-50 text-ng-700" : "bg-white text-ink shadow-card"}`} aria-live="off">
          <Timer size={20} weight="bold" />{ready > 0 ? run.secs : left}<span className="text-[13px] font-medium">秒</span>
        </span>
        <div className="h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-white shadow-[inset_0_0_0_2px_var(--color-line)]" aria-hidden>
          <div className={`h-full rounded-full transition-[width] duration-1000 ease-linear ${warn ? "bg-ng" : "bg-grape"}`} style={{ width: `${((ready > 0 ? run.secs : left) / run.secs) * 100}%` }} />
        </div>
        <span className="num flex shrink-0 items-center gap-1 rounded-full bg-ok-50 px-2.5 py-0.5 text-[17px] font-semibold text-ok-700" aria-label={`答對 ${run.correct} 題`}><CheckCircle size={18} weight="fill" />{run.correct}</span>
      </div>

      {ready > 0 ? (
        <div className="mt-5 grid min-h-[220px] place-items-center rounded-[28px] border-[3px] border-line bg-white shadow-card" role="status">
          <div className="text-center">
            <p className="text-[15px] text-ink-3">準備好了嗎</p>
            <p key={ready} className="num pop mt-1 text-[84px] font-semibold leading-none text-grape">{ready}</p>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-5 flex min-h-8 items-center justify-between gap-2 px-1">
            <p className="num text-[15px] text-ink-3">第 {run.i + 1} 句</p>
            {run.combo > 1 && (
              <span ref={comboRef} key={run.combo} className={`combo-pop flex items-center gap-1 rounded-full px-2.5 py-0.5 font-display ${run.combo >= 5 ? "bg-gold text-ink" : "bg-gold-50 text-gold-700"}`}>
                <Fire size={18} weight="fill" className={`flicker ${run.combo >= 5 ? "text-white" : "text-coral"}`} />連對 <span className="num text-[18px] font-bold">{run.combo}</span>
              </span>
            )}
          </div>
          <div key={run.i}
            className={`rise relative mt-2 flex min-h-[220px] flex-col items-center justify-center rounded-[28px] border-[3px] px-5 py-7 text-center transition-colors ${!answered ? "border-line bg-white shadow-card" : ok ? "boing border-ok bg-ok-50" : "shake border-ng bg-ng-50"}`}>
            {answered && (
              <span className={`pop absolute -top-4 right-4 flex rotate-6 items-center gap-1 rounded-full px-3 py-1 font-display text-[16px] text-white shadow-[0_3px_0_rgb(0_0_0/0.12)] ${ok ? "bg-ok" : "bg-ng"}`}>
                {ok ? <CheckCircle size={18} weight="fill" /> : <XCircle size={18} weight="fill" />}{ok ? "答對" : "答錯"}
              </span>
            )}
            <p className="font-display text-[24px] leading-[1.5] sm:text-[27px]">{q.s}</p>
            {answered && (
              <p className="rise mt-3 text-[16px] leading-relaxed text-ink-2" aria-live="polite">
                <b className={ok ? "text-ok-700" : "text-ng-700"}>{q.t ? "是真的" : "是假的"}</b>：{q.e}
              </p>
            )}
            {answered && !ok && (
              <button type="button" onClick={goNext} className="mt-3 inline-flex min-h-10 items-center gap-1 rounded-full border-[2.5px] border-ink bg-white px-4 font-display text-[15px]">
                看懂了，下一句<ArrowRight size={16} weight="bold" />
              </button>
            )}
          </div>
        </>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3" role="group" aria-label="作答">
        {btn(true)}
        {btn(false)}
      </div>
      <p className="mt-4 hidden text-center text-[13px] text-ink-3 sm:block">鍵盤：← 真的　→ 假的</p>
    </div>
  );
}

function Result({ r, again }: { r: Done; again: () => void }) {
  const b = BADGE[r.tier];
  const badge = BADGES.find((x) => x.id === b.id);
  const n = r.correct;
  const stars = n >= b.at ? 3 : n >= 10 ? 2 : 1;
  const sticker = n >= 15 ? "qingzhu" : n >= 10 ? "xinkule" : "jiayou";
  const title = n >= b.at ? `達成「${badge?.name ?? "真假快手"}」徽章條件` : n >= 10 ? "很不錯，再快一點就能拿徽章" : "時間到，看看下面的解說再來一次";
  return (
    <>
      <ResultScreen sticker={sticker} label={`${G.name} · ${tierInfo(r.tier).name} · ${r.secs} 秒內答對`} score={n} stars={stars} title={title} onAgain={again}
        note={<>
          <p className="num flex flex-wrap items-center justify-center gap-x-2">
            <span>最佳紀錄 {r.best} 題</span>
            {r.isNew && <span className="pop rounded-full bg-gold px-2 py-0.5 text-[13px] font-semibold text-ink">新紀錄</span>}
          </p>
          <p className="num mt-1">答錯 {r.wrong.length} 題 · 最多連對 {r.maxCombo} 題{n < b.at ? ` · 答對 ${b.at} 題可拿徽章` : ""}</p>
        </>} />
      {r.wrong.length > 0 ? (
        <section className="rise mx-auto mt-8 max-w-md" aria-labelledby="tf-rev" style={{ animationDelay: "200ms" }}>
          <h2 id="tf-rev" className="px-1 font-display text-[20px]">答錯的句子，再看一次</h2>
          <ul className="mt-3 space-y-2.5">
            {r.wrong.map((q, k) => (
              <li key={k} className="rounded-[22px] border-2 border-line bg-white p-3.5 text-[15px] leading-relaxed">
                <p className="font-display text-[17px]">「{q.s}」</p>
                <p className="mt-1 text-ink-2">
                  <span className={`mr-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[13px] font-semibold ${q.t ? "bg-sky text-white" : "bg-coral text-ink"}`}>
                    {q.t ? <Circle size={13} weight="bold" /> : <X size={13} weight="bold" />}{q.t ? "真的" : "假的"}
                  </span>
                  {q.e}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : n > 0 ? (
        <p className="mt-6 text-center font-display text-[18px] text-ok-700">全部答對，太強了</p>
      ) : null}
    </>
  );
}
