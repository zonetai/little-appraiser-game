"use client";
/* 估小泰的表情牆（關於本站）：點一下表情，估小泰說一句話。 */
import { useRef, useState } from "react";
import { GXT, MASCOT, faceSrc } from "@/lib/ui/mascot";
import { replay } from "@/lib/ui/fx";
import { sfx } from "@/lib/game/sfx";
import { Pic } from "@/components/Pic";

const GXT_KEYS = Object.keys(GXT).filter((k) => k !== "ok");

export function GxtGallery() {
  const [cur, setCur] = useState<string | null>(null);
  const big = useRef<HTMLImageElement>(null);
  const pickFace = (k: string) => { setCur(k); sfx.click(); requestAnimationFrame(() => replay(big.current, "wiggle")); };
  return (
    <div>
      <div className="flex min-h-24 items-center gap-3 rounded-3xl bg-brand-50 p-3" aria-live="polite">
        <Pic w={80} ref={big} src={faceSrc(cur ?? "normal")} alt="" className="size-20 shrink-0 object-contain" />
        <p className="text-[16px] leading-relaxed text-ink">
          {cur ? <><b className="font-display font-normal text-brand">{MASCOT}（{GXT[cur][0]}）</b><br />{GXT[cur][1]}</> : "點下面任何一個表情，看看估小泰在說什麼。"}
        </p>
      </div>
      <ul className="plain mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-7">
        {GXT_KEYS.map((k) => (
          <li key={k}>
            <button type="button" onClick={() => pickFace(k)} aria-pressed={cur === k}
              className={`flex w-full flex-col items-center rounded-2xl p-1.5 pb-2 text-[13px] ${cur === k ? "bg-brand text-white shadow-[0_3px_0_var(--color-brand-700)]" : "pillow text-ink-2"}`}>
              <Pic w={64} src={faceSrc(k)} alt={`${MASCOT}：${GXT[k][0]}`} loading="lazy" className="aspect-square w-full max-w-16 object-contain" />
              {GXT[k][0]}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
