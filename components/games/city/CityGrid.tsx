"use client";
/* 城市規劃師的格子地圖：住宅格顯示地價（越高越綠、太低變紅），設施格是實心彩色方塊，河流山地是淡色不能蓋。
   play 時可點；結算畫面用 small 版本當縮圖。 */
import { House } from "@phosphor-icons/react";
import type { Hue } from "@/lib/ui/hue";
import { HUE } from "@/lib/ui/hue";
import { iconFor } from "@/lib/ui/icons";
import { ITEMS } from "@/lib/games/city";

/* 每種設施的代表色：加分的用綠藍黃紫青，嫌惡設施用珊瑚紅 */
export const ITEM_HUE: Record<string, Hue> = {
  home: "teal", park: "leaf", mrt: "sky", school: "sun", shop: "grape", hospital: "teal",
  factory: "coral", dump: "coral", highway: "coral", water: "sky", mountain: "sun",
};
export const itemHue = (k: string): Hue => ITEM_HUE[k] ?? "teal";

/* 住宅格的顏色（同舊版：≥140 很熱、≥110 溫、<80 冷） */
function homeTone(v: number) {
  if (v >= 140) return "bg-gold-50 text-gold-700 shadow-[inset_0_0_0_2.5px_var(--color-gold)]";
  if (v >= 110) return "bg-ok-50 text-ok-700 shadow-[inset_0_0_0_2px_rgb(47_163_95/0.25)]";
  if (v < 80) return "bg-ng-50 text-ng-700 shadow-[inset_0_0_0_2px_rgb(229_87_63/0.25)]";
  return "bg-white text-ink-2 shadow-[inset_0_0_0_2px_var(--color-line)]";
}

export function CityGrid({ grid, n, vals, onCell, small = false, disabled = false }: {
  grid: string[]; n: number; vals: (number | null)[]; onCell?: (i: number, el: HTMLElement) => void; small?: boolean; disabled?: boolean;
}) {
  const big = n <= 5, mid = n === 6;
  const ico = small ? 12 : big ? 24 : mid ? 21 : 17;
  const txt = small ? "text-[9px]" : big ? "text-[15px]" : mid ? "text-[14px]" : "text-[12px]";
  const gap = small ? 2 : n >= 7 ? 3 : 5;
  return (
    <div className="grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, gap }} role={small ? "img" : "grid"} aria-label={small ? "你的城市" : "城市地圖"}>
      {grid.map((g, i) => {
        const item = ITEMS[g];
        const fixed = !!item?.fixed;
        const v = vals[i];
        const I = iconFor(item?.ico);
        const h = HUE[itemHue(g)];
        const r = small ? "rounded-[4px]" : n >= 7 ? "rounded-[9px]" : "rounded-xl";
        const look = g === "home" ? homeTone(v ?? 100)
          : fixed ? `${h.soft} ${h.ink} opacity-90`
          : `${h.solid}`;
        /* 設施格：墨線外框＋往下推的硬邊陰影，跟全站的按鈕同一種畫法 */
        const shadow = g !== "home" && !fixed ? { boxShadow: small ? "0 0 0 1px #1b1b1b" : "0 0 0 2.5px #1b1b1b, 0 3px 0 2.5px #1b1b1b" } : undefined;
        const label = g === "home" ? `住宅，地價 ${v}` : `${item?.name}${fixed ? "（不能蓋）" : ""}`;
        const content = g === "home" ? (
          <>
            <House size={ico} weight="fill" className="opacity-35" />
            {!small && <span key={v} className={`num pop -mt-0.5 font-semibold leading-none ${txt}`}>{v}</span>}
          </>
        ) : (
          <I size={ico + (small ? 0 : 3)} weight={fixed ? "duotone" : "fill"} className={g === "home" ? "" : "pop"} />
        );
        if (small || !onCell) {
          return <span key={i} className={`grid aspect-square place-items-center ${r} ${look}`} style={shadow}>{g === "home" ? <House size={ico} weight="fill" className="opacity-35" /> : <I size={ico} weight="fill" />}</span>;
        }
        return (
          <button key={i} type="button" aria-label={label} aria-disabled={fixed || disabled || undefined}
            onClick={(e) => onCell(i, e.currentTarget)}
            className={`tap relative flex aspect-square min-w-0 flex-col items-center justify-center gap-0.5 ${r} ${look} ${fixed ? "cursor-not-allowed bg-[repeating-linear-gradient(135deg,transparent_0_6px,rgb(255_255_255/0.5)_6px_9px)]" : ""}`}
            style={shadow}>
            {content}
          </button>
        );
      })}
    </div>
  );
}
