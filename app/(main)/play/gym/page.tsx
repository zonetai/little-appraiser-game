"use client";
/* 練功房：三種複習玩法放在同一個地方，進來再挑。 */
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";
import { ZONES, gameById } from "@/lib/game/games";
import { useGame, useHydrated } from "@/lib/game/store";
import { HUE } from "@/lib/ui/hue";
import { BUILDINGS } from "@/components/town/buildings";

const HOW: Record<string, string> = { quiz: "四選一，答完看解說", tf: "60 秒，判斷是真是假", match: "翻牌，把名詞和意思配對" };

export default function Gym() {
  const S = useGame();
  const ready = useHydrated();
  const ids = ZONES.find((z) => z.id === "gym")!.games!;
  return (
    <div className="rise mx-auto max-w-3xl">
      <Link href="/play" className="inline-flex min-h-10 items-center gap-1 px-1 text-[14px] text-ink-2 hover:text-ink"><ArrowLeft size={16} weight="bold" />遊樂場</Link>
      <header className="mt-2 flex items-center gap-4">
        <div className="w-28 shrink-0">{BUILDINGS.arena}</div>
        <div>
          <h1 className="font-display text-[30px] leading-tight">練功房</h1>
          <p className="zhuyin mt-1 text-[16px] text-ink-2">學過的東西，挑一種方式練到熟。</p>
        </div>
      </header>
      <ul className="mt-6 grid gap-4 sm:grid-cols-3">
        {ids.map((id, i) => {
          const g = gameById(id);
          const h = HUE[g.hue];
          return (
            <li key={id} className="rise" style={{ animationDelay: `${i * 60}ms` }}>
              <Link href={`/play/${id}`} className="group flex h-full flex-col rounded-[24px] border-[3px] border-ink bg-white p-4 shadow-[0_4px_0_#1b1b1b] transition-transform hover:-translate-y-0.5 active:translate-y-1">
                <span className={`grid size-14 place-items-center rounded-2xl border-[3px] border-ink ${h.solid}`}><g.Icon size={30} weight="fill" /></span>
                <span className="mt-3 font-display text-[21px] leading-tight">{g.name}</span>
                <span className="mt-1 text-[15px] text-ink-2">{HOW[id]}</span>
                <span className="mt-auto flex items-center justify-between pt-4">
                  <span className="num text-[13px] text-ink-2">{ready ? g.prog(S) : "\u00a0"}</span>
                  <ArrowRight size={20} weight="bold" className="transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
