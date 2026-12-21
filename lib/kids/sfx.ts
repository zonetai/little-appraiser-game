"use client";
/* 幼兒園版音效：用瀏覽器合成（不需要音檔），照舊版 kids.js。聲音關掉時不出聲。 */
import { getKids } from "./state";

let AC: AudioContext | null = null;
/* 取得（並喚醒）AudioContext：第一次要在使用者按下按鈕時呼叫，iPad／手機才會出聲 */
export function ac() {
  if (typeof window === "undefined") return null;
  if (!AC) {
    try {
      const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      AC = new C();
    } catch {}
  }
  if (AC && AC.state === "suspended") AC.resume().catch(() => {});
  return AC;
}
function tone(f: number, t0: number, dur: number, type: OscillatorType = "triangle", vol = 0.14, slide?: number) {
  const a = ac();
  if (!a || !getKids().sound) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0;
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
}
export const sfx = {
  pop() { tone(520, 0, 0.12, "sine", 0.16, 900); },
  tap() { tone(1200, 0, 0.05, "sine", 0.05, 1600); },
  flip() { tone(500, 0, 0.1, "triangle", 0.1, 800); },
  ok() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.07, 0.22)); },
  no() { tone(330, 0, 0.25, "sine", 0.12, 220); },
  coin() { tone(988, 0, 0.07, "square", 0.05); tone(1319, 0.07, 0.22, "square", 0.05); },
  win() { [523, 659, 784, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.11, 0.26)); },
  boing() { tone(200, 0, 0.25, "sine", 0.14, 600); },
};
