"use client";
/* 音效：用瀏覽器合成，不另外載音檔。關掉音效存在進度的 sound 欄位。
   每個音都有起音／衰減包絡，再加一點泛音，聽起來像木琴和鈴鐺，不像電子嗶聲。 */
let actx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;

function soundOn() {
  try { return JSON.parse(localStorage.getItem("kid-appraiser-v2") || "{}").sound !== false; } catch { return true; }
}
function ctx(): AudioContext | null {
  if (typeof window === "undefined" || !soundOn()) return null;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    actx = actx || new AC();
    if (actx.state === "suspended") actx.resume();
    return actx;
  } catch { return null; }
}

/* 一個音：sine 主音＋高八度泛音，快速起音後指數衰減（木琴感） */
function note(freq: number, at = 0, dur = 0.35, vol = 0.14, type: OscillatorType = "sine") {
  const a = ctx(); if (!a) return;
  const t = a.currentTime + at;
  const out = a.createGain();
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  out.connect(a.destination);
  [[1, 1], [2, 0.28], [3.01, 0.08]].forEach(([mul, lvl]) => {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq * mul, t);
    g.gain.value = lvl; o.connect(g); g.connect(out);
    o.start(t); o.stop(t + dur + 0.05);
  });
}
/* 濾過的白噪音：蓋章的「咚」、翅膀的「咻」 */
function noise(at: number, dur: number, from: number, to: number, vol: number, q = 1, type: BiquadFilterType = "bandpass") {
  const a = ctx(); if (!a) return;
  if (!noiseBuf) {
    noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = a.currentTime + at;
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = noiseBuf; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(a.destination);
  src.start(t); src.stop(t + dur + 0.05);
}
/* 往下掉的低音：蓋章、落地 */
function thud(at = 0, vol = 0.35) {
  const a = ctx(); if (!a) return;
  const t = a.currentTime + at;
  const o = a.createOscillator(), g = a.createGain();
  o.type = "sine"; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.18);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.25);
}

/* C 大調五聲音階，連續答對時一路往上爬 */
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];

export const sfx = {
  ok() { note(783.99, 0, 0.25); note(1174.66, 0.08, 0.4); },
  bad() { note(311.13, 0, 0.18, 0.1, "triangle"); note(277.18, 0.12, 0.3, 0.1, "triangle"); },
  click() { note(1318.51, 0, 0.07, 0.05); },
  tick() { note(2093, 0, 0.04, 0.025); },
  badge() { [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => note(f, i * 0.09, 0.5, 0.11)); },
  level() { [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => note(f, i * 0.085, 0.6, 0.11)); noise(0.5, 0.6, 6000, 9000, 0.03, 0.7, "highpass"); },
  /* 連續答對第 n 題：音一路變高 */
  combo(n: number) { const f = PENTA[Math.min(PENTA.length - 1, Math.max(0, n - 1))]; note(f, 0, 0.22, 0.12); note(f * 1.5, 0.06, 0.3, 0.07); },
  /* 找到線索：輕輕「啵」一聲 */
  pop() { const a = ctx(); if (!a) return; const t = a.currentTime; const o = a.createOscillator(), g = a.createGain();
    o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(980, t + 0.07);
    g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.14); },
  /* 估小泰飛進來：翅膀咻兩下 */
  whoosh() { noise(0, 0.32, 500, 2400, 0.09, 0.8); noise(0.22, 0.28, 600, 2000, 0.06, 0.8); },
  /* 蓋章：咚＋紙張沙一聲 */
  stamp() { thud(0); noise(0, 0.12, 3000, 1500, 0.08, 0.6); },
  /* 拿到經驗值：投幣叮叮 */
  coin() { note(1318.51, 0, 0.12, 0.09, "triangle"); note(1975.53, 0.07, 0.35, 0.08, "triangle"); },
};
