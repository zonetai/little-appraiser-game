"use client";
/* 我的小泰（SVG）：頂部頭像、首頁打招呼、小鎮地圖、衣櫃預覽都用這個。
   向量畫的，放多大都清楚；look 不給就用存檔裡孩子自己搭配的樣子。 */
import { useGame, useHydrated } from "@/lib/game/store";
import { DEFAULT_LOOK, lookOf, type Look } from "@/lib/owl/look";
import { owlInner, VB_FULL, VB_HEAD } from "@/lib/owl/draw";

/* 存檔裡的樣子；還沒讀到存檔（伺服器端、剛載入）時先用預設，避免畫面閃一下別的衣服 */
export function useLook(): Look {
  const S = useGame();
  const ready = useHydrated();
  return ready ? lookOf(S) : DEFAULT_LOOK;
}

export function Owl({ look, head = false, blink = true, shadow = false, className = "", title, style }:
  { look?: Look; head?: boolean; blink?: boolean; shadow?: boolean; className?: string; title?: string; style?: React.CSSProperties }) {
  const mine = useLook();
  const l = look ?? mine;
  return (
    <svg viewBox={head ? VB_HEAD : VB_FULL} className={`owl ${head ? "overflow-hidden" : "overflow-visible"} ${className}`} style={style} role={title ? "img" : undefined}
      aria-label={title} aria-hidden={title ? undefined : true}
      // 內容是自己用固定選項組出來的 SVG（不含使用者輸入的文字）
      dangerouslySetInnerHTML={{ __html: owlInner(l, { blink, shadow, head }) }} />
  );
}
