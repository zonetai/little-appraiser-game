"use client";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { ArrowRight, CheckCircle, Fire, LockSimple, Sparkle } from "@phosphor-icons/react";
import { CARDS, TIERS, plain, worldOf } from "@/lib/content";
import { addXP, levelOf, logEvent, setTier, tierOf, update, useGame, useHydrated } from "@/lib/game/store";
import { sfx } from "@/lib/game/sfx";
import { daySeed } from "@/lib/game/util";
import { burstFrom, floatText } from "@/lib/ui/fx";
import { HUE, worldHue } from "@/lib/ui/hue";
import { ContentIcon, iconFor } from "@/lib/ui/icons";
import { MASCOT } from "@/lib/ui/mascot";
import { Owl } from "@/components/owl/Owl";
import { LegacyHash } from "@/components/LegacyHash";
import { TownMap } from "@/components/town/TownMap";
import { commissionFor, todayKey } from "@/lib/games/survey";
import { Pic } from "@/components/Pic";

export default function Home() {
  const S = useGame();
  const ready = useHydrated();
  const tier = tierOf(S);

  return (
    <div className="space-y-7">
      <LegacyHash />
      <div className="grid gap-7 lg:grid-cols-[1fr_minmax(0,440px)] lg:items-start">
        <div className="space-y-6">
          <Hero />
          <DailyCard />
          {/* 難度：之後會改成跟著等級自動進階，先保留 */}
          <section aria-labelledby="tier-h" className="rise" style={{ animationDelay: "60ms" }}>
            <h2 id="tier-h" className="mb-2 px-1 font-display text-[17px]">難度</h2>
            <div className="grid grid-cols-3 gap-2">
              {TIERS.map((t) => {
                const locked = ready && t.id !== "basic" && !S.unlocked[t.id];
                const on = ready && tier === t.id;
                return (
                  <button key={t.id} onClick={() => { sfx.click(); setTier(t.id); }} aria-pressed={on}
                    className={`flex h-12 items-center justify-center gap-1.5 rounded-2xl font-display text-[17px] ${on ? "btn-3d bg-brand text-white" : "pillow text-ink-2"} ${locked ? "text-ink-3" : ""}`}>
                    {locked && <LockSimple size={16} weight="fill" aria-label="未解鎖" />}{t.name}
                  </button>
                );
              })}
            </div>
            <p className="mt-2.5 px-1 text-[14px] leading-relaxed text-ink-3">{TIERS.find((t) => t.id === tier)!.desc}</p>
          </section>
        </div>
        <section aria-labelledby="town-h" className="rise" style={{ animationDelay: "120ms" }}>
          <div className="mb-3 flex items-end justify-between px-1">
            <h2 id="town-h" className="font-display text-[24px]">估價小鎮</h2>
            <span className="text-[14px] text-ink-3">點建築物開始玩</span>
          </div>
          <TownMap s={S} ready={ready} />
        </section>
      </div>

      <footer className="border-t-[2.5px] border-dashed border-ink pt-5 text-[13px] leading-relaxed text-ink-3">
        <p>中泰不動產估價師聯合事務所製作，內容僅供學習，不是正式估價意見。</p>
        <p className="mt-1 flex flex-wrap gap-x-4">
          <Link href="/about" className="hover:text-brand">關於這個遊戲</Link>
          <Link href="/teacher" className="hover:text-brand">給老師與家長</Link>
          <Link href="/kids" className="hover:text-brand">幼兒園版</Link>
        </p>
      </footer>
    </div>
  );
}

/* 首頁上方：估小泰飛進來報今日委託（點他會再飛一次）、連續天數、今日委託卡 */
function Hero() {
  const S = useGame();
  const ready = useHydrated();
  const key = todayKey();
  const c = commissionFor(key);
  const done = ready ? ((S.survey as Record<string, { p: number; d: number }> | undefined) ?? {})[key] : undefined;
  const streak = ready ? ((S.surveyLast === key || S.surveyLast === todayKey(new Date(Date.now() - 86400000))) ? (S.surveyStreak as number) || 0 : 0) : 0;
  const L = levelOf(ready ? S.xp : 0);
  const [k, setK] = useState(0);
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2.5">
        <span className="block size-11 shrink-0 overflow-hidden rounded-full border-[3px] border-ink bg-white"><Owl head blink={false} className="block size-full" /></span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[17px]">{ready && S.name ? `嗨，${S.name}！` : "嗨！小估價師"}</p>
          <p className="text-[13px] text-ink-3">{ready ? L.lv.name : "\u00a0"}</p>
        </div>
        <span className="flex items-center gap-1 rounded-full border-[3px] border-ink bg-gold px-3 py-1 shadow-[0_3px_0_#1b1b1b]" aria-label={`連續 ${streak} 天`}>
          <Fire size={18} weight="fill" className="flicker text-coral-700" /><span className="num text-[18px] font-extrabold">{streak}</span><span className="text-[13px]">天</span>
        </span>
      </div>
      <div className="relative flex items-end gap-1">
        <button key={k} type="button" onClick={() => { sfx.whoosh(); setK((x) => x + 1); }} className="fly-in w-[clamp(96px,28vw,132px)] shrink-0" aria-label="讓小泰再飛一次">
          <Owl shadow className="bob block w-full" />
        </button>
        {[0, 1, 2].map((i) => (
          <svg key={`${k}-${i}`} className="feather" style={{ left: 40 + i * 36, top: 60 + (i % 2) * 20, animationDelay: `${0.55 + i * 0.15}s` }} width="20" height="32" viewBox="0 0 22 34" aria-hidden>
            <path d="M11 32C3 24 2 12 11 2c9 10 8 22 0 30z" fill={i === 1 ? "#1689c7" : "#fff"} stroke="#1b1b1b" strokeWidth="2" /><path d="M11 32V8" stroke="#1b1b1b" strokeWidth="1.6" />
          </svg>
        ))}
        <div key={`s${k}`} className="said mb-6 rounded-[20px] rounded-bl-[6px] border-[3px] border-ink bg-white px-3.5 py-2.5 shadow-[4px_4px_0_#1b1b1b]">
          <p className="font-display text-[19px] leading-snug">{done ? <>今天的委託<br />完成了！</> : <>叮咚！今天有<br />新的委託上門了</>}</p>
          <p className="mt-1 text-[13px] text-ink-3">{done ? "明天還有新的房子要估喔" : c.line}</p>
        </div>
      </div>
      <Link href="/play/survey" className="rise block rounded-[22px] bg-gold p-4 shadow-card transition-transform active:translate-y-1" style={{ animationDelay: "900ms" }}>
        <p className="flex items-center gap-2"><span className="rounded-lg bg-ink px-2 py-0.5 font-display text-[13px] text-gold">今日委託</span><span className="text-[13px]">{key.slice(5).replace("-", "/")}・每天一件</span></p>
        <div className="mt-2 flex items-center gap-3">
          <HouseLine className="h-14 w-16 shrink-0" />
          <div className="min-w-0">
            <p className="font-display text-[21px] leading-tight">{c.title}</p>
            <p className="text-[14px]">{done ? `我估 ${done.p} 萬，只差 ${done.d} 萬` : c.meta}</p>
          </div>
        </div>
        <span className="mt-3 flex h-12 items-center justify-center gap-2 rounded-2xl bg-ink font-display text-[18px] text-white">
          {done ? "看結果、考考朋友" : "出發現勘"} <ArrowRight size={20} weight="bold" className="text-gold" />
        </span>
      </Link>
    </section>
  );
}

function HouseLine({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 58" className={className} aria-hidden stroke="#1b1b1b" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" filter="url(#sk)">
      <path d="M42 10h7v12h-7z" fill="#c9d3d9" strokeWidth="2.5" />
      <rect x="12" y="24" width="40" height="30" fill="#fff" />
      <path d="M44 25.5h6.5v27H44z" fill="#dcebf3" stroke="none" />
      <path d="M6 28 32 6l26 22z" fill="#ff7a59" />
      <path d="M32 9 54 27H32z" fill="#e35d3d" stroke="none" opacity="0.5" />
      <path d="M27 54V40q5-5 10 0v14" fill="#1689c7" />
      <rect x="16" y="32" width="8" height="8" rx="1.5" fill="#cfeaf8" strokeWidth="2.5" />
      <rect x="41" y="32" width="8" height="8" rx="1.5" fill="#cfeaf8" strokeWidth="2.5" />
      <path d="M4 54h56" strokeWidth="3" />
    </svg>
  );
}

/* 今天的知識卡：每天固定一張（優先挑還沒讀過的），翻開看答案算讀過 */
function DailyCard() {
  const S = useGame();
  const ready = useHydrated();
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const idx = useMemo(() => {
    if (!ready) return -1;
    const unread = CARDS.map((_, i) => i).filter((i) => !S.read.includes(i));
    const pool = unread.length ? unread : CARDS.map((_, i) => i);
    return pool[daySeed() % pool.length];
    // 只在載入時決定今天這張，讀完不要換卡
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  if (idx < 0) return <div className="h-72 animate-pulse rounded-4xl bg-white shadow-card" aria-hidden />;
  const c = CARDS[idx];
  const w = worldOf(c.w);
  const hue = worldHue(c.w);
  const h = HUE[hue];
  const read = S.read.includes(idx);
  const reveal = () => {
    sfx.click();
    if (!read) {
      burstFrom(btn.current, 14, 110);
      floatText(btn.current, "+5 XP");
      sfx.ok();
      update((s) => { s.read.push(idx); });
      addXP(5, "閱讀知識卡", true);
      logEvent({ game: "card", world: c.w, question: c.t });
    }
    setOpen(true);
  };
  return (
    <section aria-labelledby="daily-h" className="rise overflow-hidden rounded-4xl bg-white shadow-card" style={{ animationDelay: "110ms" }}>
      <p className={`flex items-center gap-2 px-5 py-2.5 font-display text-[16px] ${h.soft} ${h.ink}`}>
        <Sparkle size={18} weight="fill" />今天的知識卡
        {w && <span className="ml-auto rounded-full bg-white/80 px-2.5 py-0.5 font-sans text-[12px] font-semibold">{plain(w.name)}</span>}
      </p>
      <div className="p-5">
        <div className="flex items-start gap-3.5">
          <ContentIcon emoji={c.ico} size={56} hue={hue} />
          <div className="min-w-0">
            <h2 id="daily-h" className="font-display text-[22px] leading-snug">{c.t}</h2>
            <p className="mt-1 text-[16px] leading-relaxed text-ink-2">{c.q}</p>
          </div>
        </div>
        {open ? (
          <div className="rise mt-4 space-y-3 text-[16px] leading-[1.85]">
            <p>{c.a}</p>
            <div className="flex gap-3 rounded-3xl bg-brand-50 p-3.5 text-[15px] text-ink-2">
              <Pic w={48} src="/assets/gxt-wink.png" alt="" className="mascot-in size-12 shrink-0 object-contain" />
              <p><b className="font-display font-normal text-brand">{MASCOT}小知識　</b>{c.tip}</p>
            </div>
            <Link href="/learn" className="inline-flex items-center gap-1 text-[15px] font-semibold text-brand hover:underline">去知識庫看更多 <ArrowRight size={15} weight="bold" /></Link>
          </div>
        ) : (
          <button ref={btn} onClick={reveal} className={`btn-3d mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-2xl font-display text-[18px] ${h.solid}`}
            style={{ "--edge": h.edge } as React.CSSProperties}>
            {read ? <><CheckCircle size={20} weight="fill" /> 讀過了，再看一次</> : <>翻開看答案 <span className="num rounded-full bg-white/25 px-2 text-[14px]">+5 XP</span></>}
          </button>
        )}
      </div>
    </section>
  );
}

