"use client";
/* 音效：用瀏覽器合成，不另外載音檔（照舊版）。關掉音效存在進度的 sound 欄位。 */
let actx: AudioContext | null = null;
function soundOn() {
  try { return JSON.parse(localStorage.getItem("kid-appraiser-v2") || "{}").sound !== false; } catch { return true; }
}
function beep(freq: number, dur: number, type: OscillatorType = "sine", vol = 0.12) {
  if (typeof window === "undefined" || !soundOn()) return;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    actx = actx || new AC();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq; g.gain.value = vol;
    o.connect(g); g.connect(actx.destination); o.start();
    g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur); o.stop(actx.currentTime + dur);
  } catch {}
}
export const sfx = {
  ok() { beep(660, 0.12); setTimeout(() => beep(880, 0.18), 90); },
  bad() { beep(220, 0.25, "sawtooth", 0.08); },
  click() { beep(520, 0.05, "triangle", 0.06); },
  badge() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.25, "triangle"), i * 110)); },
  level() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => beep(f, 0.3, "triangle"), i * 100)); },
  tick() { beep(1000, 0.03, "square", 0.03); },
};
