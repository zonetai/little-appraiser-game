"use client";
/* 房子卡片的小零件（哪間比較貴、找鄰居共用）：房型圖示、條件圖示、可點卡片的狀態樣式 */
import type { Icon } from "@phosphor-icons/react";
import { Building, BuildingApartment, House } from "@phosphor-icons/react";
import { HUE, type Hue } from "@/lib/ui/hue";

export const TYPE_ICON: Record<string, Icon> = { 透天: House, 電梯大樓: BuildingApartment, 無電梯公寓: Building };

/* 圓角小方塊＋線條圖示 */
export function Glyph({ I, hue, size = 28, weight = "duotone" }: { I: Icon; hue: Hue; size?: number; weight?: "duotone" | "fill" | "bold" }) {
  const h = HUE[hue];
  return (
    <span className={`inline-grid shrink-0 place-items-center rounded-[32%] ${h.soft} ${h.ink}`} style={{ width: size, height: size }} aria-hidden>
      <I size={Math.round(size * 0.62)} weight={weight} />
    </span>
  );
}

/* 可以點的卡片：idle 白卡、sel 選入（黃）、right 對（綠彈）、wrong 錯（紅搖）、plain 答完的白卡（不能點）、dim 淡掉 */
export type CardState = "idle" | "sel" | "right" | "wrong" | "plain" | "dim";
export function cardTone(s: CardState, locked = false) {
  const base = s === "right" ? "boing border-ok bg-ok-50 shadow-[0_4px_0_var(--color-ok)]"
    : s === "wrong" ? "shake border-ng bg-ng-50 shadow-[0_4px_0_var(--color-ng)]"
    : s === "sel" ? "pop border-sun bg-sun-50 shadow-[0_4px_0_var(--color-sun-700)]"
    : s === "plain" ? "border-line bg-white shadow-[0_4px_0_var(--color-line)]"
    : s === "dim" ? "border-line bg-white opacity-55"
    : "pillow";
  return `${base} ${locked ? "opacity-60" : ""}`;
}

/* 卡片角落的小標籤（「比較貴」「第 1 貴」「最像」） */
export function CornerTag({ children, tone }: { children: React.ReactNode; tone: "ok" | "ng" | "sun" }) {
  const c = tone === "ok" ? "bg-ok text-white" : tone === "ng" ? "bg-ng text-white" : "bg-sun text-white";
  return (
    <span className={`pop absolute -top-3 right-2 z-10 flex -rotate-3 items-center gap-1 rounded-full px-2.5 py-0.5 font-display text-[14px] shadow-[0_3px_0_rgb(0_0_0/0.12)] ${c}`}>
      {children}
    </span>
  );
}
