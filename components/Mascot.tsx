"use client";
/* 估小泰：會輕輕晃的表情＋對話泡泡（選單、空白處、結算用）。點一下會扭一下、換一句話。 */
import { useRef, useState } from "react";
import { GXT, MASCOT, faceSrc } from "@/lib/ui/mascot";
import { replay } from "@/lib/ui/fx";
import { sfx } from "@/lib/game/sfx";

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
        <img ref={img} src={faceSrc(face)} alt="" width={size} height={size} className="bob object-contain" style={{ width: size, height: size }} />
      </button>
      <div className={`relative mb-2 rounded-[20px] rounded-bl-md px-4 py-2.5 text-[15px] leading-relaxed ${tone === "brand" ? "bg-brand text-white" : "bg-card text-ink shadow-card"}`}>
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
        <path d="M0 10 Q90 0 180 8 T360 6 V24 H0Z" fill="#bfe6c4" />
      </svg>
      <svg viewBox="0 0 260 60" className="absolute bottom-0 right-3 h-[52px] w-auto sm:right-8 sm:h-[60px]">
        <rect x="8" y="28" width="34" height="26" rx="3" fill="#ffd27a" />
        <path d="M4 30 L25 12 L46 30Z" fill="#f2735a" />
        <rect x="20" y="40" width="9" height="14" rx="2" fill="#c98a3a" />
        <rect x="58" y="6" width="30" height="48" rx="4" fill="#8fd3e8" />
        {[0, 1, 2, 3].map((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={63 + c * 12} y={12 + r * 9} width="7" height="5" rx="1.5" fill="#fff" opacity=".85" />))}
        <circle cx="106" cy="38" r="11" fill="#5cbf74" />
        <rect x="104" y="44" width="4" height="10" fill="#a0723f" />
        <rect x="124" y="26" width="40" height="28" rx="3" fill="#c7b6f2" />
        <path d="M120 28 L144 10 L168 28Z" fill="#13858c" />
        <rect x="132" y="34" width="8" height="7" rx="1.5" fill="#fff" />
        <rect x="148" y="34" width="8" height="7" rx="1.5" fill="#fff" />
        <rect x="182" y="18" width="26" height="36" rx="3" fill="#ffb59f" />
        <rect x="188" y="24" width="6" height="6" rx="1.5" fill="#fff" />
        <rect x="198" y="24" width="6" height="6" rx="1.5" fill="#fff" />
        <rect x="188" y="35" width="6" height="6" rx="1.5" fill="#fff" />
        <rect x="198" y="35" width="6" height="6" rx="1.5" fill="#fff" />
        <circle cx="228" cy="43" r="8" fill="#43ad62" />
        <rect x="226" y="47" width="4" height="7" fill="#a0723f" />
        <rect x="0" y="53" width="260" height="7" fill="#bfe6c4" />
      </svg>
    </div>
  );
}
