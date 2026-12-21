"use client";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { ArrowRight, BookOpenText, Cards, CheckCircle, LockSimple, Medal, Play, Sparkle, Star } from "@phosphor-icons/react";
import { BADGES, CARDS, MISSIONS, TIERS, plain, worldOf } from "@/lib/content";
import { gamesFor } from "@/lib/game/games";
import { addXP, levelOf, levelProgress, logEvent, setTier, tierOf, update, useGame, useHydrated } from "@/lib/game/store";
import { sfx } from "@/lib/game/sfx";
import { daySeed } from "@/lib/game/util";
import { burstFrom, floatText, replay } from "@/lib/ui/fx";
import { HUE, worldHue } from "@/lib/ui/hue";
import { ContentIcon, iconFor } from "@/lib/ui/icons";
import { GXT, MASCOT, STK, seasonStk, stkSrc } from "@/lib/ui/mascot";
import { GameRow } from "@/components/GameRow";
import { LegacyHash } from "@/components/LegacyHash";
import { MascotSay, Skyline } from "@/components/Mascot";

export default function Home() {
  const S = useGame();
  const ready = useHydrated();
  const tier = tierOf(S);
  const games = gamesFor(S).slice(0, 4);

  return (
    <div className="space-y-7">
      <LegacyHash />
      <Hero />

      {/* 難度 */}
      <section aria-labelledby="tier-h" className="rise md:max-w-md" style={{ animationDelay: "60ms" }}>
        <h2 id="tier-h" className="mb-2 px-1 font-display text-[17px] text-ink-2">選難度</h2>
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

      <div className="grid gap-7 md:grid-cols-[1fr_1.1fr] md:items-start">
        <DailyCard />
        <section aria-labelledby="games-h" className="rise" style={{ animationDelay: "160ms" }}>
          <div className="mb-3 flex items-end justify-between px-1">
            <h2 id="games-h" className="font-display text-[24px]">遊樂場</h2>
            <Link href="/play" className="flex items-center gap-1 rounded-lg px-1 text-[15px] font-semibold text-brand hover:underline">全部遊戲 <ArrowRight size={15} weight="bold" /></Link>
          </div>
          <div className="space-y-3">{games.map((g) => <GameRow key={g.id} g={g} s={S} ready={ready} />)}</div>
        </section>
      </div>

      <Stats />

      <MascotSay face="smirk" className="pt-1" text={<>我是貓頭鷹估價師{MASCOT}。<br />房子、土地、城市的價錢，我們一起看懂它。</>} />

      <footer className="border-t-2 border-dashed border-line pt-5 text-[13px] leading-relaxed text-ink-3">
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

/* 首頁上方：問候、等級、XP 條、開始按鈕、應景的估小泰（點他會說話） */
function Hero() {
  const S = useGame();
  const ready = useHydrated();
  const L = levelOf(S.xp);
  const stk = ready ? seasonStk() : "zaoan";
  const img = useRef<HTMLImageElement>(null);
  const [say, setSay] = useState<{ n: number; t: string } | null>(null);
  const LvIcon = iconFor(L.lv.ico);
  const pct = ready ? Math.max(4, levelProgress(S.xp) * 100) : 0;
  const poke = () => {
    sfx.click();
    replay(img.current, "wiggle");
    const keys = Object.keys(GXT);
    setSay((p) => ({ n: (p?.n ?? 0) + 1, t: GXT[keys[Math.floor(Math.random() * keys.length)]][1] }));
  };
  return (
    <section className="rise relative overflow-hidden rounded-4xl bg-gradient-to-b from-white to-[#f4fbff] px-5 pb-16 pt-5 shadow-lift sm:px-7 sm:pt-7">
      <div className="relative flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-display text-[17px] text-brand">{ready && S.name ? `嗨，${S.name}！` : `嗨！我是${MASCOT}`}</p>
          <h1 className="mt-1 font-display text-[30px] leading-[1.25] sm:text-[36px]">
            {ready ? <>你現在是<br />「{L.lv.name}」</> : <span className="inline-block h-[76px] w-40 animate-pulse rounded-2xl bg-brand-50" />}
          </h1>
        </div>
        <button type="button" onClick={poke} className="relative -mr-2 -mt-2 shrink-0" aria-label={`戳一下${MASCOT}`}>
          <img ref={img} src={stkSrc(stk)} alt={`${MASCOT}：${STK[stk][0]}`} className="bob h-32 w-auto drop-shadow-[0_10px_14px_rgb(19_133_140/0.2)] sm:h-40" />
        </button>
        {say && (
          <p key={say.n} className="say absolute -bottom-3 right-2 z-10 max-w-[13rem] rounded-[18px] rounded-tr-md bg-brand px-3.5 py-2 text-[14px] leading-snug text-white shadow-lift" role="status">
            {say.t}
          </p>
        )}
      </div>

      <div className="mt-5">
        <div className="flex items-baseline justify-between gap-2 text-[14px]">
          <span className="flex items-center gap-1.5 font-semibold text-gold-700">
            <span className="grid size-7 place-items-center rounded-lg bg-gold-50"><LvIcon size={18} weight="fill" /></span>
            <span className="num text-[17px]">{ready ? S.xp : 0}</span> XP
          </span>
          <span className="text-ink-3">{ready && L.next ? <>再 <span className="num font-semibold text-ink-2">{L.next.xp - S.xp}</span> XP 變成「{L.next.name}」</> : ready ? "已經是最高等級" : "\u00a0"}</span>
        </div>
        <div className="mt-2 h-4 overflow-hidden rounded-full bg-gold-50 p-[3px]" role="progressbar" aria-label="等級進度" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-gold bg-[linear-gradient(135deg,rgb(255_255_255/0.28)_25%,transparent_25%,transparent_50%,rgb(255_255_255/0.28)_50%,rgb(255_255_255/0.28)_75%,transparent_75%)] bg-[length:16px_16px] transition-[width] duration-700" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="relative z-10 mt-5 flex flex-wrap items-center gap-3">
        <Link href="/play/quiz" className="btn-3d inline-flex h-14 items-center gap-2 rounded-2xl bg-brand px-6 font-display text-[19px] text-white">
          <Play size={20} weight="fill" /> 開始玩
        </Link>
        <Link href="/learn" className="pillow inline-flex h-14 items-center gap-2 rounded-2xl px-5 font-display text-[18px] text-brand">
          <BookOpenText size={22} weight="duotone" /> 看知識卡
        </Link>
      </div>
      <Skyline className="absolute inset-x-0 bottom-0 h-16" />
    </section>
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
              <img src="/assets/gxt-wink.png" alt="" className="mascot-in size-12 shrink-0 object-contain" />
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

function Stats() {
  const S = useGame();
  const ready = useHydrated();
  const items = [
    { k: "讀過的知識卡", v: S.read.length, of: CARDS.length, href: "/learn", Icon: Cards, hue: "sky" as const },
    { k: "徽章", v: S.badges.length, of: BADGES.length, href: "/badges", Icon: Medal, hue: "grape" as const },
    { k: "完成的任務", v: Object.keys(S.missions || {}).length, of: MISSIONS.length, href: "/play/mission", Icon: Star, hue: "leaf" as const },
  ];
  return (
    <section aria-label="我的進度" className="grid grid-cols-3 gap-2.5">
      {items.map((it) => {
        const h = HUE[it.hue];
        return (
          <Link key={it.k} href={it.href} className="pillow flex flex-col items-center rounded-3xl px-2 pb-3 pt-3.5 text-center">
            <span className={`grid size-10 place-items-center rounded-2xl ${h.soft} ${h.ink}`}><it.Icon size={22} weight="fill" /></span>
            <span className="num mt-2 block text-[24px] font-semibold leading-none">
              {ready ? it.v : "–"}{it.of ? <span className="text-[14px] font-medium text-ink-3">/{it.of}</span> : null}
            </span>
            <span className="mt-1.5 block text-[12.5px] leading-tight text-ink-3">{it.k}</span>
          </Link>
        );
      })}
    </section>
  );
}
