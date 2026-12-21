"use client";
/* 小特效：答對噴星星、「+10 XP」往上飄、重播動畫。
   直接在畫面最上層加元素、播完自己移除，任何遊戲都能呼叫；使用者設定「減少動態」時不播。 */

const COLORS = ["#e0b45c", "#c98a1f", "#156b73", "#2c8452", "#7fb7b0", "#f0c873"];
const STAR = '<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><path fill="currentColor" d="M12 2.4c.4 0 .8.3 1 .7l2.3 4.9 5.3.7c.9.1 1.2 1.2.6 1.8l-3.9 3.7 1 5.3c.2.9-.8 1.6-1.6 1.1L12 18.1l-4.7 2.5c-.8.4-1.8-.2-1.6-1.1l1-5.3-3.9-3.7c-.6-.6-.3-1.7.6-1.8l5.3-.7 2.3-4.9c.2-.4.6-.7 1-.7z"/></svg>';

let layer: HTMLDivElement | null = null;
function getLayer() {
  if (!layer || !layer.isConnected) {
    layer = document.createElement("div");
    layer.className = "fx-layer";
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);
  }
  return layer;
}
const reduced = () => typeof window === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches;

/* 從畫面上某一點噴出 n 顆星星；spread 是飛多遠（px） */
export function burst(x: number, y: number, n = 12, spread = 90) {
  if (reduced()) return;
  const L = getLayer();
  for (let i = 0; i < n; i++) {
    const s = document.createElement("span");
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.6;
    const d = spread * (0.55 + Math.random() * 0.6);
    const size = 10 + Math.random() * 13;
    s.className = "fx-star";
    s.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;color:${COLORS[i % COLORS.length]};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;--r:${(Math.random() - 0.5) * 300}deg;animation-delay:${Math.random() * 70}ms`;
    s.innerHTML = STAR;
    L.appendChild(s);
    setTimeout(() => s.remove(), 1000);
  }
}

/* 從元素中心噴星星 */
export function burstFrom(el: Element | null | undefined, n?: number, spread?: number) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, n, spread);
}

/* 在元素上方飄出一段字（「+10 XP」） */
export function floatText(el: Element | null | undefined, text: string) {
  if (!el || reduced()) return;
  const r = el.getBoundingClientRect();
  const s = document.createElement("span");
  s.className = "fx-float";
  s.textContent = text;
  s.style.left = `${r.left + r.width / 2}px`;
  s.style.top = `${r.top - 6}px`;
  getLayer().appendChild(s);
  setTimeout(() => s.remove(), 1200);
}

/* 重播某個動畫 class（同一個元素連續觸發時用） */
export function replay(el: HTMLElement | null | undefined, cls: string) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}
