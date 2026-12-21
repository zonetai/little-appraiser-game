"use client";
/* 遊戲狀態：XP、等級、徽章、階層、逐題紀錄。
   規則照舊版 app.js＋tiers.js（XP 倍率、徽章條件、解鎖），存檔格式也一樣，舊進度直接沿用。 */
import { useSyncExternalStore } from "react";
import { BADGES, LEVELS, tierInfo, type GameState, type TierId } from "@/lib/content";
import { sfx } from "./sfx";

export const KEY = "kid-appraiser-v2";
export const LOGKEY = "kid-appraiser-log";

export function defaults(): GameState {
  return {
    name: "", xp: 0, read: [], badges: [], quizBest: 0, chalBest: 0, priceStreak: 0, priceStreakBest: 0,
    compCorrect: 0, est3: 0, estPlayed: 0, tfBest: 0, matchDone: 0, matchBestMoves: 0, city: {}, missions: {},
    sound: true, plays: 0, tier: "basic", unlocked: { mid: false, adv: false }, t: { mid: {}, adv: {} },
  };
}
export function normalize(o: unknown): GameState {
  const s = Object.assign(defaults(), (o && typeof o === "object" ? o : {}) as Partial<GameState>);
  s.tier = s.tier || "basic";
  s.unlocked = Object.assign({ mid: false, adv: false }, s.unlocked || {});
  s.t = Object.assign({ mid: {}, adv: {} }, s.t || {});
  if (!Array.isArray(s.read)) s.read = [];
  if (!Array.isArray(s.badges)) s.badges = [];
  return s;
}

/* ---------- 讀寫與訂閱 ---------- */
let S: GameState = defaults();
let loaded = false;
const SERVER = defaults();
const listeners = new Set<() => void>();
const hooks: { onSave?: () => void; onLog?: () => void } = {};

function ensure() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { S = normalize(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { S = normalize({}); }
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    try { S = normalize(JSON.parse(e.newValue || "{}")); listeners.forEach((f) => f()); } catch {}
  });
}
export function getState() { ensure(); return S; }
function subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
export function useGame() { return useSyncExternalStore(subscribe, getState, () => SERVER); }
export function useHydrated() { return useSyncExternalStore(subscribe, () => true, () => false); }

function commit() {
  S = { ...S };
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {}
  listeners.forEach((f) => f());
  hooks.onSave?.();
}
/* 改狀態：在 fn 裡直接改 s，改完存檔並通知畫面 */
export function update(fn: (s: GameState) => void) { ensure(); fn(S); commit(); }
/* 雲端同步：拉下來的進度整份換掉（不觸發上傳） */
export function replaceState(next: unknown) {
  ensure(); S = normalize(next);
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {}
  listeners.forEach((f) => f());
}
export function setHooks(h: typeof hooks) { Object.assign(hooks, h); }

/* ---------- 畫面回饋（通知、慶祝、彩帶）：由 Feedback 元件顯示 ---------- */
export type FeedbackEvent =
  | { kind: "toast"; msg: string; tone?: "xp" | "badge" | "info" }
  | { kind: "celebrate"; sticker: string; title: string; msg?: string }
  | { kind: "confetti"; n?: number };
const fbListeners = new Set<(e: FeedbackEvent) => void>();
export function onFeedback(fn: (e: FeedbackEvent) => void) { fbListeners.add(fn); return () => { fbListeners.delete(fn); }; }
export function feedback(e: FeedbackEvent) { fbListeners.forEach((f) => f(e)); }
export const toast = (msg: string, tone?: "xp" | "badge" | "info") => feedback({ kind: "toast", msg, tone });

/* ---------- 階層 ---------- */
export function tierOf(s: GameState = getState()): TierId {
  return s.tier !== "basic" && s.unlocked?.[s.tier] ? s.tier : "basic";
}
/* 這個階層的成績存哪裡：初階存在最上層（舊版欄位），中階／進階存在 s.t.mid／s.t.adv */
export function tstat(s: GameState = getState()): Record<string, number> {
  const t = tierOf(s);
  if (t === "basic") return s as unknown as Record<string, number>;
  s.t[t] = s.t[t] || {};
  return s.t[t];
}
export function xpMult(s: GameState = getState()) {
  const t = tierOf(s);
  if (t === "mid") return 2;
  if (t === "adv") return 3;
  return s.unlocked.mid ? 0.5 : 1;
}
export function setTier(id: TierId) {
  const s = getState();
  if (id !== "basic" && !s.unlocked[id]) { toast(`${tierInfo(id).name}還沒解鎖：${tierInfo(id).unlock}`, "info"); return false; }
  update((x) => { x.tier = id; });
  toast(`切換到${tierInfo(id).name}`, "info");
  return true;
}

/* ---------- XP、等級、徽章 ---------- */
export function levelOf(xp: number) {
  let i = 0;
  LEVELS.forEach((l, k) => { if (xp >= l.xp) i = k; });
  return { lv: LEVELS[i], idx: i, next: LEVELS[i + 1] ?? null };
}
export function levelProgress(xp: number) {
  const L = levelOf(xp);
  return L.next ? (xp - L.lv.xp) / (L.next.xp - L.lv.xp) : 1;
}
/* quiet：畫面上已經顯示得到幾 XP 時（例如答題解說），不再跳通知 */
export function addXP(n: number, why = "", quiet = false) {
  if (!n) return;
  const gain = Math.max(1, Math.round(n * xpMult()));
  const before = levelOf(getState().xp).idx;
  update((s) => { s.xp += gain; });
  if (!quiet) toast(`+${gain} XP${why ? " " + why : ""}`, "xp");
  const after = levelOf(getState().xp);
  if (after.idx > before) {
    sfx.level(); feedback({ kind: "confetti", n: 200 });
    feedback({ kind: "celebrate", sticker: "qingzhu", title: "升級了", msg: `你現在是「${after.lv.name}」` });
  }
  checkBadges();
}
export function checkBadges() {
  const s = getState();
  const hadAdv = s.badges.includes("adv_master");
  const gained = BADGES.filter((b) => !s.badges.includes(b.id) && safeTest(b.test, s));
  if (gained.length) {
    update((x) => { gained.forEach((b) => x.badges.push(b.id)); });
    sfx.badge(); feedback({ kind: "confetti", n: 140 });
    gained.forEach((b) => toast(`獲得徽章：${b.name}`, "badge"));
    if (gained.some((b) => b.id === "master"))
      feedback({ kind: "celebrate", sticker: "shengri", title: "通過估小泰初階認證", msg: "你是「小小估價師」了" });
  }
  refreshUnlocks();
  if (!hadAdv && getState().badges.includes("adv_master")) {
    feedback({ kind: "confetti", n: 260 });
    feedback({ kind: "celebrate", sticker: "shengri", title: "通過估小泰進階認證", msg: "你是「泰精準大師」了" });
  }
}
function safeTest(test: (s: GameState) => boolean, s: GameState) { try { return !!test(s); } catch { return false; } }
function refreshUnlocks() {
  const s = getState();
  let changed = false;
  if (s.badges.includes("master") && !s.unlocked.mid) {
    s.unlocked.mid = true; changed = true;
    feedback({ kind: "celebrate", sticker: "qingzhu", title: "中階解鎖", msg: "通過初階認證，題目開始要動腦計算囉" });
  }
  if (s.badges.includes("mid_master") && !s.unlocked.adv) {
    s.unlocked.adv = true; changed = true;
    feedback({ kind: "celebrate", sticker: "shengri", title: "進階解鎖", msg: "通過中階認證，像真正的估價師一樣思考" });
  }
  if (changed) { commit(); checkBadges(); }
}

/* ---------- 逐題答題紀錄（localStorage「kid-appraiser-log」，登入後同步到雲端） ---------- */
export type LogEvent = {
  game: string; world?: string | null; question?: string | null; chosen?: string | null; correct?: string | null;
  ok?: boolean | null; extra?: Record<string, unknown>; t?: number; p?: number; ts?: string;
};
export function readLog(): LogEvent[] {
  try { return JSON.parse(localStorage.getItem(LOGKEY) || "[]"); } catch { return []; }
}
/* 有計分的遊戲：每題記下作答花了幾毫秒（extra.ms，老師報表與後台用），從題目出現（markShown）算起 */
export const SCORED = ["quiz", "tf", "price", "estimate", "comp", "city", "mission", "calc"];
let qShownAt = 0;
export function markShown() { qShownAt = Date.now(); }
export function logEvent(ev: LogEvent) {
  const ms = qShownAt && SCORED.includes(ev.game) ? { ms: Date.now() - qShownAt } : {};
  const e: LogEvent = { ...ev, extra: { tier: tierOf(), ...ms, ...(ev.extra || {}) }, t: Date.now(), p: 1 };
  let log = readLog(); log.push(e);
  if (log.length > 1500) log = log.slice(-1500);
  try { localStorage.setItem(LOGKEY, JSON.stringify(log)); } catch {}
  hooks.onLog?.();
}

export function toggleSound() { update((s) => { s.sound = !s.sound; }); if (getState().sound) sfx.ok(); }
/* 注音：預設打開；大一點的孩子可以在「我的」關掉，估小泰說的話就改成一般字 */
export function toggleZhuyin() { update((s) => { s.zhuyin = s.zhuyin === false; }); }
