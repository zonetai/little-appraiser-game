/* 「選我的小泰」：從公司原本的估小泰圖裡挑一張當自己的小泰——表情圖（gxt-*）、戴眼鏡的估小泰、
   換了領結和眉毛顏色的版本（scripts/owl-variants.mjs 只把原圖的藍綠色換色相，不畫新東西），
   以及貼紙簿裡已經拿到的貼圖。頭像外框可以換底色（只改小泰外面）。
   存在遊戲狀態的 myOwl；舊存檔沒有這欄，就用預設（原本的估小泰、白底）。 */
import { BADGES, LEVELS, type GameState } from "@/lib/content";
import { GXT, STK, STK_ORDER } from "@/lib/ui/mascot";

export type MyOwl = { pic: string; color: string; bg: string };
export const DEFAULT_MY_OWL: MyOwl = { pic: "owl", color: "blue", bg: "white" };

/* 解鎖條件：lv 等級（1 起算）、stk 貼紙簿裡幾張、badge 拿到哪一枚徽章 */
export type Need = { lv?: number; stk?: number; badge?: string };
export type PicOpt = { id: string; name: string; file: string; colors?: boolean; need?: Need; sticker?: boolean };

const face = (k: string, need?: Need, colors = false): PicOpt => ({ id: `gxt-${k}`, name: GXT[k][0], file: `gxt-${k}.png`, colors, need });
export const PICS: PicOpt[] = [
  { id: "owl", name: "比讚", file: "owl.png", colors: true },
  face("happy", undefined, true),
  face("wink", undefined, true),
  face("normal"),
  face("ok", { lv: 2 }, true),
  face("sparkle", { lv: 2 }, true),
  face("smirk", { lv: 2 }),
  face("surprised", { lv: 2 }),
  { id: "owl-glasses", name: "戴眼鏡", file: "owl-glasses.png", colors: true, need: { lv: 3 } },
  face("shy", { lv: 3 }),
  face("smug", { lv: 3 }),
  face("sleepy", { lv: 4 }),
  face("skeptical", { lv: 4 }),
  face("moved", { lv: 5 }),
  face("sweat", { lv: 5 }),
  /* 貼紙簿裡的貼圖：拿到對應的徽章才能選 */
  ...STK_ORDER.map((k, i) => ({ id: `stk-${k}`, name: STK[k][0], file: STK[k][1], sticker: true, need: { badge: BADGES[i]?.id } })),
];

/* 領結與眉毛的顏色（只有 colors: true 的圖可以換）；blue 就是原圖 */
export const COLORS: { id: string; name: string; hex: string; need?: Need }[] = [
  { id: "blue", name: "原本的藍", hex: "#1b85b3" },
  { id: "green", name: "葉子綠", hex: "#3ea32c" },
  { id: "coral", name: "屋頂紅", hex: "#e0472a" },
  { id: "purple", name: "葡萄紫", hex: "#5a32c0", need: { lv: 2 } },
  { id: "pink", name: "櫻花粉", hex: "#e0428f", need: { lv: 3 } },
  { id: "gold", name: "星星金", hex: "#d79a12", need: { stk: 5 } },
];

/* 頭像外框的底色 */
export const BGS: { id: string; name: string; hex: string }[] = [
  { id: "white", name: "白", hex: "#ffffff" },
  { id: "sky", name: "天空藍", hex: "#cdeaf8" },
  { id: "sun", name: "陽光黃", hex: "#ffe08a" },
  { id: "leaf", name: "草地綠", hex: "#c8ebb8" },
  { id: "coral", name: "蜜桃", hex: "#ffd3c4" },
  { id: "grape", name: "薰衣草", hex: "#e2d8fb" },
];

/* 解鎖條件，分兩行顯示：top 是短短的開頭（Lv.2），name 是不該斷開的名字（破殼小泰） */
export type Lock = { top: string; name: string };
export function lockOf(need: Need | undefined, s: { lv: number; badges: string[] }): Lock | null {
  if (!need) return null;
  if (need.lv && s.lv < need.lv) return { top: `升到 Lv.${need.lv}`, name: LEVELS[need.lv - 1]?.name ?? "" };
  if (need.stk && s.badges.length < need.stk) return { top: "貼紙簿", name: `集到 ${need.stk} 張` };
  if (need.badge && !s.badges.includes(need.badge)) return { top: "拿到徽章", name: BADGES.find((b) => b.id === need.badge)?.name ?? "" };
  return null;
}
/* 一行文字版（螢幕報讀用） */
export function lockReason(need: Need | undefined, s: { lv: number; badges: string[] }): string | null {
  const l = lockOf(need, s);
  return l && `${l.top}「${l.name}」`;
}

/* 讀存檔：欄位缺了、值不認得就用預設 */
export function myOwlOf(s: GameState | null | undefined): MyOwl {
  const o = (s?.myOwl ?? {}) as Partial<MyOwl>;
  return {
    pic: PICS.some((p) => p.id === o.pic) ? o.pic! : DEFAULT_MY_OWL.pic,
    color: COLORS.some((c) => c.id === o.color) ? o.color! : DEFAULT_MY_OWL.color,
    bg: BGS.some((b) => b.id === o.bg) ? o.bg! : DEFAULT_MY_OWL.bg,
  };
}
export const picOf = (id: string) => PICS.find((p) => p.id === id) ?? PICS[0];
/* 圖檔：可以換色而且選了別的顏色，就用換色版 */
export function srcOf(m: MyOwl) {
  const p = picOf(m.pic);
  return p.colors && m.color !== "blue" ? `/assets/variants/${p.id}-${m.color}.png` : `/assets/${p.file}`;
}
/* 頭像、小鎮地圖、首頁這些小地方用的圖：貼圖上有字和道具，縮小會擠成一團，
   所以選了貼圖時改用同一個顏色的比讚小泰；完整貼圖只在「我的」頁和分享圖出現 */
export function smallSrcOf(m: MyOwl) {
  return picOf(m.pic).sticker ? srcOf({ ...m, pic: "owl" }) : srcOf(m);
}
export const bgOf = (id: string) => (BGS.find((b) => b.id === id) ?? BGS[0]).hex;
