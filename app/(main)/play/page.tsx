"use client";
import { gamesFor } from "@/lib/game/games";
import { tierOf, useGame, useHydrated } from "@/lib/game/store";
import { tierInfo } from "@/lib/content";
import { GameRow } from "@/components/GameRow";
import { MascotSay } from "@/components/Mascot";

export default function Play() {
  const S = useGame();
  const ready = useHydrated();
  const t = tierInfo(tierOf(S));
  return (
    <div className="rise">
      <h1 className="px-1 font-display text-[30px]">遊樂場</h1>
      <p className="mt-1 px-1 text-[15px] text-ink-2">
        現在是<span className="mx-1 rounded-full bg-brand px-2.5 py-0.5 text-[14px] font-semibold text-white">{ready ? t.name : "初階"}</span>題目，到首頁可以切換難度。
      </p>
      <MascotSay face="wink" className="mt-3" text="每個遊戲都能拿 XP，集滿徽章還會解鎖新的難度喔。" />
      <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">{gamesFor(S).map((g) => <GameRow key={g.id} g={g} s={S} ready={ready} />)}</div>
    </div>
  );
}
