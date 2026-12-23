/* 內容資料的型別與匯出。內容本身在 data.js（從舊版原樣搬來），改文字直接改那裡。 */
import * as D from "./data.js";

export type TierId = "basic" | "mid" | "adv";

/* 存在 localStorage「kid-appraiser-v2」與雲端 kid_save 的進度；欄位名稱與舊版完全相同，舊進度直接沿用 */
export type GameState = {
  name: string;
  xp: number;
  read: number[];
  badges: string[];
  quizBest: number;
  chalBest: number;
  priceStreak: number;
  priceStreakBest: number;
  compCorrect: number;
  est3: number;
  estPlayed: number;
  tfBest: number;
  matchDone: number;
  matchBestMoves: number;
  city: Record<string, unknown>;
  missions: Record<string, unknown>;
  sound: boolean;
  plays: number;
  tier: TierId;
  unlocked: { mid: boolean; adv: boolean };
  t: { mid: Record<string, number>; adv: Record<string, number> };
  /* 選我的小泰（2026-12 新增；舊存檔沒有這欄，讀的時候用 lib/owl/mine 的 myOwlOf 補預設） */
  myOwl?: { pic: string; color: string; bg: string };
  [k: string]: unknown;
};

export type World = { id: string; name: string; color: string; desc: string };
export type Card = { w: string; ico: string; t: string; q: string; a: string; tip: string; fun?: string };
export type QuizQ = { w: string; lv: number; q: string; o: string[]; a: number; e: string; draft?: boolean };
export type TfQ = { s: string; t: boolean; e: string; lv?: number; draft?: boolean };
export type Level = { xp: number; name: string; ico: string };
export type Badge = { id: string; ico: string; name: string; desc: string; tier?: TierId; test: (s: GameState) => boolean };
export type Tier = { id: TierId; name: string; ico: string; desc: string; unlock: string };
export type Cert = { tier: TierId; badge: string; ico: string; name: string; full: string; line: string; desc: string };
export type MissionStep = { q: string; o: string[]; a: number; e: string };
export type Mission = { id: string; tier?: TierId; ico: string; title: string; intro: string; steps: MissionStep[] };

export const WORLDS = D.WORLDS as World[];
export const CARDS = D.CARDS as Card[];
export const QUIZ = D.QUIZ as QuizQ[];
export const TF = D.TF as TfQ[];
export const PAIRS = D.PAIRS as [string, string][];
export const MISSIONS = D.MISSIONS as Mission[];
export const LEVELS = D.LEVELS as Level[];
export const BADGES = D.BADGES as Badge[];
export const TIERS = D.TIERS as Tier[];
export const CERTS = D.CERTS as Cert[];
export const EST_FEATS = D.EST_FEATS as { label: string; adj: number }[];
export const CITY_ITEMS = D.CITY_ITEMS as Record<string, { ico: string; name: string; desc: string; eff?: number[] }>;
export const CITY_LEVELS = D.CITY_LEVELS as { name: string; size: number; req: Record<string, number>; hint: string; tier?: TierId }[];

/* 舊版的名稱前面帶 emoji（「🏠 認識不動產」），新版改用線條圖示，顯示時去掉 */
const LEAD_EMOJI = /^[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F\u200D]+\s*/u;
export const plain = (s: string) => s.replace(LEAD_EMOJI, "");
export const leadEmoji = (s: string) => (s.match(LEAD_EMOJI)?.[0] ?? "").trim();

export const worldOf = (id: string) => WORLDS.find((w) => w.id === id);
export const tierInfo = (id: TierId) => TIERS.find((t) => t.id === id)!;
