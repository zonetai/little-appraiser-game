"use client";
/* 找鄰居（比較法）：從成交案例裡挑出和勘估標的最像的（初階三選一、中階五選一、進階六選三）。
   規則照舊版 app.js＋tiers.js：出題方式、XP（初階／中階 15、進階 20）、累計答對存 compCorrect（中階以上存在 t.mid／t.adv）。
   舊版一題接一題，新版一局 10 題。 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { Icon } from "@phosphor-icons/react";
import { CalendarBlank, Check, CheckCircle, Hourglass, MagnifyingGlass, MapPin, Ruler, Target, Trophy } from "@phosphor-icons/react";
import { tierInfo, type GameState, type TierId } from "@/lib/content";
import { GAMES } from "@/lib/game/games";
import { addXP, checkBadges, logEvent, tierOf, toast, update, useGame, useHydrated, xpMult } from "@/lib/game/store";
import { sfx } from "@/lib/game/sfx";
import type { Hue } from "@/lib/ui/hue";
import { MASCOT, NG_FACES, OK_FACES, pick } from "@/lib/ui/mascot";
import { logQuestion, makeComp, whyNot, type Cand, type CompQ, type Subj } from "@/lib/games/comp";
import { CornerTag, Glyph, TYPE_ICON, cardTone, type CardState } from "@/components/games/price/house";
import { Dots, Explain, GameHeader, LockBar, ModeTile, NextBar, ResultScreen, cheer, starsFor, useReadLock } from "@/components/game/ui";

const G = GAMES.find((g) => g.id === "comp")!;
const ROUND = 10;
const lockMs = (t: TierId) => (t === "basic" ? 1800 : 3000);
const correctOf = (s: GameState, t: TierId) => (t === "basic" ? s.compCorrect : s.t[t]?.compCorrect || 0);

type Run = {
  tier: TierId; i: number; q: CompQ; picked: number[]; done: boolean; ok: boolean; score: number;
  results: (boolean | null)[]; face: string; gain: number;
};

export default function Comp() {
  const [run, setRun] = useState<Run | null>(null);
  const [done, setDone] = useState<Run | null>(null);

  const start = useCallback(() => {
    const tier = tierOf();
    sfx.click();
    setDone(null);
    setRun({ tier, i: 0, q: makeComp(tier), picked: [], done: false, ok: false, score: 0, results: Array(ROUND).fill(null), face: "normal", gain: 0 });
    window.scrollTo({ top: 0 });
  }, []);
  const finish = useCallback((r: Run) => {
    checkBadges();
    setRun(null); setDone(r);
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
  const say = tier === "basic" ? "估價師要估一間房子，先找最近賣掉、條件最像的「鄰居」來比。從三個案例裡挑出最像的。"
    : tier === "mid" ? "中階有五個案例，差異都很小。地區、類型不同是硬傷，屋齡、面積、成交時間也要比。"
    : "估價技術規則要求至少三個比較標的。進階要從六個案例裡選出最適合的三個。";
  const desc = tier === "adv" ? `一局 ${ROUND} 題，六選三。三個全對 +20 XP。` : `一局 ${ROUND} 題，${tier === "mid" ? "五選一" : "三選一"}。答對 +15 XP。`;
  const tips: [Icon, Hue, string][] = [[MapPin, "sky", "同地區"], [TYPE_ICON["電梯大樓"], "sun", "同類型"], [Hourglass, "grape", "屋齡接近"], [Ruler, "teal", "面積接近"], [CalendarBlank, "coral", "最近成交"]];
  return (
    <div>
      <GameHeader title={G.name} hue={G.hue} Icon={G.Icon} tier={tierInfo(tier).name} face="normal" say={say} />
      <div className="rise mt-6 grid gap-4 sm:max-w-md" style={{ animationDelay: "80ms" }}>
        <ModeTile hue="sun" Icon={MagnifyingGlass} title="開始找鄰居" desc={desc} onClick={start}
          best={ready ? `累計答對 ${correctOf(S, tier)} 題` : ""} />
      </div>
      <section className="rise mt-8" style={{ animationDelay: "140ms" }} aria-labelledby="tips-h">
        <h2 id="tips-h" className="px-1 font-display text-[20px]">好鄰居的條件</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {tips.map(([I, h, t]) => (
            <li key={t} className="flex items-center gap-1.5 rounded-full bg-white py-1 pl-1 pr-3 text-[15px] shadow-card"><Glyph I={I} hue={h} size={28} />{t}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/* 勘估標的：要估價的那間 */
function SubjectCard({ s }: { s: Subj }) {
  const T = TYPE_ICON[s.type];
  const items: [Icon, Hue, string, string][] = [[MapPin, "sky", "地區", s.d], [T, "sun", "類型", s.type], [Hourglass, "grape", "屋齡", `${s.age} 年`], [Ruler, "teal", "面積", `${s.area} 坪`]];
  return (
    <section className="mt-4 rounded-[26px] border-2 border-sun/50 bg-sun-50 p-3 sm:p-4" aria-label="要估價的房子">
      <div className="flex items-center gap-2.5">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-coral text-white shadow-[0_3px_0_var(--color-coral-700)]"><Target size={26} weight="fill" /></span>
        <div>
          <p className="font-display text-[19px] leading-tight">要估價的房子</p>
          <p className="text-[13px] text-ink-2">勘估標的</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {items.map(([I, h, label, v]) => (
          <div key={label} className="flex min-w-0 items-center gap-2 rounded-2xl bg-white px-2 py-1.5">
            <Glyph I={I} hue={h} size={30} />
            <span className="min-w-0 leading-tight">
              <span className="block text-[12px] text-ink-3">{label}</span>
              <span className="block truncate font-display text-[17px]">{v}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

/* 成交案例卡：答完後，和標的差太多的條件會標紅 */
function CandCard({ c, k, state, locked, onClick, tag, flags }:
  { c: Cand; k: number; state: CardState; locked: boolean; onClick: () => void; tag?: React.ReactNode; flags: Set<string> | null }) {
  const T = TYPE_ICON[c.type];
  const open = state === "idle" || state === "sel";
  const bad = (key: string) => (flags?.has(key) ? "rounded-md bg-ng-50 px-1 font-semibold text-ng-700" : "");
  const items: [string, Icon, Hue, string, string][] = [
    ["d", MapPin, "sky", "地區", c.d], ["age", Hourglass, "grape", "屋齡", `${c.age} 年`], ["area", Ruler, "teal", "面積", `${c.area} 坪`], ["when", CalendarBlank, "coral", "成交", c.when],
  ];
  return (
    <button data-cand={k} onClick={onClick} disabled={!open || locked} aria-pressed={state === "sel" || undefined} aria-label={`案例 ${k + 1}`}
      className={`relative flex min-w-0 flex-col rounded-[22px] border-2 p-2.5 text-left transition-opacity sm:p-3 ${cardTone(state, locked && state === "idle")}`}>
      {tag}
      <span className="flex items-center gap-2">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-sun text-white shadow-[0_3px_0_var(--color-sun-700)]"><T size={24} weight="fill" /></span>
        <span className="min-w-0">
          <span className="num block font-display text-[18px] leading-tight">案例 {k + 1}</span>
          <span className={`block truncate text-[13px] text-ink-2 ${bad("type")}`}>{c.type}</span>
        </span>
      </span>
      <span className="mt-2 grid gap-1">
        {items.map(([key, I, h, label, v]) => (
          <span key={key} className="flex min-w-0 items-center gap-1.5 text-[15px] leading-tight">
            <Glyph I={I} hue={h} size={24} />
            <span className="shrink-0 text-[12px] text-ink-3">{label}</span>
            <span className={`min-w-0 truncate ${bad(key)}`}>{v}</span>
          </span>
        ))}
      </span>
    </button>
  );
}

function Play({ run, setRun, finish }: { run: Run; setRun: (r: Run) => void; finish: (r: Run) => void }) {
  const S = useGame();
  const { tier, q } = run;
  const adv = tier === "adv";
  const ms = lockMs(tier);
  const locked = useReadLock(ms, run.i);
  const exRef = useRef<HTMLDivElement>(null);

  /* 答完：記錄、累計答對、XP、徽章（順序同舊版） */
  const settle = (picked: number[]) => {
    const ok = adv ? q.correct.every((i) => picked.includes(i)) : q.correct.includes(picked[0]);
    const nums = (a: number[]) => a.map((i) => i + 1).sort((x, y) => x - y).join(",");
    logEvent({
      game: "comp", question: logQuestion(tier, q.subj), ok,
      chosen: adv ? nums(picked) : `案例 ${picked[0] + 1}`, correct: adv ? nums(q.correct) : `案例 ${q.correct[0] + 1}`,
    });
    const xp = ok ? (adv ? 20 : 15) : 0;
    const gain = xp ? Math.max(1, Math.round(xp * xpMult())) : 0;
    if (ok) {
      update((x) => {
        if (tier === "basic") x.compCorrect++;
        else { const t = (x.t[tier] = x.t[tier] || {}); t.compCorrect = (t.compCorrect || 0) + 1; }
      });
      sfx.ok();
      cheer(document.querySelector(`[data-cand="${q.correct[0]}"]`), gain);
    } else sfx.bad();
    const results = run.results.slice(); results[run.i] = ok;
    setRun({ ...run, picked, done: true, ok, score: run.score + (ok ? 1 : 0), results, face: pick(ok ? OK_FACES : NG_FACES), gain });
    if (xp) addXP(xp, "", true);
    checkBadges();
    setTimeout(() => exRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 120);
  };

  const tap = (k: number) => {
    if (run.done || locked) return;
    if (!adv) return settle([k]);
    if (run.picked.includes(k)) { sfx.click(); setRun({ ...run, picked: run.picked.filter((x) => x !== k) }); return; }
    if (run.picked.length >= 3) { toast("最多選三個，先取消一個再選", "info"); return; }
    sfx.click();
    setRun({ ...run, picked: [...run.picked, k] });
  };
  const confirm = () => {
    if (run.done || run.picked.length !== 3) return;
    settle(run.picked);
  };
  const tapRef = useRef(tap);
  tapRef.current = tap;
  const confirmRef = useRef(confirm);
  confirmRef.current = confirm;

  const next = () => {
    sfx.click();
    if (run.i + 1 >= ROUND) return finish(run);
    setRun({ ...run, i: run.i + 1, q: makeComp(tier), picked: [], done: false, ok: false });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const nextRef = useRef(next);
  nextRef.current = next;

  /* 鍵盤：數字鍵選案例；進階 Enter 確認；答完 Enter 下一題 */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = "123456".indexOf(e.key);
      if (!run.done && k >= 0 && k < q.cands.length) { e.preventDefault(); tapRef.current(k); }
      else if (e.key === "Enter") {
        if (run.done) { e.preventDefault(); nextRef.current(); }
        else if (adv) { e.preventDefault(); confirmRef.current(); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [run.done, q.cands.length, adv]);

  const stateOf = (k: number): CardState => {
    if (!run.done) return run.picked.includes(k) ? "sel" : "idle";
    if (q.correct.includes(k)) return "right";
    return run.picked.includes(k) ? "wrong" : "plain";
  };
  const tagOf = (k: number) => {
    if (!run.done) return run.picked.includes(k) ? <CornerTag tone="sun"><Check size={14} weight="bold" />選入</CornerTag> : undefined;
    if (q.correct.includes(k)) return <CornerTag tone="ok"><Check size={14} weight="bold" />{adv ? "該選" : "最像"}</CornerTag>;
    return undefined;
  };
  const why = q.cands.map((c) => whyNot(tier, c, q.subj));
  const hit = run.picked.filter((i) => q.correct.includes(i)).length;
  const last = run.i + 1 >= ROUND;
  const ask = tier === "basic" ? "用「比較法」，從三個成交案例中選出最像的那一個。"
    : tier === "mid" ? "五個案例差異很小。用「比較法」選出最像的一個。"
    : "從六個案例中選出最適合的三個，再按確認。";

  return (
    <div className="mx-auto max-w-3xl pb-28">
      <Dots results={run.results} i={run.i} />
      <div className="mt-3 flex items-center gap-2 text-[15px]">
        <span className="num font-semibold">第 {run.i + 1} <span className="font-normal text-ink-3">/ {ROUND} 題</span></span>
        <span className="ml-auto flex items-center gap-2">
          <span className="num flex items-center gap-1 rounded-full bg-ok-50 px-2.5 py-0.5 font-semibold text-ok-700"><CheckCircle size={17} weight="fill" />{run.score}</span>
          <span className="num flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 font-semibold text-ink-2 shadow-card" title="累計答對"><Trophy size={16} weight="fill" className="text-gold" />{correctOf(S, tier)}</span>
        </span>
      </div>

      <h1 key={run.i} className="rise mt-5 font-display text-[22px] leading-[1.5] sm:text-[25px]">{ask}</h1>
      {adv && <p className="mt-1 text-[14px] text-ink-2">估價技術規則要求至少三個比較標的。</p>}
      <SubjectCard s={q.subj} />
      <LockBar ms={ms} locked={locked && !run.done} runKey={run.i} />

      <div key={"c" + run.i} className="rise mt-6 grid grid-cols-2 gap-x-2.5 gap-y-4 sm:grid-cols-3 sm:gap-4" role="group" aria-label="成交案例">
        {q.cands.map((c, k) => (
          <CandCard key={k} c={c} k={k} state={stateOf(k)} locked={locked && !run.done} onClick={() => tap(k)} tag={tagOf(k)}
            flags={run.done ? new Set(why[k].map((w) => w.key)) : null} />
        ))}
      </div>

      {run.done && (
        <Explain innerRef={exRef} ok={run.ok} face={run.face} gain={run.gain}
          title={adv ? (run.ok ? "三個全對" : `選對 ${hit} 個，正確是案例 ${q.correct.map((i) => i + 1).sort((x, y) => x - y).join("、")}`)
            : run.ok ? "答對了" : `最像的是案例 ${q.correct[0] + 1}`}>
          <p><b>{MASCOT}這樣想：</b>
            {tier === "basic" ? "比較法要選「同地區、同類型、屋齡接近、面積接近、最近成交」的案例，差一點點沒關係，之後再做「調整」。"
              : tier === "mid" ? "差異越小越好，但「地區／類型」不同是硬傷，屋齡差 8 年以上、面積差 12 坪以上、成交超過一年也都要扣分。" : null}
          </p>
          <ul className="mt-1.5 space-y-1">
            {q.cands.map((c, k) => {
              const good = q.correct.includes(k);
              if (good && !adv) return null;
              return (
                <li key={k} className="flex items-start gap-1.5">
                  <span className={`num mt-1 grid size-5 shrink-0 place-items-center rounded-md text-[12px] font-semibold text-white ${good ? "bg-ok" : "bg-ink-3"}`}>{k + 1}</span>
                  <span>案例 {k + 1}：{why[k].map((w) => w.text).join("、") || (adv ? "條件最接近" : "條件接近")}</span>
                </li>
              );
            })}
          </ul>
        </Explain>
      )}

      {adv && !run.done && (
        <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-paper via-paper/95 to-paper/0 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-6">
          <button onClick={confirm} disabled={run.picked.length !== 3}
            className={`btn-3d relative mx-auto flex h-14 w-full max-w-2xl items-center justify-center gap-2 rounded-2xl font-display text-[20px] text-white transition-colors ${run.picked.length === 3 ? "bg-brand" : "bg-ink-3/60"}`}
            style={run.picked.length === 3 ? undefined : ({ "--edge": "var(--color-ink-3)" } as React.CSSProperties)}>
            <CheckCircle size={22} weight="fill" />確認這三個<span className="num">（已選 {run.picked.length}/3）</span>
          </button>
        </div>
      )}
      {run.done && <NextBar onClick={next} label={last ? "看結果" : "下一題"} />}
    </div>
  );
}

function Result({ r, again }: { r: Run; again: () => void }) {
  const S = useGame();
  const rate = r.score / ROUND;
  const sticker = rate >= 0.8 ? "qingzhu" : rate >= 0.6 ? "xinkule" : "jiayou";
  const title = rate >= 0.9 ? "很會找鄰居，比較法學起來了" : rate >= 0.8 ? "很棒，繼續保持" : rate >= 0.6 ? "不錯，先看地區和類型再比細節" : "沒關係，先找同地區、同類型的";
  return (
    <ResultScreen sticker={sticker} label={`${G.name} · ${tierInfo(r.tier).name}`} score={r.score} of={ROUND} stars={starsFor(rate)} title={title} onAgain={again}
      note={<>
        <div className="mx-auto flex max-w-xs justify-center gap-1">{r.results.map((x, i) => <span key={i} className={`h-2.5 flex-1 rounded-full ${x ? "bg-ok" : "bg-ng/70"}`} />)}</div>
        <p className="num mt-3">累計答對 {correctOf(S, r.tier)} 題</p>
      </>} />
  );
}
