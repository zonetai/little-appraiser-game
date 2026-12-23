"use client";
/* 現勘（今日委託）：估小泰飛進來報委託 → 45 秒內找線索（只告訴方向，還有假線索）→ 自己拉價錢 → 蓋章 → 公布估小泰的答案。
   每天全部的人估同一間（lib/games/survey.ts），當天第一次的成績才算數，之後可以再練習但不加 XP。 */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Clock, Copy, DownloadSimple, MagnifyingGlass, ShareNetwork, X } from "@phosphor-icons/react";
import { addXP, checkBadges, getState, logEvent, toast, update, useGame, useHydrated } from "@/lib/game/store";
import { sfx } from "@/lib/game/sfx";
import { burstFrom, floatText } from "@/lib/ui/fx";
import { faceSrc, stkSrc } from "@/lib/ui/mascot";
import { cluesOf, commissionFor, fmt, scoreOf, todayKey, type Clue } from "@/lib/games/survey";
import { Scene } from "@/components/games/survey/Scene";
import { makeShareCard } from "@/lib/games/shareCard";
import { myOwlOf, srcOf } from "@/lib/owl/mine";
import { Pic } from "@/components/Pic";
import { StarRow } from "@/components/game/ui";

const TIME = 45;
type Saved = { id: string; p: number; d: number };
type Phase = "intro" | "play" | "done";

export default function Survey() {
  const S = useGame();
  const ready = useHydrated();
  const key = todayKey();
  const c = useMemo(() => commissionFor(key), [key]);
  const clues = useMemo(() => cluesOf(c), [c]);
  const saved = ((S.survey as Record<string, Saved> | undefined) ?? {})[key];

  const [phase, setPhase] = useState<Phase>("intro");
  const [found, setFound] = useState<string[]>([]);
  const [last, setLast] = useState<Clue | null>(null);
  const [price, setPrice] = useState(c.start);
  const [t, setT] = useState(TIME);
  const [practice, setPractice] = useState(false);
  const [n, setN] = useState(0);
  const stampRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (phase !== "play") return;
    const id = setInterval(() => setT((x) => {
      if (x <= 1) { clearInterval(id); return 0; }
      if (x <= 11) sfx.tick();
      return x - 1;
    }), 1000);
    return () => clearInterval(id);
  }, [phase]);

  /* 換畫面（開始現勘、蓋章看結果）時回到最上面，不然結果卡的上半部會被捲掉 */
  useEffect(() => { window.scrollTo({ top: 0, behavior: "smooth" }); }, [phase]);

  const has = useMemo(() => new Set(c.clues), [c]);
  const canStamp = found.length >= 3 || t === 0;

  const start = (again = false) => {
    sfx.whoosh();
    setPractice(again || !!saved);
    setFound([]); setLast(null); setPrice(c.start); setT(TIME); setPhase("play");
  };
  const pick = (k: Clue, el: HTMLElement) => {
    if (found.includes(k.id) || t === 0) return;
    sfx.pop(); setTimeout(() => (k.d === 0 ? sfx.bad() : sfx.combo(found.length + 1)), 90);
    burstFrom(el, 8, 60);
    setFound((f) => [...f, k.id]); setLast(k); setN((x) => x + 1);
  };
  const stamp = () => {
    const diff = Math.abs(price - c.truth);
    const sc = scoreOf(diff, c.truth);
    setPhase("done");
    setTimeout(() => sfx.stamp(), 480);
    setTimeout(() => sfx.badge(), 950);
    if (!practice) {
      update((s) => {
        const all = { ...((s.survey as Record<string, Saved>) ?? {}) };
        all[key] = { id: c.id, p: price, d: Math.round(diff * 10) / 10 };
        s.survey = all;
        const y = todayKey(new Date(Date.now() - 86400000));
        s.surveyStreak = s.surveyLast === y ? ((s.surveyStreak as number) || 0) + 1 : 1;
        s.surveyLast = key;
      });
      addXP(sc.xp, "今日委託");
      logEvent({ game: "survey", question: c.title, chosen: fmt(price), correct: fmt(c.truth), ok: diff <= 1, extra: { found: found.length, id: c.id } });
      checkBadges();
      setTimeout(() => { burstFrom(stampRef.current, 18, 140); floatText(stampRef.current, `+${sc.xp} XP`); sfx.coin(); }, 700);
    }
  };

  if (!ready) return <div className="mx-auto h-[70vh] max-w-md animate-pulse rounded-3xl bg-white/60" aria-hidden />;

  /* 今天已經估過：直接看結果，可以再練習 */
  const result = phase === "done" ? { p: price, d: Math.abs(price - c.truth) } : saved && phase === "intro" ? { p: saved.p, d: saved.d } : null;

  return (
    <div className={`mx-auto pb-6 ${phase === "play" ? "max-w-md lg:max-w-4xl" : "max-w-md"}`}>
      {phase === "intro" && !result && <Intro c={c} onGo={() => start(false)} />}

      {phase === "play" && (
        <div className="space-y-3 lg:grid lg:grid-flow-dense lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:content-start lg:gap-x-6 lg:gap-y-3 lg:space-y-0 [&>*]:lg:col-start-2">
          {/* 計時和價格滑桿黏在頂部列下面：手機上往下看場景時，倒數和價錢一直看得到 */}
          <div className="sticky top-16 z-20 -mx-1 space-y-2 bg-paper/95 px-1 pb-2 pt-1 backdrop-blur-sm lg:static lg:mx-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
          <div className="flex items-center gap-3 px-1">
            <div className="min-w-0 flex-1">
              <p className="font-display text-[14px] text-brand-700">現勘中{practice ? "・練習" : ""}</p>
              <h1 className="truncate font-display text-[22px] leading-tight">{c.title}</h1>
            </div>
            <span className={`flex items-center gap-1 rounded-full border-[3px] border-ink bg-white px-3 py-1 ${t <= 10 ? "text-ng" : ""}`} role="timer" aria-label={`剩 ${t} 秒`}>
              <Clock size={20} weight="bold" /><span className="num text-[18px] font-extrabold">0:{String(t).padStart(2, "0")}</span>
            </span>
          </div>

          <div className="rounded-[20px] bg-white p-3.5 shadow-card">
            <div className="flex items-baseline justify-between">
              <label htmlFor="price" className="text-[15px]">我覺得每坪值</label>
              <span className="num text-[34px] font-extrabold leading-none">{fmt(price)}<span className="font-display text-[16px]"> 萬</span></span>
            </div>
            <input id="price" type="range" min={Math.floor(c.start * 0.7)} max={Math.ceil(c.start * 1.3)} step={0.5} value={price}
              onChange={(e) => setPrice(parseFloat(e.target.value))} className="survey-range mt-1 h-11 w-full" />
            <p className="flex justify-between text-[13px] text-ink-3">
              <span>{Math.floor(c.start * 0.7)} 萬</span><span>{found.length ? "看線索，拉到你覺得對的價錢" : `${c.client}說附近大概 ${c.start} 萬`}</span><span>{Math.ceil(c.start * 1.3)} 萬</span>
            </p>
          </div>
          </div>

          <div className="relative aspect-[352/394] overflow-hidden rounded-[22px] shadow-card lg:!col-start-1 lg:row-span-5 lg:row-start-1 lg:self-start">
            <Scene template={c.template} has={has} />
            {clues.map((k, i) => {
              const got = found.includes(k.id);
              return (
                <button key={k.id} type="button" onClick={(e) => pick(k, e.currentTarget)} disabled={got || t === 0}
                  aria-label={got ? `${k.label}：${k.d > 0 ? "變貴" : k.d < 0 ? "變便宜" : "沒關係"}` : `線索 ${i + 1}`}
                  className="absolute grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
                  style={{ left: `${(k.x / 352) * 100}%`, top: `${(k.y / 394) * 100}%` }}>
                  {got ? (
                    <span key={n} className={`pop whitespace-nowrap rounded-full border-[3px] border-ink px-2.5 py-0.5 font-display text-[14px] shadow-[0_3px_0_#1b1b1b] ${k.d > 0 ? "bg-gold" : k.d < 0 ? "bg-brand-100" : "bg-[#e4e8eb]"}`}>
                      {k.d > 0 ? "↑ 變貴" : k.d < 0 ? "↓ 變便宜" : "沒關係"}
                    </span>
                  ) : (
                    <span className="survey-spot size-10 rounded-full border-[3px] border-dashed border-ink bg-white/60" style={{ animationDelay: `${i * 0.3}s` }} />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-start gap-2" aria-live="polite">
            <Pic w={76} key={n} src={last ? faceSrc(last.d > 0 ? "sparkle" : last.d < 0 ? "skeptical" : "smirk") : stkSrc("xiankan")} alt="估小泰" className={`size-[76px] shrink-0 object-contain ${last ? "boing" : ""}`} />
            <div key={`b${n}`} className="pop flex-1 rounded-[18px] rounded-tl-[6px] border-[3px] border-ink bg-white px-3 py-2 shadow-[3px_3px_0_#1b1b1b]">
              <p className="font-display text-[17px]">{last ? last.t : "點閃閃的地方找線索！"}</p>
              <p className="zhuyin mt-0.5 text-[16px] text-ink-2">{last ? last.b : "有的線索讓房子變貴、有的變便宜，也有假的！最後價錢由你決定。"}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="whitespace-nowrap font-display text-[14px]">線索袋</span>
            {clues.map((_, i) => {
              const k = clues.find((x) => x.id === found[i]);
              return (
                <span key={i} className={`flex h-11 flex-1 flex-col items-center justify-center rounded-xl border-[2.5px] border-ink text-[11px] leading-tight ${k ? (k.d > 0 ? "bg-gold-50" : k.d < 0 ? "bg-brand-50" : "bg-[#f0f2f4]") : "border-dashed bg-white/60"}`}>
                  <b className="num text-[15px]">{k ? (k.d > 0 ? "↑" : k.d < 0 ? "↓" : "—") : "?"}</b><span className="max-w-full truncate px-0.5">{k?.label.slice(0, 3)}</span>
                </span>
              );
            })}
          </div>

          <button onClick={stamp} disabled={!canStamp}
            className={`btn-3d h-14 w-full rounded-2xl font-display text-[19px] ${canStamp ? "bg-ng text-white" : "bg-[#e4e8eb] text-ink-3"}`}>
            {canStamp ? `蓋章！我估 ${fmt(price)} 萬` : `再找 ${3 - found.length} 個線索就能蓋章`}
          </button>
        </div>
      )}

      {result && <Result c={c} p={result.p} diff={result.d} practice={practice && phase === "done"} stampRef={stampRef} onAgain={() => start(true)} clues={clues} nfound={phase === "done" ? found.length : undefined} />}
    </div>
  );
}

function Intro({ c, onGo }: { c: ReturnType<typeof commissionFor>; onGo: () => void }) {
  return (
    <div className="space-y-4 pt-2">
      <div className="relative flex items-end gap-1">
        <Pic w={150} src={stkSrc("xiankan")} alt="估小泰拿著望遠鏡飛進來" className="fly-in w-[150px] shrink-0" />
        {[0, 1, 2].map((i) => (
          <svg key={i} className="feather" style={{ left: 40 + i * 36, top: 60 + (i % 2) * 20, animationDelay: `${0.55 + i * 0.15}s` }} width="20" height="32" viewBox="0 0 22 34" aria-hidden>
            <path d="M11 32C3 24 2 12 11 2c9 10 8 22 0 30z" fill={i === 1 ? "#1689c7" : "#fff"} stroke="#1b1b1b" strokeWidth="2" /><path d="M11 32V8" stroke="#1b1b1b" strokeWidth="1.6" />
          </svg>
        ))}
        <div className="said mb-6 rounded-[20px] rounded-bl-[6px] border-[3px] border-ink bg-white px-3.5 py-2.5 shadow-[4px_4px_0_#1b1b1b]">
          <p className="font-display text-[19px] leading-snug">叮咚！今天有<br />新的委託上門了</p>
          <p className="mt-1 text-[13px] text-ink-3">{c.line}</p>
        </div>
      </div>
      <div className="rise rounded-[22px] bg-gold p-4 shadow-card">
        <p className="flex items-center gap-2"><span className="rounded-lg bg-ink px-2 py-0.5 font-display text-[13px] text-gold">今日委託</span><span className="text-[13px]">全台灣今天都估這一間</span></p>
        <h1 className="mt-2 font-display text-[24px]">{c.title}</h1>
        <p className="text-[15px]">{c.meta}・委託人：{c.client}</p>
        <ul className="zhuyin mt-3 space-y-1 text-[16px]">
          <li>1. 45 秒內點畫面找線索</li>
          <li>2. 自己拉價錢，按下蓋章</li>
          <li>3. 看看跟估小泰差多少</li>
        </ul>
        <button onClick={onGo} className="btn-3d mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-ink font-display text-[19px] text-white">
          出發現勘 <ArrowRight size={20} weight="bold" className="text-gold" />
        </button>
      </div>
    </div>
  );
}

function Result({ c, p, diff, practice, stampRef, onAgain, clues, nfound }:
  { c: ReturnType<typeof commissionFor>; p: number; diff: number; practice: boolean; stampRef: React.Ref<HTMLDivElement>; onAgain: () => void; clues: Clue[]; nfound?: number }) {
  const sc = scoreOf(diff, c.truth);
  const date = todayKey().slice(5).replace("-", "/");
  const text = `小小估價師・今日委託 ${date}「${c.title}」\n${"⭐".repeat(sc.stars)} 只差 ${fmt(diff)} 萬，準度 ${sc.acc}%！\n你估得比我準嗎？`;
  const url = "https://little-appraiser.zonetai.com/play/survey";
  const [card, setCard] = useState<{ url: string; file: File } | null>(null);
  const [busy, setBusy] = useState(false);
  const openCard = async () => {
    sfx.click(); setBusy(true);
    /* 分享圖上的是孩子自己選的小泰（原圖或換色版） */
    const owl = srcOf(myOwlOf(getState()));
    const blob = await makeShareCard({ date, title: c.title, client: c.client, stars: sc.stars, acc: sc.acc, diff: fmt(diff), found: nfound, owl });
    setBusy(false);
    if (!blob) return;
    const file = new File([blob], `小小估價師-${todayKey()}.png`, { type: "image/png" });
    setCard({ url: URL.createObjectURL(blob), file });
  };
  const canShareFile = typeof navigator !== "undefined" && !!card && !!navigator.canShare?.({ files: [card.file] });
  const shareCard = async () => {
    if (!card) return;
    logEvent({ game: "share", question: "分享今日委託成績卡", extra: { kind: "survey", how: "share" } });
    try { await navigator.share({ files: [card.file], text: `${text}\n${url}` }); } catch {}
  };
  const copyText = async () => {
    logEvent({ game: "share", question: "複製今日委託成績", extra: { kind: "survey", how: "copy" } });
    try { await navigator.clipboard.writeText(`${text}\n${url}`); toast("文字複製好了，可以貼給朋友", "info"); } catch {}
  };
  return (
    <div className="space-y-4 pt-2">
      <div className="sheet-in relative rounded-[20px] bg-white p-5 shadow-lift">
        <p className="font-display text-[14px] text-ink-3">估價單・{date}{practice ? "・練習" : ""}</p>
        <h1 className="pr-20 font-display text-[22px]">{c.title}</h1>
        <div className="my-3 border-t-[2.5px] border-dashed border-ink" />
        <div className="grid grid-cols-2 gap-3">
          <div><p className="text-[14px]">我估</p><p className="num text-[40px] font-extrabold leading-none">{fmt(p)}<span className="font-display text-[15px]"> 萬</span></p></div>
          <div><p className="text-[14px]">估小泰估</p><p className="num text-[40px] font-extrabold leading-none text-brand">{fmt(c.truth)}<span className="font-display text-[15px]"> 萬</span></p></div>
        </div>
        <div className="mt-3"><StarRow n={sc.stars} /></div>
        <p className="mt-3 rounded-xl border-[2.5px] border-ink bg-gold-50 px-3 py-2 text-[15px]">只差 <b className="num text-[20px]">{fmt(diff)}</b> 萬，準度 <b className="num text-[20px]">{sc.acc}%</b></p>
        <div ref={stampRef} className="stamp absolute -right-2 -top-4 flex size-24 flex-col items-center justify-center rounded-full border-[5px] border-ng bg-white/70 font-display leading-tight text-ng">
          <span className="text-[12px]">估小泰認證</span><span className="text-[22px]">估好了</span><span className="num text-[12px]">{date}</span>
        </div>
      </div>

      <div className="rounded-[20px] bg-white p-4 shadow-card">
        <p className="font-display text-[17px]">估小泰怎麼看這些線索</p>
        <ul className="mt-2 space-y-2">
          {clues.map((k) => (
            <li key={k.id} className="flex gap-2">
              <span className={`mt-1 grid size-7 shrink-0 place-items-center rounded-lg border-2 border-ink num text-[14px] font-extrabold ${k.d > 0 ? "bg-gold" : k.d < 0 ? "bg-brand-100" : "bg-[#e4e8eb]"}`}>{k.d > 0 ? "↑" : k.d < 0 ? "↓" : "—"}</span>
              <span className="zhuyin text-[15px]"><b className="font-display">{k.label}</b>：{k.b}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button onClick={openCard} disabled={busy} className="btn-3d flex h-14 items-center justify-center gap-2 rounded-2xl bg-gold font-display text-[17px]"><ShareNetwork size={20} weight="bold" />{busy ? "做圖中…" : "考考朋友"}</button>
        <button onClick={onAgain} className="btn-3d flex h-14 items-center justify-center gap-2 rounded-2xl bg-white font-display text-[17px]"><MagnifyingGlass size={20} weight="bold" />再勘一次</button>
      </div>
      <p className="text-center text-[13px] text-ink-3">再勘一次是練習，不會改今天的成績。明天會有新的委託！</p>
      <Link href="/" className="mx-auto flex min-h-10 w-fit items-center px-3 font-display text-[15px] text-brand-700 underline">回小鎮</Link>

      {card && (
        <div role="dialog" aria-modal="true" aria-label="分享估價單" className="fixed inset-0 z-50 grid place-items-center bg-ink/60 p-4" onClick={() => setCard(null)}>
          <div className="sheet-in w-full max-w-sm rounded-[24px] bg-white p-4 shadow-lift" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <p className="font-display text-[19px]">我的估價單</p>
              <button onClick={() => setCard(null)} className="grid size-10 place-items-center rounded-xl text-ink-2 hover:bg-paper" aria-label="關閉"><X size={20} weight="bold" /></button>
            </div>
            <img src={card.url} alt={`今日委託估價單：${c.title}，準度 ${sc.acc}%`} className="mt-2 w-full rounded-xl border-[3px] border-ink" />
            <p className="mt-2 text-[13px] text-ink-3">圖上不會出現估小泰的答案，朋友還是可以自己估。</p>
            <div className="mt-3 grid gap-2">
              {canShareFile && <button onClick={shareCard} className="btn-3d flex h-12 items-center justify-center gap-2 rounded-2xl bg-gold font-display text-[17px]"><ShareNetwork size={20} weight="bold" />傳給朋友</button>}
              <div className="grid grid-cols-2 gap-2">
                <a href={card.url} download={card.file.name} onClick={() => logEvent({ game: "share", question: "存成績卡圖片", extra: { kind: "survey", how: "download" } })} className="pillow flex h-12 items-center justify-center gap-1.5 rounded-2xl font-display text-[16px]"><DownloadSimple size={18} weight="bold" />存成圖片</a>
                <button onClick={copyText} className="pillow flex h-12 items-center justify-center gap-1.5 rounded-2xl font-display text-[16px]"><Copy size={18} weight="bold" />複製文字</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
