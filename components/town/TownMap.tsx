"use client";
/* 估價小鎮地圖：每棟建築是一個玩法，還沒解鎖的建築畫成灰色上鎖，讓孩子看得到下一個目標。
   建築位置用百分比，地圖跟著寬度等比縮放（設計稿 358×800）。 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LockSimple } from "@phosphor-icons/react";
import { Owl } from "@/components/owl/Owl";
import { CARDS, MISSIONS, type GameState } from "@/lib/content";
import { levelOf } from "@/lib/game/store";
import { BLD_W, BUILDINGS } from "./buildings";

/* 我的小泰平常站在今日委託前面的人行道上（設計稿座標，腳的位置） */
const OWL_HOME = { x: 90, y: 556 };
const OWL_W = 56;
const reducedMotion = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

type B = { k: keyof typeof BUILDINGS; x: number; y: number; name: string; sub: string; href: string; locked?: string; hot?: boolean };

export function TownMap({ s, ready }: { s: GameState; ready: boolean }) {
  const router = useRouter();
  const [owlAt, setOwlAt] = useState(OWL_HOME);
  const [moving, setMoving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  /* 點房子：小泰先跳到那棟房子門口，再換頁（減少動態時直接換頁） */
  const go = (e: React.MouseEvent, b: B) => {
    e.preventDefault();
    if (b.locked || moving) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || reducedMotion()) { if (e.metaKey || e.ctrlKey || e.shiftKey) window.open(b.href); else router.push(b.href); return; }
    setOwlAt({ x: b.x + (BLD_W[b.k] + 28) / 2 - 6, y: b.y + BLD_W[b.k] * 0.86 });
    setMoving(true);
    timer.current = setTimeout(() => router.push(b.href), 680);
  };
  const lv = ready ? levelOf(s.xp).idx + 1 : 1;
  const doneMissions = ready ? MISSIONS.filter((m) => !m.tier && s.missions?.[m.id] != null).length : 0;
  const basicMissions = MISSIONS.filter((m) => !m.tier).length;
  const list: B[] = [
    { k: "bank", x: 8, y: 24, name: "出任務", sub: `故事任務 ${doneMissions}/${basicMissions}`, href: "/play/mission" },
    { k: "court", x: 210, y: 40, name: "法院", sub: lv >= 6 ? "進階任務" : "Lv.6 開放", href: "/play/mission", locked: lv >= 6 ? undefined : "Lv.6 開放" },
    { k: "library", x: 14, y: 268, name: "圖書館", sub: `收集卡 ${ready ? s.read.length : 0}/${CARDS.length}`, href: "/learn" },
    { k: "shop", x: 222, y: 268, name: "估價工作室", sub: "一步一步學估價", href: "/play/studio" },
    { k: "office", x: 104, y: 400, name: "今日委託", sub: "估小泰事務所", href: "/play/survey", hot: true },
    { k: "arena", x: 14, y: 640, name: "練功房", sub: "快問快答・真假・連連看", href: "/play/gym" },
    { k: "site", x: 226, y: 620, name: "城市規劃", sub: "蓋一座城市", href: "/play/city" },
  ];
  /* 雲：跟估小泰貼圖裡的雲同一種——淡藍、底部一塊深一點的藍、細墨線 */
  const cloud = (top: number, delay: number, w = 64) => (
    <svg className="cloud-drift" style={{ top: `${top}%`, left: 0, animationDelay: `${delay}s` }} width={w} height={w * 0.45} viewBox="0 0 64 29" aria-hidden>
      <g filter="url(#sk)" strokeLinejoin="round">
        <path d="M9 26q-8 0-7-7q1-6 9-5q1-9 11-9q7 0 10 6q4-5 11-3q8 2 7 9q8-1 9 5q0 4-5 4z" fill="#c4e8fa" stroke="#1b1b1b" strokeWidth="2" />
        <path d="M5 21q22 4 54 0q3 4-4 5H9q-5 0-4-5z" fill="#8fd0f0" />
      </g>
    </svg>
  );
  /* 樹：蓬蓬的樹冠（右下一塊陰影、左上一道反光）＋樹幹＋地上的影子 */
  const tree = (x: number, y: number, r: number, k: number) => (
    <g key={k} transform={`translate(${x} ${y}) scale(${r / 20})`}>
      <ellipse cx="0" cy="21" rx="18" ry="4.5" fill="rgba(27,27,27,.15)" stroke="none" />
      <path d="M-3 6h6v15h-6z" fill="#b97a45" />
      <path d="M-19 2q-3-12 8-14q2-10 12-9q9-1 11 8q11 1 9 11q-1 9-11 9h-20q-10 0-9-5z" fill="#6cc152" />
      <path d="M4 7q10 1 13-8q4 10-6 14h-9z" fill="#46a03a" stroke="none" />
      <path d="M-11-5q2-4 7-4" stroke="#fff" strokeWidth="2.4" fill="none" />
    </g>
  );
  const ROAD = ["M-20 240 C 90 200, 160 300, 250 270 S 380 220, 410 240", "M-20 580 C 100 550, 260 630, 410 580", "M180 -10 C 165 140, 195 240, 175 410 S 185 740, 175 870"];
  const TUFTS = [[40, 150], [140, 120], [320, 300], [30, 420], [250, 470], [130, 520], [320, 640], [40, 700], [220, 800], [130, 840]];
  const FLOWERS: [number, number, string][] = [[60, 205, "#ff7a59"], [300, 215, "#ffc531"], [40, 525, "#ffc531"], [320, 520, "#ff7a59"], [150, 660, "#fff"]];
  const TREES = [[26, 190, 15], [336, 180, 13], [34, 806, 18], [74, 834, 12], [332, 462, 14], [22, 476, 12]];
  return (
    <div className="relative mx-auto aspect-[358/860] w-full max-w-[440px] overflow-hidden rounded-[26px] bg-[#a6dc86] shadow-card">
      <svg viewBox="0 0 358 860" className="absolute inset-0 h-full w-full" aria-hidden>
        <g filter="url(#sk-lg)" strokeLinejoin="round" strokeLinecap="round">
          {/* 草地的深淺色塊與小草 */}
          <g fill="#95d175"><ellipse cx="70" cy="160" rx="80" ry="40" /><ellipse cx="300" cy="420" rx="70" ry="45" /><ellipse cx="90" cy="760" rx="90" ry="40" /><ellipse cx="290" cy="740" rx="60" ry="30" /></g>
          <g stroke="#4e9d3c" strokeWidth="2" fill="none">{TUFTS.map(([x, y], i) => <path key={i} d={`M${x} ${y}l2-6 2 6 2-8 2 8`} />)}</g>
          {/* 路：粗墨線當外框，再蓋米色路面，中間一條淡淡的虛線 */}
          {ROAD.map((d, i) => <path key={`o${i}`} d={d} fill="none" stroke="#1b1b1b" strokeWidth={i === 2 ? 33 : 39} />)}
          {ROAD.map((d, i) => <path key={`f${i}`} d={d} fill="none" stroke="#f6e7bd" strokeWidth={i === 2 ? 28 : 34} />)}
          {ROAD.slice(0, 2).map((d, i) => <path key={`d${i}`} d={d} fill="none" stroke="#d6bd7f" strokeWidth="2.5" strokeDasharray="10 12" />)}
          {/* 池塘 */}
          <path d="M262 812 q44-36 92 -2 q-40 34 -92 2z" fill="#8fd0f0" stroke="#1b1b1b" strokeWidth="2.6" />
          <path d="M286 808q14-8 28 0M300 820q10-5 20 0" stroke="#fff" strokeWidth="2" fill="none" />
          {/* 小花 */}
          {FLOWERS.map(([x, y, c], i) => (
            <g key={i} transform={`translate(${x} ${y})`} stroke="#1b1b1b" strokeWidth="1.4" fill={c}>
              <circle cx="-3" cy="0" r="2.6" /><circle cx="3" cy="0" r="2.6" /><circle cx="0" cy="-3" r="2.6" /><circle cx="0" cy="3" r="2.6" /><circle r="1.6" fill="#ffc531" />
            </g>
          ))}
        </g>
        <g fill="rgba(27,27,27,.14)"><ellipse cx="78" cy="118" rx="50" ry="7" /><ellipse cx="280" cy="134" rx="48" ry="7" /><ellipse cx="78" cy="358" rx="42" ry="7" /><ellipse cx="290" cy="354" rx="42" ry="7" /><ellipse cx="180" cy="514" rx="62" ry="8" /><ellipse cx="86" cy="732" rx="50" ry="7" /><ellipse cx="292" cy="706" rx="42" ry="7" /></g>
        <g filter="url(#sk)" stroke="#1b1b1b" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">{TREES.map(([x, y, r], i) => tree(x, y, r, i))}</g>
      </svg>
      {cloud(20, -4)}{cloud(57, -14, 52)}{cloud(86, -9, 46)}
      {list.map((b) => (
        <Link key={b.k} href={b.locked ? "#" : b.href} aria-disabled={!!b.locked} onClick={(e) => go(e, b)}
          aria-label={b.locked ? `${b.name}（${b.locked}）` : `${b.name}：${b.sub}`}
          className="town-bld absolute flex flex-col items-center" style={{ left: `${(b.x / 358) * 100}%`, top: `${(b.y / 860) * 100}%`, width: `${((BLD_W[b.k] + 28) / 358) * 100}%` }}>
          <span className={`block ${b.locked ? "opacity-70 grayscale" : ""}`} style={{ width: `${(BLD_W[b.k] / (BLD_W[b.k] + 28)) * 100}%` }}>{BUILDINGS[b.k]}</span>
          {b.locked && <span className="absolute right-[6%] top-0 grid size-8 place-items-center rounded-full border-[3px] border-ink bg-gold"><LockSimple size={15} weight="bold" /></span>}
          <span className={`-mt-0.5 whitespace-nowrap rounded-xl border-[2.5px] border-ink px-2.5 pb-1 pt-0.5 text-center leading-tight shadow-[0_3px_0_#1b1b1b] ${b.hot ? "bg-gold" : "bg-white"}`}>
            <span className="block font-display text-[15px]">{b.name}</span>
            <span className="block text-[12px] text-ink-2">{b.sub}</span>
          </span>
        </Link>
      ))}
      <div className={`owl-walker ${moving ? "moving" : ""} ${owlAt.x < OWL_HOME.x ? "flip" : ""}`} aria-hidden
        style={{ left: `${((owlAt.x - OWL_W / 2) / 358) * 100}%`, top: `${((owlAt.y - OWL_W * 1.03) / 860) * 100}%`, width: `${(OWL_W / 358) * 100}%` }}>
        <span className="owl-shadow" />
        <div className="owl-body"><div className="owl-face"><Owl className="block w-full" /></div></div>
      </div>
    </div>
  );
}
