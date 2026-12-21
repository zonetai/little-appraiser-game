"use client";
/* 幼兒園版的彩帶與點擊星光（畫在最上層的 canvas，照舊版 kids.js）。使用者設定「減少動態」時不播。 */
import { reducedMotion } from "./util";

type P = { x: number; y: number; vx: number; vy: number; r: number; c: string; life: number; rot: number; star: boolean; g: number };
const COLORS = ["#f5a524", "#3f9ee0", "#f2735a", "#43ad62", "#8f6fd8", "#ffcf3f", "#ff8fb1"];
const SPARK = ["#ffcf3f", "#ffd6e8", "#fff3a0", "#9be7ff"];
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

let canvas: HTMLCanvasElement | null = null;
let parts: P[] = [];
let raf = 0;

/* KidsApp 掛上 canvas；卸載時傳 null */
export function setConfettiCanvas(c: HTMLCanvasElement | null) {
  canvas = c;
  if (!c) { if (raf) cancelAnimationFrame(raf); raf = 0; parts = []; }
}
function size() {
  if (!canvas) return false;
  if (canvas.width !== innerWidth || canvas.height !== innerHeight) { canvas.width = innerWidth; canvas.height = innerHeight; }
  return true;
}
function add(p: P) {
  parts.push(p);
  if (parts.length > 500) parts.splice(0, parts.length - 500);
  if (!raf) raf = requestAnimationFrame(step);
}
function starPath(g: CanvasRenderingContext2D, r: number) {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + (i * Math.PI) / 5; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  g.closePath();
}
function step() {
  if (!canvas) { raf = 0; return; }
  const g = canvas.getContext("2d");
  if (!g) { raf = 0; return; }
  g.clearRect(0, 0, canvas.width, canvas.height);
  const H = canvas.height;
  parts = parts.filter((p) => --p.life > 0 && p.y < H + 30);
  for (const p of parts) {
    p.vy += p.g; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += 0.15;
    g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.globalAlpha = Math.min(1, p.life / 20); g.fillStyle = p.c;
    if (p.star) { starPath(g, p.r); g.fill(); } else g.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 1.6);
    g.restore();
  }
  raf = parts.length ? requestAnimationFrame(step) : 0;
}

/* 從某一點噴彩帶（沒給位置就從畫面上方中間） */
export function confetti(x?: number, y?: number, n = 100) {
  if (reducedMotion() || !size()) return;
  if (x == null || y == null) { x = innerWidth / 2; y = innerHeight / 3; }
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 8;
    add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5, r: 6 + Math.random() * 6, c: pick(COLORS), life: 80 + Math.random() * 40, rot: Math.random() * 6, star: Math.random() < 0.35, g: 0.25 });
  }
}
/* 點一下畫面：小星星 */
export function sparkle(x: number, y: number) {
  if (reducedMotion() || !size()) return;
  for (let i = 0; i < 7; i++) {
    const a = Math.random() * Math.PI * 2, v = 1.5 + Math.random() * 3;
    add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, r: 7 + Math.random() * 6, c: pick(SPARK), life: 26 + Math.random() * 14, rot: 0, star: true, g: 0.06 });
  }
}
/* 從元素中心噴一小把彩帶 */
export function confettiFrom(el: Element | null | undefined, n = 40) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  confetti(r.left + r.width / 2, r.top + r.height / 2, n);
}
