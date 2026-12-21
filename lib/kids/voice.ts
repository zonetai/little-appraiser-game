"use client";
/* 估小泰說話：先播預錄的 mp3（public/assets/voice/<句子雜湊>.mp3?v=版本，任何裝置都能播），
   沒有檔案或播不出來時才用瀏覽器語音。新的話會打斷舊的。照舊版 kids.js 的 say()／prompt()／replay()。
   另外管：題目太久沒動作時再說一次（armIdle）、畫面切換時全部停下來（stopAll）、估小泰的表情與跳一下（owl）。 */
import { useSyncExternalStore } from "react";
import { vh } from "./hash";
import { getKids } from "./state";
import { sfx } from "./sfx";
import { KIDS_VOX, KIDS_VOX_V } from "./voxdata";

export { vh };
export const voxURL = (h: string) => `/assets/voice/${h}.mp3?v=${KIDS_VOX_V}`;
export const hasVoice = (t: string) => !!KIDS_VOX[vh(t)];

const hasTTS = () => typeof window !== "undefined" && "speechSynthesis" in window;
let AUD: HTMLAudioElement | null = null;
function aud() {
  if (!AUD && typeof Audio !== "undefined") { AUD = new Audio(); AUD.preload = "auto"; }
  return AUD;
}
let VOICE: SpeechSynthesisVoice | null = null;
function pickVoice() {
  if (!hasTTS()) return;
  const vs = speechSynthesis.getVoices(), tw = vs.filter((v) => /zh[-_]TW/i.test(v.lang));
  VOICE = tw.find((v) => /Hanhan|Yating|HsiaoChen|Mei-?Jia|Google/i.test(v.name)) || tw[0] || vs.find((v) => /zh[-_](HK|Hant)/i.test(v.lang)) || vs.find((v) => /^zh/i.test(v.lang)) || null;
}
let inited = false;
/* 頁面載入時呼叫一次：準備播放器、挑瀏覽器語音 */
export function initVoice() {
  if (inited || typeof window === "undefined") return;
  inited = true;
  aud();
  if (hasTTS()) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
}

/* ---------- 正在說話（估小泰的嘴巴動畫用） ---------- */
let talking = false, talkId = 0;
const talkL = new Set<() => void>();
function setTalking(v: boolean) { if (talking !== v) { talking = v; talkL.forEach((f) => f()); } }
export function useTalking() {
  return useSyncExternalStore((f) => { talkL.add(f); return () => { talkL.delete(f); }; }, () => talking, () => false);
}

let sayTok = 0;
let curFin: (() => void) | null = null;
export function stopVoice() {
  if (AUD) { try { AUD.pause(); } catch {} }
  if (hasTTS()) { try { speechSynthesis.cancel(); } catch {} }
  if (curFin) { const f = curFin; curFin = null; f(); }
}
function ttsOne(text: string) {
  return new Promise<void>((res) => {
    if (!hasTTS()) { res(); return; }
    let done = false;
    const fin = () => { if (!done) { done = true; res(); } };
    curFin = fin;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = VOICE ? VOICE.lang : "zh-TW"; if (VOICE) u.voice = VOICE; u.rate = 0.92; u.pitch = 1.15;
    u.onend = fin; u.onerror = fin; setTimeout(fin, 1500 + text.length * 330);
    speechSynthesis.speak(u);
  });
}
function sayOne(text: string) {
  return new Promise<void>((resolve) => {
    if (!getKids().sound || !text) { resolve(); return; }
    const my = ++talkId;
    setTalking(true);
    const res = () => { if (my === talkId) setTalking(false); resolve(); };
    const h = vh(text), a = aud();
    if (!KIDS_VOX[h] || !a) {
      if (!KIDS_VOX[h]) console.warn("[語音檔缺少]", text);
      ttsOne(text).then(res);
      return;
    }
    let done = false;
    const fin = () => { if (!done) { done = true; if (curFin === fin) curFin = null; res(); } };
    curFin = fin;
    a.onended = fin;
    a.onerror = () => { if (!done) { done = true; ttsOne(text).then(res); } };
    a.src = voxURL(h);
    const p = a.play();
    if (p && p.catch) p.catch(() => { if (!done) { done = true; ttsOne(text).then(res); } });
    setTimeout(fin, KIDS_VOX[h] * 1000 + 3000);
  });
}
/* 說一句或依序說好幾句（空字串會跳過）；新的話會打斷舊的，被打斷的那一串會直接結束 */
export function say(text: string | readonly string[]) {
  const parts = (typeof text === "string" ? [text] : text).filter(Boolean);
  stopVoice();
  const tok = ++sayTok;
  return (async () => { for (const p of parts) { if (tok !== sayTok) return; await sayOne(p); } })();
}
/* 先把常用的語音載進快取（兩條線輪流抓） */
export function prefetchVoice(list: readonly string[]) {
  let i = 0;
  const next = (): void => {
    const t = list[i++]; if (!t) return;
    const h = vh(t); if (!KIDS_VOX[h]) return next();
    fetch(voxURL(h)).catch(() => {}).finally(next);
  };
  next(); next();
}

/* ---------- 題目：再聽一次、太久沒動作再說一次 ---------- */
let lastPrompt = "";
let live = false;
let idleT: ReturnType<typeof setTimeout> | undefined;
export function setPrompt(t: string) { lastPrompt = t; }
export function prompt(t: string) { lastPrompt = t; return say(t); }
export function setLive(v: boolean) { live = v; }
export function clearIdle() { clearTimeout(idleT); }
export function armIdle() {
  clearTimeout(idleT);
  if (!live) return;
  idleT = setTimeout(() => { if (live && lastPrompt) { owlJump(); say(lastPrompt); } }, 15000);
}
/* 點估小泰或喇叭：再說一次題目 */
export function replayPrompt() { sfx.pop(); owlJump(); say(lastPrompt); armIdle(); }

/* ---------- 畫面切換：舊畫面的流程（await 之後）看到 run 變了就停 ---------- */
let RUN = 0;
export const currentRun = () => RUN;
export function stopAll() { RUN++; live = false; clearTimeout(idleT); stopVoice(); return RUN; }

/* ---------- 估小泰的表情：畫面上的估小泰（Guide、首頁）收到就換臉並跳一下 ---------- */
type OwlEv = { face?: string };
const owlL = new Set<(e: OwlEv) => void>();
export function onOwl(fn: (e: OwlEv) => void) { owlL.add(fn); return () => { owlL.delete(fn); }; }
export function owl(face: string) { owlL.forEach((f) => f({ face })); }
export function owlJump() { owlL.forEach((f) => f({})); }
export const faceUrl = (k: string) => `/assets/gxt-${k}.png`;
