"use client";
/* 價格猜猜樂：看三個成交案例（進階四個，其中一個要剔除）和它們跟標的的差異，用比較法估出標的每坪單價。
   規則與計分照舊版 app.js＋tiers.js：每題獨立計分（0–3 星，XP = 星數 × 20），3 星次數記在 est3。
   新版多一個「休息一下」：把這次玩的幾題整理成一張結算。 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Coffee, MapPin, PaperPlaneTilt, Prohibit, Star, Target, TrendDown, TrendUp, Warning } from "@phosphor-icons/react";
import { EST_FEATS, tierInfo, type TierId } from "@/lib/content";
import { addXP, checkBadges, logEvent, tierOf, tstat, update, useGame, useHydrated, xpMult } from "@/lib/game/store";
import { sfx } from "@/lib/game/sfx";
import { EST_START, adjText, adjusted, avgAdjusted, estNew, estScore, estTh, featPct, type EstComp, type EstQ } from "@/lib/games/estimate";
import { burstFrom, floatText, replay } from "@/lib/ui/fx";
import { HUE, type Hue } from "@/lib/ui/hue";
import { MASCOT, NG_FACES, OK_FACES, pick } from "@/lib/ui/mascot";
import { Explain, GameHeader, LockBar, ModeTile, NextBar, ResultScreen, StarRow, starsFor, useReadLock } from "@/components/game/ui";
import { PriceSlider } from "@/components/games/estimate/PriceSlider";

type Res = { v: number; err: number; stars: number; gain: number; face: string };
type Run = { tier: TierId; q: EstQ; i: number; v: number; res: Res | null; hist: number[] };

const VERDICT = ["差太多了", "還不錯", "很接近", "神準"];
const CASE_HUE: Hue[] = ["sun", "grape", "leaf", "coral"];
const lockFor = (t: TierId) => (t === "basic" ? 2500 : 4000);
const edge = (h: Hue) => ({ "--edge": HUE[h].edge }) as React.CSSProperties;

export default function Estimate() {
  const [run, setRun] = useState<Run | null>(null);
  const [done, setDone] = useState<Run | null>(null);

  const start = useCallback(() => {
    const tier = tierOf();
    sfx.click();
    setDone(null);
    setRun({ tier, q: estNew(tier), i: 0, v: EST_START, res: null, hist: [] });
    window.scrollTo({ top: 0 });
  }, []);
  const stop = useCallback((r: Run) => {
    sfx.click();
    setRun(null);
    if (r.hist.length) setDone(r);
    window.scrollTo({ top: 0 });
  }, []);

  if (run) return <Play run={run} setRun={setRun} stop={stop} />;
  if (done) return <Result r={done} again={start} menu={() => setDone(null)} />;
  return <Menu start={start} />;
}

function Menu({ start }: { start: () => void }) {
  const S = useGame();
  const ready = useHydrated();
  const tier = ready ? tierOf(S) : "basic";
  const ti = tierInfo(tier);
  const t = tstat(S);
  const est3 = ready ? (tier === "basic" ? S.est3 : t.est3 || 0) : 0;
  const played = ready ? (tier === "basic" ? S.estPlayed : t.estPlayed || 0) : 0;
  const say = tier === "adv" ? "四個案例中有一個「不正常交易」要剔除。先找出不能用的案例，再反推其他案例。"
    : tier === "mid" ? "每個案例有兩項差異，兩個差異都要反推。3 星要誤差 3% 內。"
    : "用「比較法」估出標的每坪多少萬元。先看三個案例和它們與標的的差異，再拉動滑桿。";
  const steps = [
    { Icon: MapPin, h: "sky" as Hue, t: "看標的", d: "要估的房子" },
    { Icon: Target, h: "sun" as Hue, t: "反推案例", d: "把差異調回來" },
    { Icon: Star, h: "leaf" as Hue, t: "拉滑桿", d: "越準星星越多" },
  ];
  return (
    <div>
      <GameHeader title="價格猜猜樂" hue="sky" Icon={Target} tier={ti.name} face="smirk" say={say} />
      <div className="rise mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2" style={{ animationDelay: "80ms" }}>
        <ModeTile hue="sky" Icon={Target} title="開始估價" desc={`一題一間房子，誤差 ${Math.round(estTh(tier)[0] * 100)}% 內拿 3 顆星。`} onClick={start}
          best={ready ? `3 星 ${est3} 次 · 已玩 ${played} 次` : ""} />
        <ol className="grid grid-cols-3 gap-2 self-stretch">
          {steps.map((s, k) => (
            <li key={k} className="flex flex-col items-center justify-center rounded-[24px] bg-white px-1.5 py-3.5 text-center shadow-card">
              <span className={`grid size-11 place-items-center rounded-2xl ${HUE[s.h].soft} ${HUE[s.h].ink}`}><s.Icon size={26} weight="duotone" /></span>
              <span className="mt-1.5 font-display text-[16px]"><span className="num mr-0.5 text-ink-3">{k + 1}</span>{s.t}</span>
              <span className="text-[12px] leading-snug text-ink-3">{s.d}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/* 一個成交案例：價格＋跟標的比的差異；送出後顯示反推結果（異常交易蓋「剔除」章） */
function CompCard({ c, k, reveal }: { c: EstComp; k: number; reveal: boolean }) {
  const h = HUE[CASE_HUE[k % 4]];
  return (
    <div className={`relative overflow-hidden rounded-[22px] border-2 bg-white p-3 ${c.outlier ? "border-sun/60" : "border-line"}`}>
      <div className="flex items-center gap-2.5">
        <span className={`num grid size-9 shrink-0 place-items-center rounded-xl text-[17px] font-semibold ${h.solid}`}>{c.name}</span>
        <span className="font-display text-[17px]">案例 {c.name}</span>
        <span className="num ml-auto text-[20px] font-semibold">{c.price}<span className="ml-0.5 text-[13px] font-normal text-ink-3">萬／坪</span></span>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {c.outlier ? (
          <span className="flex items-center gap-1 rounded-xl bg-sun-50 px-2 py-1 text-[14px] font-medium text-sun-700"><Warning size={16} weight="fill" className="shrink-0" />{c.note}</span>
        ) : c.feats.map((i) => {
          const up = EST_FEATS[i].adj > 0;
          return (
            <span key={i} className={`flex items-center gap-1 rounded-xl px-2 py-1 text-[14px] leading-snug ${up ? "bg-leaf-50 text-leaf-700" : "bg-coral-50 text-coral-700"}`}>
              {up ? <TrendUp size={16} weight="bold" className="shrink-0" /> : <TrendDown size={16} weight="bold" className="shrink-0" />}
              <span>{EST_FEATS[i].label}<span className="num ml-1 font-semibold">{featPct(EST_FEATS[i].adj)}</span></span>
            </span>
          );
        })}
      </div>
      {reveal && !c.outlier && (
        <p className="pop num mt-2 rounded-xl bg-ok-50 px-2.5 py-1 text-[14px] text-ok-700">反推 {adjText(c)} <span className="whitespace-nowrap">≈ <b className="text-[16px]">{adjusted(c).toFixed(1)}</b> 萬</span></p>
      )}
      {reveal && c.outlier && (
        <p className="pop mt-2 flex items-center gap-1.5 rounded-xl bg-ng-50 px-2.5 py-1 font-display text-[16px] text-ng-700">
          <Prohibit size={18} weight="bold" />不正常交易，剔除不用
        </p>
      )}
    </div>
  );
}

function Play({ run, setRun, stop }: { run: Run; setRun: (r: Run) => void; stop: (r: Run) => void }) {
  const S = useGame();
  const { q, tier, res } = run;
  const answered = res !== null;
  const lockMs = lockFor(tier);
  const locked = useReadLock(lockMs, run.i);
  const valueRef = useRef<HTMLSpanElement>(null);
  const revealRef = useRef<HTMLDivElement>(null);
  const starsRef = useRef<HTMLDivElement>(null);
  const runRef = useRef(run);
  runRef.current = run;
  const setV = (f: (x: number) => number) => { const r = runRef.current; if (!r.res) setRun({ ...r, v: f(r.v) }); };

  const submit = () => {
    if (answered || locked) return;
    const v = run.v;
    const { err, stars } = estScore(v, q);
    logEvent({ game: "estimate", question: `${q.subj.zone} ${q.subj.type} ${q.subj.age}年 ${q.subj.area}坪`, chosen: v.toFixed(1) + " 萬/坪", correct: q.P + " 萬/坪", ok: stars >= 2, extra: { errPct: Math.round(err * 100), stars } });
    update((x) => {
      const ts = (tier === "basic" ? x : (x.t[tier] = x.t[tier] || {})) as Record<string, number>;
      ts.estPlayed = (ts.estPlayed || 0) + 1;
      if (stars === 3) ts.est3 = (ts.est3 || 0) + 1;
    });
    if (stars >= 2) sfx.ok(); else sfx.bad();
    const gain = stars ? Math.max(1, Math.round(stars * 20 * xpMult())) : 0;
    if (stars) addXP(stars * 20, "", true);
    checkBadges();
    setRun({ ...run, res: { v, err, stars, gain, face: pick(stars >= 2 ? OK_FACES : NG_FACES) }, hist: [...run.hist, stars] });
    /* 特效：星星越多噴越多；差太多就搖一下 */
    replay(valueRef.current, stars >= 2 ? "boing" : "shake");
    setTimeout(() => {
      revealRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      if (stars === 0) replay(revealRef.current, "shake");
    }, 60);
    setTimeout(() => {
      const el = starsRef.current;
      if (stars >= 2) burstFrom(el, stars === 3 ? 26 : 14, stars === 3 ? 170 : 110);
      if (stars === 3) sfx.badge();
      if (gain) floatText(el, `+${gain} XP`);
    }, 700);
  };
  const submitRef = useRef(submit);
  submitRef.current = submit;

  const next = () => {
    sfx.click();
    setRun({ ...run, q: estNew(tier), i: run.i + 1, v: EST_START, res: null });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const nextRef = useRef(next);
  nextRef.current = next;

  /* 鍵盤：Enter 送出／下一題（方向鍵直接調滑桿） */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.key !== "Enter") return;
      if ((e.target as HTMLElement | null)?.tagName === "BUTTON") return;
      e.preventDefault();
      if (answered) nextRef.current(); else submitRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answered]);

  const ts = tstat(S);
  const est3 = tier === "basic" ? S.est3 : ts.est3 || 0;
  const starSum = run.hist.reduce((a, b) => a + b, 0);
  const th = estTh(tier);
  const valid = q.comps.filter((c) => !c.outlier);
  const out = q.outlier >= 0 ? q.comps[q.outlier] : null;
  return (
    <div className="mx-auto max-w-2xl pb-28">
      <div className="flex items-center gap-2 text-[15px]">
        <span className="num font-semibold">第 {run.i + 1} 題</span>
        {tier !== "basic" && <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[12px] font-semibold text-sky-700">{tierInfo(tier).name}</span>}
        <span className="num flex items-center gap-1 rounded-full bg-gold-50 px-2.5 py-0.5 font-semibold text-gold-700" title="這次拿到的星星"><Star size={16} weight="fill" />{starSum}</span>
        <button onClick={() => stop(run)} className="pillow ml-auto flex items-center gap-1 rounded-full px-3 py-1 text-[14px] font-semibold text-ink-2">
          <Coffee size={17} weight="bold" />休息一下
        </button>
      </div>

      <h1 key={run.i} className="rise mt-4 font-display text-[22px] leading-[1.5] sm:text-[25px]">
        {tier === "adv" ? "先剔除不能用的案例，再反推其他案例，估出標的每坪多少萬元。" : tier === "mid" ? "每個案例的兩個差異都要反推，估出標的每坪多少萬元。" : "用比較法估出標的每坪多少萬元。"}
      </h1>

      {/* 勘估標的 */}
      <div key={"s" + run.i} className="rise mt-4 rounded-[24px] border-2 border-sky/35 bg-sky-50 p-3.5" style={{ animationDelay: "60ms" }}>
        <div className="flex items-center gap-2.5">
          <span className="btn-3d grid size-10 shrink-0 place-items-center rounded-xl bg-sky text-white" style={edge("sky")}><Target size={24} weight="fill" /></span>
          <span className="font-display text-[19px] text-sky-700">勘估標的</span>
          <span className="ml-auto text-[13px] text-sky-700/80">要估的房子</span>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[["地區", q.subj.zone], ["類型", q.subj.type], ["屋齡", `${q.subj.age} 年`], ["面積", `${q.subj.area} 坪`]].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-white px-3 py-1.5">
              <dt className="text-[12px] text-ink-3">{k}</dt>
              <dd className="num text-[16px] font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* 成交案例 */}
      <section key={"c" + run.i} className="rise mt-5" style={{ animationDelay: "120ms" }} aria-label="成交案例">
        <p className="flex flex-wrap items-center gap-x-2 px-1 text-[14px] text-ink-2">
          {q.comps.length === 4 ? "四" : "三"}個成交案例，和標的比：
          <span className="inline-flex items-center gap-0.5 text-leaf-700"><TrendUp size={14} weight="bold" />比標的好</span>
          <span className="inline-flex items-center gap-0.5 text-coral-700"><TrendDown size={14} weight="bold" />比標的差</span>
        </p>
        <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {q.comps.map((c, k) => <CompCard key={c.name} c={c} k={k} reveal={answered} />)}
        </div>
      </section>

      <LockBar ms={lockMs} locked={locked && !answered} runKey={run.i} />

      <div className="mt-5">
        <PriceSlider v={run.v} setV={setV} area={q.subj.area} disabled={answered || locked} valueRef={valueRef}
          reveal={answered ? { P: q.P, lo: q.P * (1 - th[0]), hi: q.P * (1 + th[0]) } : null} />
      </div>

      {res && (
        <>
          <div ref={revealRef} className="rise mt-5 rounded-[28px] bg-white px-4 pb-5 pt-4 text-center shadow-lift" aria-live="polite">
            <div ref={starsRef}><StarRow n={res.stars} /></div>
            <p className={`mt-2 font-display text-[28px] ${res.stars >= 2 ? "text-ok-700" : "text-ng-700"}`}>{VERDICT[res.stars]}</p>
            <p className="mt-1 text-[16px] leading-relaxed">
              你估 <b className="num">{res.v.toFixed(1)}</b> 萬，合理價格約 <b className="num text-ok-700">{q.P}</b> 萬／坪
            </p>
            <p className="num mt-0.5 text-[14px] text-ink-3">
              誤差 {Math.round(res.err * 100)}%{tier !== "basic" ? `（${tierInfo(tier).name}標準：3 星 ≤${Math.round(th[0] * 100)}%）` : ""}
            </p>
            {res.gain > 0 && <span className="num mt-2 inline-block rounded-full bg-gold-50 px-2.5 py-0.5 text-[14px] font-semibold text-gold-700">+{res.gain} XP</span>}
            <p className="num mt-2 text-[13px] text-ink-3">3 星累計 {est3} 次</p>
          </div>

          <Explain ok={res.stars >= 2} face={res.face} title={`${MASCOT}這樣算`}>
            {tier === "basic" && <p>每個案例的價格，要「反過來」把差異調整掉，才會變成標的的價格。</p>}
            <ul className="mt-1.5 space-y-1">
              {out && <li className="flex gap-1.5"><Prohibit size={18} weight="bold" className="mt-1 shrink-0 text-ng" /><span>案例 {out.name} 是不正常交易（{out.note}），<b>剔除不用</b>。</span></li>}
              {valid.map((c) => (
                <li key={c.name} className="num">案例 {c.name}：{adjText(c)} <span className="whitespace-nowrap">≈ <b>{adjusted(c).toFixed(1)}</b> 萬</span></li>
              ))}
              <li>{tier === "basic" ? "三個調整後的價格都很接近，取其平均" : "取平均"} <span className="whitespace-nowrap">≈ <b className="num">{avgAdjusted(q).toFixed(1)}</b> 萬／坪</span>{tier === "basic" ? "，就是合理的估價。" : "。"}</li>
            </ul>
            {tier === "basic" && <p className="mt-2 text-[14px] text-ink-2">小技巧：案例條件比標的「好」（+），它的價格就要往下調；比標的「差」（−），就要往上調。</p>}
          </Explain>
        </>
      )}

      {answered ? <NextBar onClick={next} label="下一題" /> : (
        <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-paper via-paper/95 to-paper/0 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-6">
          <button onClick={submit} disabled={locked}
            className="btn-3d mx-auto flex h-14 w-full max-w-2xl items-center justify-center gap-2 rounded-2xl bg-sky font-display text-[20px] text-white disabled:opacity-60"
            style={edge("sky")}>
            <PaperPlaneTilt size={22} weight="fill" />送出估價 <span className="num text-[17px] text-white/85">{run.v.toFixed(1)} 萬</span>
          </button>
        </div>
      )}
    </div>
  );
}

function Result({ r, again, menu }: { r: Run; again: () => void; menu: () => void }) {
  const S = useGame();
  const n = r.hist.length;
  const sum = r.hist.reduce((a, b) => a + b, 0);
  const rate = sum / (n * 3);
  const sticker = rate >= 0.8 ? "jingzhun" : rate >= 0.6 ? "jingda" : "jiayou";
  const title = rate >= 0.9 ? "眼光超準，很有估價師的樣子" : rate >= 0.6 ? "很接近了，繼續練習" : "沒關係，多看幾次估小泰的算法";
  const ts = r.tier === "basic" ? (S as unknown as Record<string, number>) : S.t[r.tier as "mid" | "adv"] || {};
  return (
    <ResultScreen sticker={sticker} label={`這次估了 ${n} 間房子 · 拿到的星星`} score={sum} of={n * 3} stars={starsFor(rate)} title={title} onAgain={again} onMenu={menu}
      note={<>
        <div className="mx-auto flex max-w-xs flex-wrap justify-center gap-1.5">
          {r.hist.map((x, i) => (
            <span key={i} className="flex items-center gap-px rounded-full bg-white px-1.5 py-1 shadow-card" aria-label={`第 ${i + 1} 題 ${x} 顆星`}>
              {[0, 1, 2].map((k) => <Star key={k} size={13} weight="fill" className={k < x ? "text-gold" : "text-line-2"} />)}
            </span>
          ))}
        </div>
        <p className="num mt-3">3 星累計 {ts.est3 || 0} 次 · 已玩 {ts.estPlayed || 0} 次</p>
      </>} />
  );
}
