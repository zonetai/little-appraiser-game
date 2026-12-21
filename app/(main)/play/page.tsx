"use client";
/* 遊樂場（2026-12 改版）：不再平鋪 10 個遊戲，改成「今天先玩這個」＋四個區。
   每一區用小鎮上同一棟建築當圖，孩子在首頁地圖和這裡看到的是同一個地方。 */
import Link from "next/link";
import { ArrowRight, CheckCircle } from "@phosphor-icons/react";
import { MISSIONS, CITY_LEVELS, tierInfo, type GameState } from "@/lib/content";
import { ZONES, type ZoneId } from "@/lib/game/games";
import { tierOf, tstat, useGame, useHydrated } from "@/lib/game/store";
import { BUILDINGS } from "@/components/town/buildings";
import { commissionFor, todayKey } from "@/lib/games/survey";

const ZONE_BG: Record<string, string> = { sun: "bg-sun-50", coral: "bg-coral-50", sky: "bg-sky-50", grape: "bg-grape-50", leaf: "bg-leaf-50", teal: "bg-teal-50" };

function progress(id: ZoneId, s: GameState): string {
  const basic = tierOf(s) === "basic";
  const t = tstat(s);
  switch (id) {
    case "mission": { const l = MISSIONS.filter((m) => (basic ? !m.tier : m.tier === tierOf(s))); return `完成 ${l.filter((m) => s.missions?.[m.id] != null).length} / ${l.length} 個任務`; }
    case "studio": return `比價最佳連勝 ${basic ? s.priceStreakBest : t.priceStreakBest || 0}・估價 3 星 ${basic ? s.est3 : t.est3 || 0} 次`;
    case "gym": return basic ? `快問快答最佳 ${s.quizBest}/10・真假 ${s.tfBest} 題` : `挑戰最佳 ${t.chalBest || 0}/15`;
    case "city": { const l = CITY_LEVELS.map((L, i) => ({ L, i })).filter(({ L }) => (basic ? !L.tier : L.tier === tierOf(s))); return `通關 ${l.filter(({ i }) => s.city?.[i] != null).length} / ${l.length} 關`; }
    default: return "";
  }
}

export default function Play() {
  const S = useGame();
  const ready = useHydrated();
  const c = commissionFor();
  const done = ready ? ((S.survey as Record<string, unknown> | undefined) ?? {})[todayKey()] != null : false;
  const [today, ...rest] = ZONES;

  return (
    <div className="rise space-y-6">
      <header className="flex items-end justify-between gap-3 px-1">
        <h1 className="font-display text-[30px] leading-none">遊樂場</h1>
        <Link href="/" className="-my-2 inline-flex min-h-10 items-center text-[14px] text-ink-2 underline decoration-dotted underline-offset-4 hover:text-ink">
          {ready ? tierInfo(tierOf(S)).name : "初階"}題目・換難度
        </Link>
      </header>

      {/* 今天先玩這個 */}
      <Link href={today.href} className="group relative flex items-center gap-4 overflow-hidden rounded-[26px] border-[3px] border-ink bg-sun p-5 shadow-[0_5px_0_#1b1b1b] transition-transform active:translate-y-1 sm:p-6">
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold">今天先玩這個</p>
          <h2 className="mt-1 font-display text-[28px] leading-tight sm:text-[32px]">{today.name}</h2>
          <p className="mt-1 text-[15px]">{c.title}・{c.client}想知道值多少</p>
          <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 font-display text-[16px] text-white">
            {done ? <><CheckCircle size={18} weight="fill" />今天完成了，看結果</> : <>出發現勘<ArrowRight size={18} weight="bold" className="transition-transform group-hover:translate-x-1" /></>}
          </span>
        </div>
        <div className="w-[34%] max-w-[170px] shrink-0 transition-transform group-hover:-rotate-2">{BUILDINGS[today.bld]}</div>
      </Link>

      {/* 四個區 */}
      <section aria-label="遊戲區">
        <ul className="grid gap-4 sm:grid-cols-2">
          {rest.map((z, i) => (
            <li key={z.id} className="rise" style={{ animationDelay: `${60 + i * 50}ms` }}>
              <Link href={z.href} className="group flex h-full flex-col overflow-hidden rounded-[24px] border-[3px] border-ink bg-white shadow-[0_4px_0_#1b1b1b] transition-transform hover:-translate-y-0.5 active:translate-y-1">
                <div className={`flex h-32 items-end justify-center border-b-[3px] border-ink pt-4 ${ZONE_BG[z.hue]}`}>
                  <div className="w-[118px] transition-transform group-hover:-translate-y-1">{BUILDINGS[z.bld]}</div>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="font-display text-[22px] leading-tight">{z.name}</h2>
                    <span className="text-[13px] text-ink-2">{z.tag}</span>
                  </div>
                  <p className="mt-1 text-[15px] leading-relaxed text-ink-2">{z.desc}</p>
                  <p className="num mt-auto pt-3 text-[13px] text-ink-2">{ready ? progress(z.id, S) : "\u00a0"}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
