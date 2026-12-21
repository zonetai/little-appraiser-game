"use client";
/* 估價小鎮地圖：每棟建築是一個玩法，還沒解鎖的建築畫成灰色上鎖，讓孩子看得到下一個目標。
   建築位置用百分比，地圖跟著寬度等比縮放（設計稿 358×800）。 */
import Link from "next/link";
import { LockSimple } from "@phosphor-icons/react";
import { CARDS, MISSIONS, type GameState } from "@/lib/content";
import { levelOf, tierOf } from "@/lib/game/store";
import { BLD_W, BUILDINGS } from "./buildings";

type B = { k: keyof typeof BUILDINGS; x: number; y: number; name: string; sub: string; href: string; locked?: string; hot?: boolean };

export function TownMap({ s, ready }: { s: GameState; ready: boolean }) {
  const lv = ready ? levelOf(s.xp).idx + 1 : 1;
  const doneMissions = ready ? MISSIONS.filter((m) => !m.tier && s.missions?.[m.id] != null).length : 0;
  const basicMissions = MISSIONS.filter((m) => !m.tier).length;
  const midOpen = ready && (s.unlocked?.mid || tierOf(s) !== "basic");
  const list: B[] = [
    { k: "bank", x: 8, y: 24, name: "銀行", sub: `故事任務 ${doneMissions}/${basicMissions}`, href: "/play/mission" },
    { k: "court", x: 210, y: 40, name: "法院", sub: lv >= 6 ? "進階任務" : "Lv.6 開放", href: "/play/mission", locked: lv >= 6 ? undefined : "Lv.6 開放" },
    { k: "library", x: 14, y: 268, name: "圖書館", sub: `收集卡 ${ready ? s.read.length : 0}/${CARDS.length}`, href: "/learn" },
    { k: "shop", x: 222, y: 268, name: "房仲店", sub: "哪間比較貴", href: "/play/price" },
    { k: "office", x: 104, y: 400, name: "估小泰事務所", sub: "今日現勘", href: "/play/survey", hot: true },
    { k: "arena", x: 8, y: 580, name: "挑戰賽館", sub: "快問快答・真假", href: "/play/quiz" },
    { k: "site", x: 222, y: 570, name: "工地", sub: "蓋城市", href: "/play/city" },
    { k: "calc", x: 118, y: 690, name: "計算所", sub: midOpen ? "動手算" : "中階開放", href: "/play/calc", locked: midOpen ? undefined : "中階開放" },
  ];
  const cloud = (top: number, delay: number) => (
    <svg className="cloud-drift" style={{ top: `${top}%`, left: 0, animationDelay: `${delay}s` }} width="60" height="26" viewBox="0 0 60 26" aria-hidden>
      <path d="M8 24q-8 0-6-8q2-6 10-4q2-10 14-8q8 1 10 8q4-6 12-2q8 4 4 14z" fill="#fff" stroke="#1b1b1b" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
  return (
    <div className="relative mx-auto aspect-[358/860] w-full max-w-[440px] overflow-hidden rounded-[26px] bg-[#9bd77f] shadow-card">
      <svg viewBox="0 0 358 860" className="absolute inset-0 h-full w-full" aria-hidden>
        <path d="M-20 240 C 90 200, 160 300, 250 270 S 380 220, 410 240" fill="none" stroke="#f4e3b5" strokeWidth="34" strokeLinecap="round" />
        <path d="M-20 240 C 90 200, 160 300, 250 270 S 380 220, 410 240" fill="none" stroke="#1b1b1b" strokeWidth="2.5" strokeDasharray="10 10" />
        <path d="M-20 580 C 100 550, 260 630, 410 580" fill="none" stroke="#f4e3b5" strokeWidth="34" strokeLinecap="round" />
        <path d="M-20 580 C 100 550, 260 630, 410 580" fill="none" stroke="#1b1b1b" strokeWidth="2.5" strokeDasharray="10 10" />
        <path d="M180 -10 C 165 140, 195 240, 175 410 S 185 740, 175 870" fill="none" stroke="#f4e3b5" strokeWidth="28" />
        <path d="M270 810 q40-30 80 0 q-40 30-80 0z" fill="#7fc8ee" stroke="#1b1b1b" strokeWidth="2.5" />
        <g fill="#5bb549" stroke="#1b1b1b" strokeWidth="2.5"><circle cx="24" cy="200" r="13" /><circle cx="336" cy="190" r="11" /><circle cx="36" cy="820" r="15" /><circle cx="72" cy="840" r="10" /><circle cx="330" cy="470" r="12" /><circle cx="24" cy="480" r="10" /></g>
        <g fill="rgba(27,27,27,.14)"><ellipse cx="78" cy="118" rx="50" ry="7" /><ellipse cx="280" cy="134" rx="48" ry="7" /><ellipse cx="78" cy="358" rx="42" ry="7" /><ellipse cx="290" cy="354" rx="42" ry="7" /><ellipse cx="180" cy="514" rx="62" ry="8" /><ellipse cx="80" cy="672" rx="50" ry="7" /><ellipse cx="288" cy="656" rx="42" ry="7" /><ellipse cx="180" cy="776" rx="42" ry="7" /></g>
      </svg>
      {cloud(22, -4)}{cloud(58, -14)}
      {list.map((b) => (
        <Link key={b.k} href={b.locked ? "#" : b.href} aria-disabled={!!b.locked} onClick={(e) => { if (b.locked) e.preventDefault(); }}
          aria-label={b.locked ? `${b.name}（${b.locked}）` : `${b.name}：${b.sub}`}
          className="town-bld absolute flex flex-col items-center" style={{ left: `${(b.x / 358) * 100}%`, top: `${(b.y / 860) * 100}%`, width: `${((BLD_W[b.k] + 28) / 358) * 100}%` }}>
          {b.hot && <img src="/assets/gxt-happy.png" alt="" className="bob absolute -right-7 top-[18%] z-10 w-[34%] object-contain" />}
          <span className={`block ${b.locked ? "opacity-70 grayscale" : ""}`} style={{ width: `${(BLD_W[b.k] / (BLD_W[b.k] + 28)) * 100}%` }}>{BUILDINGS[b.k]}</span>
          {b.locked && <span className="absolute right-[6%] top-0 grid size-8 place-items-center rounded-full border-[3px] border-ink bg-gold"><LockSimple size={15} weight="bold" /></span>}
          <span className={`-mt-0.5 whitespace-nowrap rounded-xl border-[2.5px] border-ink px-2.5 pb-1 pt-0.5 text-center leading-tight shadow-[0_3px_0_#1b1b1b] ${b.hot ? "bg-gold" : "bg-white"}`}>
            <span className="block font-display text-[15px]">{b.name}</span>
            <span className="block text-[12px] text-ink-2">{b.sub}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}
