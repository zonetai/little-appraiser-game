"use client";
import Link from "next/link";
import { CaretRight, Star } from "@phosphor-icons/react";
import type { GameInfo } from "@/lib/game/games";
import type { GameState } from "@/lib/content";
import { HUE } from "@/lib/ui/hue";

/* 遊戲清單的一列：左邊彩色圖示方塊、中間名稱與說明、下面一行進度 */
export function GameRow({ g, s, ready }: { g: GameInfo; s: GameState; ready: boolean }) {
  const h = HUE[g.hue];
  return (
    <Link href={`/play/${g.id}`} className="pillow group flex items-center gap-4 rounded-[22px] p-3.5 pr-3">
      <span className={`btn-3d grid size-[60px] shrink-0 place-items-center rounded-[20px] ${h.solid} transition-transform group-hover:-rotate-3`}
        style={{ "--edge": h.edge } as React.CSSProperties}>
        <g.Icon size={34} weight="fill" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="font-display text-[19px] leading-tight">{g.name}</span>
          {!g.ready && <span className="rounded-md bg-gold-50 px-1.5 py-0.5 text-[11px] font-medium text-ink-3">搬家中</span>}
        </span>
        <span className="mt-1 block text-[14px] leading-relaxed text-ink-2">{g.desc}</span>
        <span className={`num mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${h.soft} ${h.ink}`}>
          <Star size={13} weight="fill" />{ready ? g.prog(s) : "…"}
        </span>
      </span>
      <CaretRight size={20} weight="bold" className="shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
