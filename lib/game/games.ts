"use client";
/* 遊樂場的遊戲清單（名稱、說明、進度），照舊版 gameList()＋tiers.js 的估價計算所 */
import type { Icon } from "@phosphor-icons/react";
import type { Hue } from "@/lib/ui/hue";
import { Binoculars, Brain, Calculator, City, Coins, Detective, HouseSimple, PuzzlePiece, Target, Timer } from "@phosphor-icons/react";
import { CITY_LEVELS, MISSIONS, type GameState } from "@/lib/content";
import { tierOf, tstat } from "./store";

/* 任務、城市關卡依階層分開：初階看沒有 tier 的，中階／進階看自己那一階的 */
const inTier = (x: { tier?: string }, s: GameState) => (tierOf(s) === "basic" ? !x.tier : x.tier === tierOf(s));
const ofTier = <T extends { tier?: string }>(list: T[], s: GameState) => list.filter((x) => inTier(x, s));

export type GameInfo = { id: string; name: string; desc: string; Icon: Icon; hue: Hue; prog: (s: GameState) => string; ready: boolean };

export const GAMES: GameInfo[] = [
  { id: "survey", hue: "sun", name: "今日委託・現勘", desc: "每天一間房子，45 秒找線索，自己估價、蓋章，看看跟估小泰差多少。", Icon: Binoculars, ready: true,
    prog: (s) => `連續 ${(s.surveyStreak as number) || 0} 天` },
  { id: "mission", hue: "coral", name: "估價師出任務", desc: "銀行、法院、都更、徵收……跟著真實情境一步步做決定。", Icon: Detective, ready: true,
    prog: (s) => { const l = ofTier(MISSIONS, s); return `完成 ${l.filter((m) => s.missions?.[m.id] != null).length} / ${l.length} 個任務`; } },
  { id: "quiz", hue: "teal", name: "快問快答", desc: "練習模式自選主題，挑戰模式 15 題計時連擊。", Icon: Brain, ready: true,
    prog: (s) => tierOf(s) === "basic" ? `練習 ${s.quizBest}/10 · 挑戰 ${s.chalBest}/15` : `挑戰最佳 ${tstat(s).chalBest || 0}/15` },
  { id: "price", hue: "sun", name: "哪間比較貴？", desc: "兩間房子比一比，猜每坪誰貴，學會影響房價的因素。", Icon: Coins, ready: true,
    prog: (s) => `最佳連勝 ${tierOf(s) === "basic" ? s.priceStreakBest : tstat(s).priceStreakBest || 0}` },
  { id: "estimate", hue: "sky", name: "價格猜猜樂", desc: "看三個成交案例和調整條件，估出標的的單價。", Icon: Target, ready: true,
    prog: (s) => `拿到 3 顆星 ${tierOf(s) === "basic" ? s.est3 : tstat(s).est3 || 0} 次` },
  { id: "city", hue: "leaf", name: "城市規劃師", desc: "在格子地圖放公園、捷運和工廠，讓住宅地價最高。", Icon: City, ready: true,
    prog: (s) => { const l = CITY_LEVELS.map((L, i) => ({ L, i })).filter(({ L }) => inTier(L, s)); return `通關 ${l.filter(({ i }) => s.city?.[i] != null).length} / ${l.length}`; } },
  { id: "tf", hue: "grape", name: "真假快答", desc: "限時判斷敘述是真是假，答得越多越好。", Icon: Timer, ready: true,
    prog: (s) => `最佳 ${tierOf(s) === "basic" ? s.tfBest : tstat(s).tfBest || 0} 題` },
  { id: "comp", hue: "sun", name: "找鄰居", desc: "從成交案例裡挑出最像的比較標的（比較法）。", Icon: HouseSimple, ready: true,
    prog: (s) => `累計答對 ${tierOf(s) === "basic" ? s.compCorrect : tstat(s).compCorrect || 0} 題` },
  { id: "match", hue: "coral", name: "名詞連連看", desc: "翻牌配對專有名詞和它的意思。", Icon: PuzzlePiece, ready: true,
    prog: (s) => `完成 ${s.matchDone} 局` },
];

export const CALC_GAME: GameInfo = {
  id: "calc", hue: "grape", name: "估價計算所", desc: "動手算：容積、折舊、收益、調整率，一局 10 題。", Icon: Calculator, ready: true,
  prog: (s) => `10 題全對 ${tstat(s).calcPerfect || 0} 次`,
};

/* 中階以上多一個「估價計算所」，排在第二個（同舊版） */
export function gamesFor(s: GameState) {
  const list = GAMES.slice();
  if (tierOf(s) !== "basic") list.splice(1, 0, CALC_GAME);
  return list;
}

/* ---------- 遊樂場的五個區（2026-12 改版） ----------
   原本 10 個遊戲平鋪，孩子不知道先玩哪個。現在照「估價師的一天」分成五區，
   小鎮上的建築也是同一套：事務所＝今日委託、銀行＝出任務、房仲店＝估價工作室、挑戰賽館＝練功房、工地＝城市規劃。 */
export type ZoneId = "survey" | "mission" | "studio" | "gym" | "city";
export type Zone = { id: ZoneId; name: string; tag: string; desc: string; href: string; bld: "office" | "bank" | "shop" | "arena" | "site"; hue: Hue; games?: string[] };

export const ZONES: Zone[] = [
  { id: "survey", name: "今日委託", tag: "每天一間", desc: "跟著估小泰出門現勘，找線索、自己估價、蓋章。", href: "/play/survey", bld: "office", hue: "sun" },
  { id: "mission", name: "出任務", tag: "故事模式", desc: "銀行、法院、都更、徵收……在真實情境裡做決定。", href: "/play/mission", bld: "bank", hue: "coral" },
  { id: "studio", name: "估價工作室", tag: "一步一步學估價", desc: "從比價、挑鄰居、調整到算出價錢，照估價師的步驟練。", href: "/play/studio", bld: "shop", hue: "sky", games: ["price", "comp", "estimate", "calc"] },
  { id: "gym", name: "練功房", tag: "快速複習", desc: "快問快答、真假快答、名詞連連看，挑一種練功。", href: "/play/gym", bld: "arena", hue: "grape", games: ["quiz", "tf", "match"] },
  { id: "city", name: "城市規劃", tag: "動手蓋", desc: "在地圖上放公園、捷運和工廠，看地價怎麼變。", href: "/play/city", bld: "site", hue: "leaf" },
];

/* 工作室的四個步驟：每一步在估價流程裡做什麼 */
export const STUDIO_STEPS: { id: string; step: string; what: string }[] = [
  { id: "price", step: "看懂房價", what: "兩間房子比一比，找出讓房子變貴、變便宜的原因。" },
  { id: "comp", step: "挑比較標的", what: "從成交案例裡，挑出跟要估的房子最像的「鄰居」。" },
  { id: "estimate", step: "調整與估價", what: "把鄰居跟標的不一樣的地方調整好，估出每坪價格。" },
  { id: "calc", step: "動手算", what: "容積、折舊、收益、調整率，用算式算出來。" },
];
export const gameById = (id: string) => (id === "calc" ? CALC_GAME : GAMES.find((g) => g.id === id)!);
