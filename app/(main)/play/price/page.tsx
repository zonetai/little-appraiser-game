"use client";
/* 哪間比較貴？：兩間房子比「每坪」誰貴（進階：三間由貴到便宜排序）。
   規則照舊版 app.js＋tiers.js：出題差距、XP（初階 10＋連勝 5 題以上 +5、中階 12、進階 15）、
   連勝存 priceStreak／priceStreakBest（中階以上存在 t.mid／t.adv）。舊版一題接一題，新版一局 10 題，連勝跨局照算。 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { Icon } from "@phosphor-icons/react";
import {
  ChalkboardTeacher, City, Coins, Elevator, Fire, Hourglass, HouseSimple, Mountains, RoadHorizon, Smiley,
  Stairs, Subway, Tree, Trophy, Warning,
} from "@phosphor-icons/react";
import { tierInfo, type GameState, type TierId } from "@/lib/content";
import { GAMES } from "@/lib/game/games";
import { addXP, checkBadges, getState, logEvent, tierOf, update, useGame, useHydrated, xpMult } from "@/lib/game/store";
import { sfx } from "@/lib/game/sfx";
import { burstFrom } from "@/lib/ui/fx";
import type { Hue } from "@/lib/ui/hue";
import { ContentIcon } from "@/lib/ui/icons";
import { MASCOT, NG_FACES, OK_FACES, pick } from "@/lib/ui/mascot";
import { logQuestion, makeQ, perPing, reasons, type House, type PriceQ, type Reason } from "@/lib/games/price";
import { CornerTag, Glyph, TYPE_ICON, cardTone, type CardState } from "@/components/games/price/house";
import { Dots, Explain, GameHeader, LockBar, ModeTile, NextBar, ResultScreen, cheer, starsFor, useReadLock } from "@/components/game/ui";

const G = GAMES.find((g) => g.id === "price")!;
const ROUND = 10;
const L = ["A", "B", "C"];
const lockMs = (t: TierId) => (t === "adv" ? 3000 : 1800);
const ZONE_ICON: Record<string, Icon> = { 市中心: City, 近郊住宅區: HouseSimple, 偏遠郊區: Mountains };

const streakOf = (s: GameState, t: TierId) =>
  t === "basic" ? { cur: s.priceStreak, best: s.priceStreakBest } : { cur: s.t[t]?.priceStreak || 0, best: s.t[t]?.priceStreakBest || 0 };

type Run = {
  tier: TierId; i: number; q: PriceQ; picked: number[]; done: boolean; ok: boolean; score: number;
  results: (boolean | null)[]; face: string; gain: number;
};

const newQ = (tier: TierId) => makeQ(tier, streakOf(getState(), tier).cur);

export default function Price() {
  const [run, setRun] = useState<Run | null>(null);
  const [done, setDone] = useState<Run | null>(null);

  const start = useCallback(() => {
    const tier = tierOf();
    sfx.click();
    setDone(null);
    setRun({ tier, i: 0, q: newQ(tier), picked: [], done: false, ok: false, score: 0, results: Array(ROUND).fill(null), face: "normal", gain: 0 });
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
  const st = streakOf(S, tier);
  const say = tier === "basic" ? "兩間房子比一比，猜哪一間「每坪」比較貴。答完我會告訴你為什麼。"
    : tier === "mid" ? "中階多了臨路寬度和公設比，兩間只差 5% 起，要看仔細。"
    : "進階一次三間，依每坪價格由高到低點選，三個順序都對才算答對。";
  const desc = tier === "basic" ? `一局 ${ROUND} 題。答對 +10 XP，連續答對 5 題以上每題再 +5。`
    : tier === "mid" ? `一局 ${ROUND} 題。答對 +12 XP，差距只有 5% 起。`
    : `一局 ${ROUND} 題。三個順序全對 +15 XP。`;
  const tips: [Icon, Hue, string][] = [
    [City, "sky", "地點"], [Hourglass, "grape", "屋齡"], [Subway, "sky", "捷運"], [Tree, "leaf", "公園"],
    [ChalkboardTeacher, "sun", "學校"], [Warning, "coral", "嫌惡設施"], [Stairs, "teal", "樓層"],
    ...(tier !== "basic" ? ([[RoadHorizon, "grape", "臨路"], [Elevator, "teal", "公設比"]] as [Icon, Hue, string][]) : []),
  ];
  return (
    <div>
      <GameHeader title={G.name} hue={G.hue} Icon={G.Icon} tier={tierInfo(tier).name} face="normal" say={say} />
      <div className="rise mt-6 grid gap-4 sm:max-w-md" style={{ animationDelay: "80ms" }}>
        <ModeTile hue="sun" Icon={Coins} title="開始比價" desc={desc} onClick={start}
          best={ready ? `最佳連勝 ${st.best}${st.cur ? ` · 目前 ${st.cur}` : ""}` : ""} />
      </div>
      <section className="rise mt-8" style={{ animationDelay: "140ms" }} aria-labelledby="tips-h">
        <h2 id="tips-h" className="px-1 font-display text-[20px]">估價師會看這些</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {tips.map(([I, h, t]) => (
            <li key={t} className="flex items-center gap-1.5 rounded-full bg-white py-1 pl-1 pr-3 text-[15px] shadow-card"><Glyph I={I} hue={h} size={28} />{t}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

type Row = { I: Icon; hue: Hue; label: string; v: string; warn?: boolean };
/* 房子的條件列：左邊圖示，右邊小標＋內容（文字照舊版 houseHTML） */
function rows(h: House): Row[] {
  const r: Row[] = [
    { I: ZONE_ICON[h.zone.n] ?? City, hue: "sky", label: "地點", v: h.zone.n },
    { I: Hourglass, hue: "grape", label: "屋齡", v: `${h.age} 年` },
    { I: Stairs, hue: "teal", label: "樓層", v: h.floor ? `${h.floor} 樓` : "—" },
    { I: Subway, hue: "sky", label: "捷運", v: h.mrt ? "走路 3 分鐘" : "走路 20 分鐘" },
    { I: Tree, hue: "leaf", label: "公園", v: h.park ? "旁邊有公園" : "—" },
    { I: ChalkboardTeacher, hue: "sun", label: "學校", v: h.school ? "走路 5 分鐘" : "—" },
    h.bad ? { I: Warning, hue: "coral", label: "附近", v: h.bad, warn: true } : { I: Smiley, hue: "leaf", label: "附近", v: "沒有特別的" },
  ];
  if (h.road) {
    r.push({ I: RoadHorizon, hue: "grape", label: "臨路", v: `${h.road} 公尺` });
    r.push({ I: Elevator, hue: "teal", label: "公設比", v: h.type !== "透天" ? `${h.ps}%` : "—" });
  }
  return r;
}

function HouseCard({ h, k, state, locked, onClick, tag, reveal, wide }:
  { h: House; k: number; state: CardState; locked: boolean; onClick: () => void; tag?: React.ReactNode; reveal: boolean; wide: boolean }) {
  const T = TYPE_ICON[h.type];
  const open = state === "idle" || state === "sel";
  return (
    <button data-house={k} onClick={onClick} disabled={!open || locked} aria-label={`${L[k]} 房子，${h.type}`}
      className={`relative flex min-w-0 flex-col rounded-[24px] border-2 p-2.5 text-left transition-opacity sm:p-3.5 ${cardTone(state, locked && state === "idle")}`}>
      {tag}
      <span className="flex items-center gap-2">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-sun text-white shadow-[0_3px_0_var(--color-sun-700)]"><T size={26} weight="fill" /></span>
        <span className="min-w-0">
          <span className="block font-display text-[19px] leading-tight">{L[k]} 房子</span>
          <span className="block truncate text-[13px] text-ink-2">{h.type}</span>
        </span>
      </span>
      <span className={`mt-2.5 grid gap-x-3 gap-y-1.5 ${wide ? "grid-cols-2 sm:grid-cols-1" : "grid-cols-1"}`}>
        {rows(h).map((r) => (
          <span key={r.label} className="flex min-w-0 items-center gap-2">
            <Glyph I={r.I} hue={r.hue} size={28} />
            <span className="min-w-0 leading-tight">
              <span className="block text-[12px] text-ink-3">{r.label}</span>
              <span className={`block text-[15px] ${r.warn ? "font-semibold text-coral-700" : r.v === "—" ? "text-ink-3" : "text-ink"}`}>{r.v}</span>
            </span>
          </span>
        ))}
      </span>
      {reveal && (
        <span className={`pop num mt-3 block rounded-xl px-2 py-1.5 text-center text-[14px] font-semibold ${state === "right" ? "bg-ok text-white" : "bg-gold-50 text-gold-700"}`}>
          每坪約 <span className="text-[20px]">{perPing(h)}</span> 萬
        </span>
      )}
    </button>
  );
}

function ReasonList({ rs, empty }: { rs: Reason[]; empty: string }) {
  return (
    <ul className="mt-1 space-y-1.5">
      {rs.length ? rs.map((r, k) => (
        <li key={k} className="flex items-start gap-2"><ContentIcon emoji={r.ico} size={28} hue="sun" className="mt-0.5" /><span>{r.text}</span></li>
      )) : <li>{empty}</li>}
    </ul>
  );
}

function Play({ run, setRun, finish }: { run: Run; setRun: (r: Run) => void; finish: (r: Run) => void }) {
  const S = useGame();
  const { tier, q } = run;
  const adv = tier === "adv";
  const ms = lockMs(tier);
  const locked = useReadLock(ms, run.i);
  const exRef = useRef<HTMLDivElement>(null);
  const streakRef = useRef<HTMLSpanElement>(null);
  const st = streakOf(S, tier);

  /* 答完：記錄、連勝、XP、徽章（順序同舊版） */
  const settle = (ok: boolean, chosen: string, correct: string, extra: Record<string, unknown> | undefined, fromEl: Element | null, picked: number[]) => {
    logEvent({ game: "price", question: logQuestion(tier, q.hs), chosen, correct, ok, ...(extra ? { extra } : {}) });
    update((x) => {
      if (tier === "basic") { x.priceStreak = ok ? x.priceStreak + 1 : 0; x.priceStreakBest = Math.max(x.priceStreakBest, x.priceStreak); }
      else {
        const t = (x.t[tier] = x.t[tier] || {});
        t.priceStreak = ok ? (t.priceStreak || 0) + 1 : 0;
        t.priceStreakBest = Math.max(t.priceStreakBest || 0, t.priceStreak);
      }
    });
    const cur = streakOf(getState(), tier).cur;
    const xp = ok ? (tier === "basic" ? 10 + (cur >= 5 ? 5 : 0) : tier === "mid" ? 12 : 15) : 0;
    const gain = xp ? Math.max(1, Math.round(xp * xpMult())) : 0;
    if (ok) {
      sfx.ok();
      cheer(fromEl, gain);
      if (cur === 5 || (cur >= 10 && cur % 5 === 0)) setTimeout(() => { burstFrom(streakRef.current, 18, 120); sfx.badge(); }, 250);
    } else sfx.bad();
    const results = run.results.slice(); results[run.i] = ok;
    setRun({ ...run, picked, done: true, ok, score: run.score + (ok ? 1 : 0), results, face: pick(ok ? OK_FACES : NG_FACES), gain });
    if (xp) addXP(xp, "", true);
    checkBadges();
    setTimeout(() => exRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 120);
  };

  const tap = (k: number) => {
    if (run.done || locked) return;
    if (!adv) {
      const win = q.hs[0].price > q.hs[1].price ? 0 : 1;
      const diff = Math.round((q.hs[win].price / q.hs[1 - win].price - 1) * 100);
      settle(k === win, L[k], L[win], { diff }, document.querySelector(`[data-house="${k}"]`), [k]);
      return;
    }
    if (run.picked.includes(k)) return;
    const picked = [...run.picked, k];
    sfx.click();
    if (picked.length < 3) { setRun({ ...run, picked }); return; }
    const order = [0, 1, 2].sort((x, y) => q.hs[y].price - q.hs[x].price);
    const ok = order.every((v, i) => v === picked[i]);
    settle(ok, picked.map((i) => L[i]).join(">"), order.map((i) => L[i]).join(">"), undefined, document.querySelector(`[data-house="${order[0]}"]`), picked);
  };
  const tapRef = useRef(tap);
  tapRef.current = tap;

  const next = () => {
    sfx.click();
    if (run.i + 1 >= ROUND) return finish(run);
    setRun({ ...run, i: run.i + 1, q: newQ(tier), picked: [], done: false, ok: false });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const nextRef = useRef(next);
  nextRef.current = next;

  /* 鍵盤：A／B（／C）或 1／2（／3）選房子，兩間時左右鍵也可以；Enter 下一題 */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      let k = "123".indexOf(key) >= 0 ? "123".indexOf(key) : "abc".indexOf(key);
      if (q.hs.length === 2 && key === "arrowleft") k = 0;
      if (q.hs.length === 2 && key === "arrowright") k = 1;
      if (!run.done && k >= 0 && k < q.hs.length) { e.preventDefault(); tapRef.current(k); }
      else if (run.done && e.key === "Enter") { e.preventDefault(); nextRef.current(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [run.done, q.hs.length]);

  /* 卡片狀態：由貴到便宜的順序 */
  const order = q.hs.map((_, k) => k).sort((x, y) => q.hs[y].price - q.hs[x].price);
  const win = order[0];
  const stateOf = (k: number): CardState => {
    if (!run.done) return adv && run.picked.includes(k) ? "sel" : "idle";
    if (adv) return run.picked[order.indexOf(k)] === k ? "right" : "wrong";
    if (k === win) return "right";
    return run.picked[0] === k ? "wrong" : "plain";
  };
  const tagOf = (k: number) => {
    if (adv) {
      const r = run.picked.indexOf(k);
      if (r < 0) return undefined;
      const right = order[r] === k;
      return <CornerTag tone={!run.done ? "sun" : right ? "ok" : "ng"}>第 {r + 1} 貴{run.done && !right ? `，應是第 ${order.indexOf(k) + 1}` : ""}</CornerTag>;
    }
    return run.done && k === win ? <CornerTag tone="ok"><Coins size={15} weight="fill" />比較貴</CornerTag> : undefined;
  };

  const diff = Math.round((q.hs[win].price / q.hs[order[1]].price - 1) * 100);
  const last = run.i + 1 >= ROUND;

  return (
    <div className="mx-auto max-w-3xl pb-28">
      <Dots results={run.results} i={run.i} />
      <div className="mt-3 flex flex-wrap items-center gap-2 text-[15px]">
        <span className="num font-semibold">第 {run.i + 1} <span className="font-normal text-ink-3">/ {ROUND} 題</span></span>
        <span className="ml-auto flex items-center gap-2">
          <span ref={streakRef} key={st.cur} className={`${st.cur > 0 ? "combo-pop" : ""} flex items-center gap-1 rounded-full px-2.5 py-0.5 font-display ${st.cur >= 5 ? "bg-gold text-white" : "bg-gold-50 text-gold-700"}`}>
            <Fire size={18} weight="fill" className={st.cur > 0 ? `flicker ${st.cur >= 5 ? "text-white" : "text-coral"}` : "text-ink-3"} />連勝 <span className="num text-[18px] font-bold">{st.cur}</span>
          </span>
          <span className="num flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 font-semibold text-ink-2 shadow-card" title="最佳連勝"><Trophy size={16} weight="fill" className="text-gold" />{st.best}</span>
        </span>
      </div>

      <h1 key={run.i} className={`rise mt-5 font-display leading-[1.5] ${adv ? "text-[22px] sm:text-[25px]" : "text-[24px] sm:text-[27px]"}`}>
        {adv ? "三間房子，依「每坪價格」由高到低點選，先點最貴的。" : "兩間房子，哪一間「每坪」的價錢比較高？"}
      </h1>
      {(q.hard || tier !== "basic") && (
        <p className="mt-1.5 flex items-center gap-1.5 text-[14px] text-coral-700">
          <Fire size={16} weight="fill" />
          {q.hard ? "困難模式：差距變小了" : tier === "mid" ? "差距只有 5% 起，多了臨路與公設比" : "三個順序都對才算答對"}
        </p>
      )}

      <LockBar ms={ms} locked={locked && !run.done} runKey={run.i} />

      <div key={"h" + run.i} className={`rise mt-6 grid ${adv ? "grid-cols-1 gap-5 sm:grid-cols-3 sm:gap-4" : "grid-cols-2 gap-2.5 sm:gap-4"}`} role="group" aria-label="房子">
        {q.hs.map((h, k) => (
          <HouseCard key={k} h={h} k={k} state={stateOf(k)} locked={locked && !run.done} onClick={() => tap(k)} tag={tagOf(k)} reveal={run.done} wide={adv} />
        ))}
      </div>
      {adv && !run.done && (
        <p className="num mt-4 text-center text-[15px] text-ink-2">已排 {run.picked.length} / 3{run.picked.length ? `：${run.picked.map((i) => L[i]).join(" ＞ ")}` : ""}</p>
      )}

      {run.done && (
        <Explain innerRef={exRef} ok={run.ok} face={run.face} gain={run.gain}
          title={adv ? (run.ok ? "三個順序全對" : "順序不對") : run.ok ? "答對了" : `是 ${L[win]} 房子比較貴`}>
          {adv ? (
            <>
              <p>正確順序：<b>{order.map((i) => L[i]).join(" ＞ ")}</b>（每坪約 {order.map((i) => perPing(q.hs[i])).join(" / ")} 萬）</p>
              <p className="mt-2 font-semibold">{MASCOT}這樣想：</p>
              {[0, 1].map((i) => (
                <div key={i} className="mt-1.5">
                  <p className="font-semibold">{L[order[i]]} ＞ {L[order[i + 1]]}</p>
                  <ReasonList rs={reasons(q.hs[order[i]], q.hs[order[i + 1]]).slice(0, 3)} empty="條件接近，加總後仍有差距" />
                </div>
              ))}
            </>
          ) : (
            <>
              <p>{L[win]} 房子每坪大約貴了 <b className="num">{diff}%</b>。</p>
              <p className="mt-2 font-semibold">{MASCOT}這樣想：</p>
              <ReasonList rs={reasons(q.hs[win], q.hs[1 - win])} empty="兩間條件很接近，但加總起來還是有差！" />
              {tier === "basic" && <p className="mt-2 text-[13px] leading-relaxed text-ink-3">（教學用簡化數字：市中心 60 萬／坪、近郊 40、郊區 25 為基礎，再依屋齡、交通、環境、樓層調整。）</p>}
            </>
          )}
        </Explain>
      )}

      {run.done && <NextBar onClick={next} label={last ? "看結果" : "下一題"} />}
    </div>
  );
}

function Result({ r, again }: { r: Run; again: () => void }) {
  const S = useGame();
  const st = streakOf(S, r.tier);
  const rate = r.score / ROUND;
  const sticker = rate >= 0.8 ? "qingzhu" : rate >= 0.6 ? "xinkule" : "jiayou";
  const title = rate >= 0.9 ? "眼光很準，很有估價師的樣子" : rate >= 0.8 ? "很棒，繼續保持" : rate >= 0.6 ? "不錯，多看看估小泰的解說" : "沒關係，先比地點和屋齡再來一局";
  return (
    <ResultScreen sticker={sticker} label={`${G.name} · ${tierInfo(r.tier).name}`} score={r.score} of={ROUND} stars={starsFor(rate)} title={title} onAgain={again}
      note={<>
        <div className="mx-auto flex max-w-xs justify-center gap-1">{r.results.map((x, i) => <span key={i} className={`h-2.5 flex-1 rounded-full ${x ? "bg-ok" : "bg-ng/70"}`} />)}</div>
        <p className="num mt-3 flex flex-wrap items-center justify-center gap-x-3">
          <span className="flex items-center gap-1"><Fire size={16} weight="fill" className="text-coral" />目前連勝 {st.cur}</span>
          <span className="flex items-center gap-1"><Trophy size={16} weight="fill" className="text-gold" />最佳連勝 {st.best}</span>
        </p>
        <p className="mt-1 text-[13px] text-ink-3">連勝會接著算到下一局</p>
      </>} />
  );
}
