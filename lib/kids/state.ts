"use client";
/* 幼兒園版的進度：只存在這台裝置的 localStorage（不登入、不上傳）。
   key 與格式跟舊版 kids.js 一樣（{ stars, stickers, games: { id: { plays, best } }, sound }），
   舊網址搬家（move.js）帶過來的進度直接沿用。 */
import { useSyncExternalStore } from "react";

export const KEY = "kid-appraiser-kinder";
export type GameStat = { plays: number; best: number };
export type KidsState = { stars: number; stickers: string[]; games: Record<string, GameStat>; sound: boolean };

function fresh(): KidsState { return { stars: 0, stickers: [], games: {}, sound: true }; }
function load(): KidsState {
  try { return Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { return fresh(); }
}

const SERVER = fresh();
let K: KidsState | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());

export function getKids(): KidsState {
  if (typeof window === "undefined") return SERVER;
  if (!K) {
    K = load();
    window.addEventListener("storage", (e) => { if (e.key === KEY) { K = load(); emit(); } });
  }
  return K;
}
/* 改進度：在 fn 裡直接改 k，改完存檔並通知畫面 */
export function updateKids(fn: (k: KidsState) => void) {
  const k = getKids();
  fn(k);
  K = { ...k };
  try { localStorage.setItem(KEY, JSON.stringify(K)); } catch {}
  emit();
}
function subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
export function useKids() { return useSyncExternalStore(subscribe, getKids, () => SERVER); }

/* 難度：玩 0–1 次是 0、2–4 次是 1、5 次以上是 2 */
export function level(id: string) {
  const p = (getKids().games[id] || { plays: 0 }).plays || 0;
  return p < 2 ? 0 : p < 5 ? 1 : 2;
}
