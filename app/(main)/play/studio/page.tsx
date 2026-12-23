"use client";
/* 估價工作室：把「哪間比較貴、找鄰居、價格猜猜樂、計算所」排成估價師真正的工作順序。
   不上鎖（除了計算所本來就要中階），但用編號和連線讓孩子知道建議的順序。 */
import Link from "next/link";
import { ArrowLeft, ArrowRight, LockSimple } from "@phosphor-icons/react";
import { STUDIO_STEPS, gameById } from "@/lib/game/games";
import { tierOf, useGame, useHydrated } from "@/lib/game/store";
import { BUILDINGS } from "@/components/town/buildings";

export default function Studio() {
  const S = useGame();
  const ready = useHydrated();
  const basic = !ready || tierOf(S) === "basic";
  return (
    <div className="rise mx-auto max-w-2xl">
      <Link href="/play" className="inline-flex min-h-10 items-center gap-1 px-1 text-[14px] text-ink-2 hover:text-ink"><ArrowLeft size={16} weight="bold" />遊樂場</Link>
      <header className="mt-2 flex items-center gap-4">
        <div className="w-24 shrink-0">{BUILDINGS.shop}</div>
        <div>
          <h1 className="font-display text-[30px] leading-tight">估價工作室</h1>
          <p className="zhuyin mt-1 text-[16px] text-ink-2">估價師估一間房子，會照這四步做。從第一步開始，一步一步練。</p>
        </div>
      </header>

      <ol className="relative mt-6 space-y-4 before:absolute before:bottom-8 before:left-[27px] before:top-8 before:w-[3px] before:bg-ink">
        {STUDIO_STEPS.map((st, i) => {
          const g = gameById(st.id);
          const locked = st.id === "calc" && basic;
          return (
            <li key={st.id} className="rise relative flex gap-4" style={{ animationDelay: `${i * 60}ms` }}>
              <span className={`relative z-[1] grid size-14 shrink-0 place-items-center rounded-full border-[3px] border-ink font-display text-[24px] ${locked ? "bg-mute text-ink-2" : "bg-sky text-white"}`}>
                {locked ? <LockSimple size={22} weight="bold" aria-label="未解鎖" /> : i + 1}
              </span>
              <Link href={`/play/${st.id}`}
                className={`group flex min-w-0 flex-1 items-center gap-3 rounded-[22px] border-[3px] p-4 transition-transform ${locked ? "border-dashed border-ink-3 bg-white/70" : "border-ink bg-white shadow-[0_4px_0_#1b1b1b] hover:-translate-y-0.5 active:translate-y-1"}`}>
                <span className="min-w-0 flex-1">
                  <span className="text-[13px] font-semibold text-sky-700">第 {i + 1} 步・{st.step}</span>
                  <span className="mt-0.5 block font-display text-[21px] leading-tight">{g.name}</span>
                  <span className="mt-1 block text-[15px] leading-relaxed text-ink-2">{st.what}</span>
                  <span className="num mt-2 block text-[13px] text-ink-2">{locked ? "中階解鎖" : ready ? g.prog(S) : "\u00a0"}</span>
                </span>
                {!locked && <ArrowRight size={22} weight="bold" className="shrink-0 transition-transform group-hover:translate-x-1" />}
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
