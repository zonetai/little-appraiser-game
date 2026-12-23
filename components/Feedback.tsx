"use client";
/* 畫面回饋：XP／徽章通知、升級與認證的慶祝卡、彩帶。由 lib/game/store 的 feedback() 觸發。 */
import { useEffect, useRef, useState } from "react";
import { Medal, Sparkle, Info } from "@phosphor-icons/react";
import { onFeedback, type FeedbackEvent } from "@/lib/game/store";
import { MASCOT, STK, stkSrc } from "@/lib/ui/mascot";
import { burst } from "@/lib/ui/fx";
import { Pic } from "@/components/Pic";

type Toast = { id: number; msg: string; tone?: "xp" | "badge" | "info" };
type Cele = { sticker: string; title: string; msg?: string };

export function Feedback() {
  const [toast, setToast] = useState<Toast | null>(null);
  const [cele, setCele] = useState<Cele | null>(null);
  const queue = useRef<Toast[]>([]);
  const busy = useRef(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const confettiRef = useRef<(n?: number) => void>(() => {});

  useEffect(() => {
    let id = 0;
    const next = () => {
      const t = queue.current.shift();
      if (!t) { busy.current = false; setToast(null); return; }
      busy.current = true; setToast(t);
      setTimeout(() => { setToast(null); setTimeout(next, 220); }, 1800);
    };
    return onFeedback((e: FeedbackEvent) => {
      if (e.kind === "toast") {
        if (e.tone === "xp" && queue.current.some((q) => q.tone === "xp")) return;
        if (queue.current.length > 4) queue.current.shift();
        queue.current.push({ id: ++id, msg: e.msg, tone: e.tone });
        if (!busy.current) next();
      } else if (e.kind === "celebrate") setCele({ sticker: e.sticker, title: e.title, msg: e.msg });
      else if (e.kind === "confetti") confettiRef.current(e.n);
    });
  }, []);

  /* 彩帶：canvas 畫小紙片，畫完就收起來 */
  useEffect(() => {
    let ps: { x: number; y: number; vx: number; vy: number; r: number; c: string; rot: number; vr: number }[] = [];
    let running = false;
    const cols = ["#1689c7", "#ffc531", "#5bb549", "#ff7a59", "#8f6fd8", "#ffffff", "#ffc531"];
    confettiRef.current = (n = 120) => {
      const c = canvas.current;
      if (!c || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      c.width = innerWidth; c.height = innerHeight;
      if (ps.length > 400) return;
      for (let i = 0; i < n; i++) ps.push({ x: Math.random() * c.width, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 4, vy: 2 + Math.random() * 4, r: 4 + Math.random() * 6, c: cols[i % cols.length], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3 });
      if (running) return;
      running = true; c.style.display = "block";
      const ctx = c.getContext("2d")!;
      const frame = () => {
        ctx.clearRect(0, 0, c.width, c.height);
        ps.forEach((p) => { p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.rot += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 1.6); ctx.restore(); });
        ps = ps.filter((p) => p.y < c.height + 20);
        if (ps.length) requestAnimationFrame(frame); else { c.style.display = "none"; running = false; }
      };
      frame();
    };
  }, []);

  useEffect(() => {
    if (!cele) return;
    const b = setTimeout(() => burst(innerWidth / 2, innerHeight / 2 - 60, 24, 190), 250);
    const t = setTimeout(() => setCele(null), 3600);
    return () => { clearTimeout(b); clearTimeout(t); };
  }, [cele]);

  const ToneIcon = toast?.tone === "badge" ? Medal : toast?.tone === "xp" ? Sparkle : Info;
  return (
    <>
      <canvas ref={canvas} className="pointer-events-none fixed inset-0 z-50 hidden" aria-hidden />
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-4 md:bottom-auto md:top-20" aria-live="polite">
        {toast && (
          <div key={toast.id} className={`pop flex items-center gap-2 rounded-full px-5 py-3 text-[16px] font-semibold shadow-lift ${toast.tone === "xp" ? "bg-gold-50 text-gold-700" : toast.tone === "badge" ? "bg-grape text-white" : "bg-ink text-white"}`}>
            <ToneIcon size={20} weight="fill" className={toast.tone === "badge" ? "wiggle" : ""} />{toast.msg}
          </div>
        )}
      </div>
      {cele && (
        <button type="button" onClick={() => setCele(null)} className="fixed inset-0 z-50 grid place-items-center bg-ink/35 p-6 backdrop-blur-[3px]" aria-label="關閉">
          <div className="pop relative w-full max-w-xs overflow-hidden rounded-[32px] bg-card px-6 pb-6 pt-4 text-center shadow-lift">
            <div className="relative mx-auto grid h-44 place-items-center">
              <span className="rays absolute left-1/2 top-1/2 size-72 -translate-x-1/2 -translate-y-1/2" aria-hidden />
              <Pic h={160} src={stkSrc(cele.sticker)} alt={`${MASCOT}：${(STK[cele.sticker] ?? STK.jiayou)[0]}`} className="mascot-in relative h-40 w-auto" />
            </div>
            <p className="relative mt-2 font-display text-[26px]">{cele.title}</p>
            {cele.msg && <p className="relative mt-1 text-[16px] text-ink-2">{cele.msg}</p>}
            <p className="relative mt-4 text-[13px] text-ink-3">點一下繼續</p>
          </div>
        </button>
      )}
    </>
  );
}
