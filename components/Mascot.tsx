"use client";
/* 估小泰：會輕輕晃的表情＋對話泡泡（選單、空白處、結算用）。點一下會扭一下、換一句話。 */
import { useRef, useState } from "react";
import { GXT, MASCOT, faceSrc } from "@/lib/ui/mascot";
import { replay } from "@/lib/ui/fx";
import { sfx } from "@/lib/game/sfx";
import { Pic } from "@/components/Pic";

export function MascotSay({ face = "normal", text, size = 64, className = "", tone = "card" }:
  { face?: string; text: React.ReactNode; size?: number; className?: string; tone?: "card" | "brand" }) {
  const img = useRef<HTMLImageElement>(null);
  const [extra, setExtra] = useState<string | null>(null);
  const poke = () => {
    sfx.click();
    replay(img.current, "wiggle");
    const keys = Object.keys(GXT);
    setExtra(GXT[keys[Math.floor(Math.random() * keys.length)]][1]);
  };
  return (
    <div className={`flex items-end gap-2 ${className}`}>
      <button type="button" onClick={poke} className="shrink-0 rounded-full" aria-label={`戳一下${MASCOT}`}>
        <Pic w={size} ref={img} src={faceSrc(face)} alt="" width={size} height={size} className="bob object-contain" style={{ width: size, height: size }} />
      </button>
      <div className={`zhuyin relative mb-2 rounded-[20px] rounded-bl-[6px] border-[3px] border-ink px-4 py-2.5 text-[16px] shadow-[4px_4px_0_#1b1b1b] ${tone === "brand" ? "bg-brand text-white" : "bg-card text-ink"}`}>
        {extra ?? text}
      </div>
    </div>
  );
}

/* 首頁卡片底部的小城市：草地跟著卡片寬度延伸，房子維持原本大小靠右排（不會被放大切掉） */
export function Skyline({ className = "" }: { className?: string }) {
  return (
    <div className={`pointer-events-none ${className}`} aria-hidden>
      <svg viewBox="0 0 360 24" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-6 w-full">
        <path d="M0 10 Q90 0 180 8 T360 6 V24 H0Z" fill="#9bd77f" />
      </svg>
      <svg viewBox="0 0 260 60" className="absolute bottom-0 right-3 h-[52px] w-auto sm:right-8 sm:h-[60px]" stroke="#1b1b1b" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" filter="url(#sk)">
        <rect x="8" y="28" width="34" height="26" fill="#fff" />
        <path d="M4 30 L25 12 L46 30Z" fill="#ff7a59" />
        <rect x="20" y="40" width="9" height="14" fill="#1689c7" />
        <rect x="58" y="6" width="30" height="48" fill="#fff" />
        {[0, 1, 2, 3].map((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={63 + c * 12} y={12 + r * 9} width="7" height="5" fill="#b8e1f5" strokeWidth="1.8" />))}
        <circle cx="106" cy="38" r="11" fill="#5bb549" />
        <path d="M106 49v5" />
        <rect x="124" y="26" width="40" height="28" fill="#fff" />
        <path d="M120 28 L144 10 L168 28Z" fill="#ffc531" />
        <rect x="132" y="34" width="8" height="7" fill="#b8e1f5" strokeWidth="1.8" />
        <rect x="148" y="34" width="8" height="7" fill="#b8e1f5" strokeWidth="1.8" />
        <rect x="182" y="18" width="26" height="36" fill="#fff" />
        <path d="M188 26h16M188 34h16M188 42h16" strokeWidth="1.8" />
        <circle cx="228" cy="43" r="8" fill="#5bb549" />
        <path d="M0 54.5h260" strokeWidth="3" />
      </svg>
    </div>
  );
}
