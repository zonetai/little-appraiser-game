"use client";
/* 每個遊戲共用的畫面零件：標題、玩法大按鈕、進度格、選項、解說、下一題、結算。
   樣式與特效都在這裡，各遊戲只管規則，整體看起來就會一致。 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Icon } from "@phosphor-icons/react";
import { ArrowClockwise, ArrowRight, CheckCircle, ListBullets, Star, XCircle } from "@phosphor-icons/react";
import { MascotSay } from "@/components/Mascot";
import { burst, burstFrom, floatText } from "@/lib/ui/fx";
import { HUE, type Hue } from "@/lib/ui/hue";
import { MASCOT, STK, faceSrc, stkSrc } from "@/lib/ui/mascot";
import { sfx } from "@/lib/game/sfx";
import { markShown } from "@/lib/game/store";
import { Pic } from "@/components/Pic";

/* 遊戲開始畫面，排法跟「遊樂場」一樣：左邊大標題、右邊小小的難度，
   下面估小泰（原圖表情）說一句話；再下面是 ModeTile 大按鈕和 HowTo 說明框。
   hue／Icon 留著給呼叫的地方用（大按鈕的顏色），標題列不再放彩色圖示塊。 */
export function GameHeader({ title, tier, face = "happy", say }: { title: string; hue?: Hue; Icon?: Icon; tier?: string; face?: string; say: React.ReactNode }) {
  return (
    <header className="rise">
      <div className="flex items-end justify-between gap-3 px-1">
        <h1 className="font-display text-[30px] leading-none">{title}</h1>
        {tier && (
          <Link href="/" className="-my-2 inline-flex min-h-10 shrink-0 items-center text-[14px] text-ink-2 underline decoration-dotted underline-offset-4 hover:text-ink">
            {tier}題目・換難度
          </Link>
        )}
      </div>
      <MascotSay face={face} text={say} size={60} className="mt-4" />
    </header>
  );
}

/* 開始畫面的大按鈕：跟遊樂場「今天先玩這個」同一種卡——粗墨線框、底下一條厚度、
   標題＋一句說明，右下角黑色圓形箭頭 */
export function ModeTile({ hue, Icon: I, title, desc, best, onClick }: { hue: Hue; Icon: Icon; title: string; desc: string; best?: string; onClick: () => void }) {
  const h = HUE[hue];
  return (
    <button type="button" onClick={onClick} className={`group flex flex-col rounded-[26px] border-[3px] border-ink p-5 text-left shadow-[0_5px_0_#1b1b1b] transition-transform active:translate-y-1 active:shadow-[0_1px_0_#1b1b1b] ${h.solid}`}>
      <span className="flex items-center gap-2.5">
        <I size={30} weight="fill" className="shrink-0" />
        <span className="font-display text-[26px] leading-tight">{title}</span>
      </span>
      <span className="mt-1.5 block text-[15px] leading-relaxed">{desc}</span>
      <span className="num mt-auto flex items-end justify-between gap-3 pt-4 text-[14px] font-semibold">
        <span className="flex items-center gap-1">{best ? <><Star size={15} weight="fill" className="shrink-0" />{best}</> : "\u00a0"}</span>
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-white transition-transform group-hover:translate-x-0.5"><ArrowRight size={20} weight="bold" /></span>
      </span>
    </button>
  );
}

/* 開始畫面最下面的說明：白底、淡墨線框（不能點，所以沒有厚度），每個遊戲同一種 */
export function HowTo({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rise rounded-[24px] border-[3px] border-ink/15 bg-white p-4 ${className}`} style={{ animationDelay: "140ms" }}>
      <h2 className="font-display text-[18px]">{title}</h2>
      <div className="mt-2 text-[15px] leading-relaxed text-ink-2">{children}</div>
    </section>
  );
}

/* 進度：每題一格，答對綠、答錯紅、目前這題主色 */
export function Dots({ results, i }: { results: (boolean | null)[]; i: number }) {
  return (
    <div className="flex gap-1" aria-hidden>
      {results.map((r, k) => (
        <span key={k} className={`h-2.5 flex-1 rounded-full transition-colors duration-300 ${r === true ? "bg-ok" : r === false ? "bg-ng" : k === i ? "bg-brand" : "bg-white shadow-[inset_0_0_0_2px_var(--color-line)]"}`} />
      ))}
    </div>
  );
}

/* 防連點（舊版 tiers.js 的 lockPanel）：題目出現後 ms 毫秒內不能作答，同時開始計算作答秒數。
   key 換了（換下一題）就重新計時；回傳 true 代表還在鎖。 */
export function useReadLock(ms: number, key: unknown): boolean {
  const [openKey, setOpenKey] = useState<unknown>(undefined);
  useEffect(() => {
    markShown();
    if (ms <= 0) { setOpenKey(key); return; }
    const t = setTimeout(() => setOpenKey(key), ms);
    return () => clearTimeout(t);
  }, [key, ms]);
  return ms > 0 && openKey !== key;
}

/* 鎖住時顯示的提示條（只在鎖 1.5 秒以上時出現，跟舊版一樣） */
export function LockBar({ ms, locked, runKey }: { ms: number; locked: boolean; runKey?: unknown }) {
  if (ms < 1500) return null;
  /* 鎖解除後不拿掉，改成「看完了」：高度不變，選項不會往上跳（不然孩子會點錯） */
  return (
    <div className="mt-3 overflow-hidden rounded-2xl bg-white shadow-card" role="status">
      <div className="flex items-center gap-2 px-3 py-2 text-[14px] text-ink-2">
        <Pic w={28} src={faceSrc(locked ? "normal" : "ok")} alt="" className="size-7 object-contain" />
        {locked ? `${MASCOT}：先把題目看完再作答…` : "看完題目了，可以作答"}
      </div>
      {locked
        ? <div key={String(runKey)} className="h-1.5 origin-left bg-sky" style={{ animation: `drain ${ms}ms linear both` }} aria-hidden />
        : <div className="h-1.5 bg-ok/60" aria-hidden />}
    </div>
  );
}

const LETTER_HUE: Hue[] = ["sky", "sun", "grape", "leaf"];
export type OptState = "idle" | "right" | "wrong" | "dim";
/* 一個選項：左邊彩色字母方塊；答對會彈、答錯會搖 */
export function Option({ k, children, state, onClick, label, locked }: { k: number; children: React.ReactNode; state: OptState; onClick: () => void; label?: string; locked?: boolean }) {
  const lh = HUE[LETTER_HUE[k % 4]];
  const box = state === "right" ? "boing border-ok bg-ok-50 shadow-[0_4px_0_var(--color-ok)]"
    : state === "wrong" ? "shake border-ng bg-ng-50 shadow-[0_4px_0_var(--color-ng)]"
    : state === "dim" ? "border-line bg-white opacity-50"
    : "pillow";
  return (
    <button data-opt={k} onClick={onClick} disabled={state !== "idle" || locked} aria-disabled={locked || undefined}
      className={`flex w-full items-center gap-3 rounded-[22px] border-2 px-3.5 py-3.5 text-left text-[17px] leading-snug transition-opacity sm:text-[18px] ${box} ${locked ? "opacity-60" : ""}`}>
      <span className={`num grid size-9 shrink-0 place-items-center rounded-xl text-[17px] font-semibold ${state === "right" ? "bg-ok text-white" : state === "wrong" ? "bg-ng text-white" : `${lh.solid}`}`}>
        {label ?? "ABCD"[k]}
      </span>
      <span className="flex-1">{children}</span>
      {state === "right" && <CheckCircle size={28} weight="fill" className="pop shrink-0 text-ok" aria-label="正確答案" />}
      {state === "wrong" && <XCircle size={28} weight="fill" className="pop shrink-0 text-ng" aria-label="你選的答案" />}
    </button>
  );
}

/* 答對時：從元素噴星星＋飄「+XP」 */
export function cheer(el: Element | null | undefined, gain: number) {
  burstFrom(el, 14, 100);
  if (gain > 0) floatText(el, `+${gain} XP`);
}

/* 解說：估小泰的表情跳出來＋一句判定＋說明 */
export function Explain({ ok, face, title, gain, children, innerRef }: { ok: boolean; face: string; title: string; gain?: number; children: React.ReactNode; innerRef?: React.Ref<HTMLDivElement> }) {
  return (
    <div ref={innerRef} className={`rise mt-5 flex gap-3 rounded-[26px] border-2 p-4 ${ok ? "border-ok/30 bg-ok-50" : "border-ng/25 bg-ng-50"}`} aria-live="polite">
      <Pic w={64} src={faceSrc(face)} alt={`${MASCOT}的表情`} className="mascot-in size-16 shrink-0 object-contain" />
      <div className="min-w-0 text-[16px] leading-[1.8]">
        <p className={`flex flex-wrap items-center gap-x-2 font-display text-[19px] ${ok ? "text-ok-700" : "text-ng-700"}`}>
          {title}
          {gain ? <span className="num rounded-full bg-gold-50 px-2 font-sans text-[14px] font-semibold text-gold-700">+{gain} XP</span> : null}
        </p>
        <div className="mt-1 text-ink">{children}</div>
      </div>
    </div>
  );
}

/* 下一題：手機固定在底部，拇指按得到；autoMs 有值時按鈕會慢慢「流完」後自動下一題 */
export function NextBar({ onClick, label, autoMs, runKey }: { onClick: () => void; label: string; autoMs?: number; runKey?: string | number }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-paper via-paper/95 to-paper/0 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-6">
      <button onClick={onClick} className="btn-3d relative mx-auto flex h-14 w-full max-w-2xl items-center justify-center gap-2 overflow-hidden rounded-2xl bg-brand font-display text-[20px] text-white">
        {autoMs ? <span key={runKey} className="absolute inset-0 origin-left bg-white/15" style={{ animation: `drain ${autoMs}ms linear both` }} aria-hidden /> : null}
        <span className="relative flex items-center gap-2">{label}<ArrowRight size={20} weight="bold" /></span>
      </button>
    </div>
  );
}

/* 星星評分（結算用）：0–3 顆，一顆一顆蹦出來 */
export function StarRow({ n }: { n: number }) {
  return (
    <div className="flex items-end justify-center gap-1.5" aria-label={`${n} 顆星`}>
      {[0, 1, 2].map((i) => (
        <Star key={i} size={i === 1 ? 58 : 46} weight="fill"
          className={`pop ${i < n ? "text-gold drop-shadow-[0_3px_0_var(--color-gold-700)]" : "text-dim"}`}
          style={{ animationDelay: `${250 + i * 220}ms` }} />
      ))}
    </div>
  );
}

/* 數字從 0 跑到目標值 */
export function CountUp({ to, ms = 700 }: { to: number; ms?: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setV(to); return; }
    let raf = 0; const t0 = performance.now();
    const step = (t: number) => { const p = Math.min(1, (t - t0) / ms); setV(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return <>{v}</>;
}

/* 結算畫面：貼圖（背後有光芒）、星星、分數、評語、再玩一局 */
export function ResultScreen({ sticker, label, score, of, stars, title, note, onAgain, onMenu, menuLabel = "換個玩法", more }:
  { sticker: string; label: string; score: number; of?: number; stars: number; title: string; note?: React.ReactNode; onAgain: () => void; onMenu?: () => void; menuLabel?: string; more?: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (stars >= 2) {
      const t = setTimeout(() => { sfx.badge(); const r = box.current?.getBoundingClientRect(); if (r) burst(r.left + r.width / 2, r.top + 90, stars >= 3 ? 26 : 16, 170); }, 500);
      return () => clearTimeout(t);
    }
  }, [stars]);
  return (
    <div ref={box} className="rise mx-auto max-w-md overflow-x-clip pt-1 text-center">
      <div className="relative mx-auto grid h-48 w-48 place-items-center">
        {stars >= 2 && <span className="rays absolute -inset-10" aria-hidden />}
        <Pic h={176} src={stkSrc(sticker)} alt={`${MASCOT}：${(STK[sticker] ?? STK.jiayou)[0]}`} className="mascot-in relative h-44 w-auto" />
      </div>
      <div className="mt-1"><StarRow n={stars} /></div>
      <p className="mt-3 text-[15px] font-medium text-ink-3">{label}</p>
      <p className="num mt-1 text-[60px] font-semibold leading-none tracking-tight"><CountUp to={score} />{of != null && <span className="text-[28px] font-medium text-ink-3"> / {of}</span>}</p>
      <p className="mt-3 font-display text-[22px]">{title}</p>
      {note && <div className="mt-3 text-[15px] text-ink-2">{note}</div>}
      <div className="mt-7 grid gap-3">
        <button onClick={onAgain} className="btn-3d flex h-14 items-center justify-center gap-2 rounded-2xl bg-brand font-display text-[20px] text-white">
          <ArrowClockwise size={22} weight="bold" />再玩一局
        </button>
        {onMenu && (
          <button onClick={onMenu} className="pillow flex h-14 items-center justify-center gap-2 rounded-2xl font-display text-[18px] text-brand">
            <ListBullets size={22} weight="bold" />{menuLabel}
          </button>
        )}
        {more}
        <Link href="/play" className="mt-1 text-[15px] font-semibold text-ink-2 hover:text-brand">回遊樂場</Link>
      </div>
    </div>
  );
}

/* 比率換成 1–3 顆星（結算用） */
export const starsFor = (rate: number) => (rate >= 0.9 ? 3 : rate >= 0.6 ? 2 : 1);
