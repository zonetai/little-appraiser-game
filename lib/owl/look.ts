/* 我的小泰：衣櫃裡可以換的東西。預設（藍色、沒帽子、沒眼鏡、空手）就是估小泰原本的樣子。
   存在遊戲狀態的 look 欄位；舊存檔沒有這個欄位，就用預設。 */
import type { GameState } from "@/lib/content";

export type Look = { c: string; hat: string; glasses: boolean; tool: string };
export const DEFAULT_LOOK: Look = { c: "blue", hat: "none", glasses: false, tool: "none" };

/* 解鎖條件：lv 是等級（1 起算），stk 是貼紙簿裡要有幾張貼紙（徽章） */
type Need = { lv?: number; stk?: number };
type Opt = { id: string; name: string; need?: Need };

/* 領結與眉毛羽毛的顏色：main 是主色，dark 是羽毛裡的深色線 */
export const COLORS: (Opt & { main: string; dark: string })[] = [
  { id: "blue", name: "羽毛藍", main: "#1689c7", dark: "#0f6fa3" },
  { id: "green", name: "葉子綠", main: "#4fae3e", dark: "#2e7a24" },
  { id: "coral", name: "屋頂橘", main: "#ff7a59", dark: "#c9512f" },
  { id: "purple", name: "葡萄紫", main: "#7556c8", dark: "#53389c", need: { lv: 2 } },
  { id: "pink", name: "櫻花粉", main: "#f17aa8", dark: "#c64b7c", need: { lv: 3 } },
  { id: "gold", name: "星星金", main: "#f2b01e", dark: "#b07a00", need: { stk: 5 } },
];
export const HATS: Opt[] = [
  { id: "none", name: "不戴" },
  { id: "hardhat", name: "安全帽" },
  { id: "detective", name: "偵探帽", need: { lv: 2 } },
  { id: "straw", name: "草帽", need: { stk: 3 } },
  { id: "santa", name: "聖誕帽", need: { lv: 3 } },
  { id: "grad", name: "學士帽", need: { lv: 4 } },
];
export const GLASSES: Opt[] = [
  { id: "off", name: "不戴" },
  { id: "on", name: "圓眼鏡", need: { stk: 1 } },
];
export const TOOLS: Opt[] = [
  { id: "none", name: "空手" },
  { id: "magnifier", name: "放大鏡" },
  { id: "tape", name: "捲尺", need: { lv: 2 } },
  { id: "calc", name: "計算機", need: { stk: 4 } },
  { id: "binoculars", name: "望遠鏡", need: { lv: 5 } },
];

export const colorOf = (id: string) => COLORS.find((c) => c.id === id) ?? COLORS[0];

/* 解鎖了沒；沒解鎖就回傳要寫給孩子看的條件 */
export function lockReason(need: Need | undefined, lv: number, stickers: number, levelName: (lv: number) => string): string | null {
  if (!need) return null;
  if (need.lv && lv < need.lv) return `升到 Lv.${need.lv}「${levelName(need.lv)}」`;
  if (need.stk && stickers < need.stk) return `貼紙簿集到 ${need.stk} 張貼紙`;
  return null;
}

/* 讀存檔裡的 look：欄位缺了或值不認得，就換回預設 */
export function lookOf(s: GameState | null | undefined): Look {
  const o = (s?.look ?? {}) as Partial<Look>;
  return {
    c: COLORS.some((x) => x.id === o.c) ? o.c! : DEFAULT_LOOK.c,
    hat: HATS.some((x) => x.id === o.hat) ? o.hat! : DEFAULT_LOOK.hat,
    glasses: o.glasses === true,
    tool: TOOLS.some((x) => x.id === o.tool) ? o.tool! : DEFAULT_LOOK.tool,
  };
}
