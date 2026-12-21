"use client";
/* 知識庫：依主題（世界）分頁的知識卡，點開看答案；第一次讀 +5 XP（照舊版）。可搜尋、可隨機抽一張。 */
import { useEffect, useMemo, useRef, useState } from "react";
import { CaretDown, CheckCircle, Lightbulb, MagnifyingGlass, Shuffle, X } from "@phosphor-icons/react";
import { CARDS, WORLDS, leadEmoji, plain, type Card } from "@/lib/content";
import { addXP, logEvent, update, useGame, useHydrated } from "@/lib/game/store";
import { sfx } from "@/lib/game/sfx";
import { burstFrom, floatText } from "@/lib/ui/fx";
import { HUE, worldHue } from "@/lib/ui/hue";
import { ContentIcon } from "@/lib/ui/icons";
import { MASCOT, stkSrc } from "@/lib/ui/mascot";
import { MascotSay } from "@/components/Mascot";

const WKEY = "kid-appraiser-learn-world";

export default function Learn() {
  const S = useGame();
  const ready = useHydrated();
  const [world, setWorld] = useState("w1");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const listTop = useRef<HTMLDivElement>(null);

  useEffect(() => { try { const w = sessionStorage.getItem(WKEY); if (w && WORLDS.some((x) => x.id === w)) setWorld(w); } catch {} }, []);
  const pickWorld = (id: string) => { sfx.click(); setWorld(id); setQ(""); setOpen(null); try { sessionStorage.setItem(WKEY, id); } catch {} };

  const term = q.trim();
  const list = useMemo(() => CARDS.map((c, i) => ({ c, i })).filter(({ c }) => (term ? (c.t + c.a + c.tip + c.q + (c.fun || "")).includes(term) : c.w === world)), [term, world]);
  const w = WORLDS.find((x) => x.id === world)!;

  const randomCard = () => {
    const i = Math.floor(Math.random() * CARDS.length);
    setQ(""); setWorld(CARDS[i].w); setOpen(i);
    setTimeout(() => document.getElementById(`kc${i}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 80);
    sfx.click();
  };

  return (
    <div>
      <header className="rise flex items-end justify-between gap-3 px-1">
        <h1 className="font-display text-[30px]">知識庫</h1>
        <span className="num mb-1 rounded-full bg-white px-3 py-1 text-[14px] font-semibold text-ink-2 shadow-card">讀過 {ready ? S.read.length : 0} / {CARDS.length}</span>
      </header>

      <div className="rise mt-4 flex gap-2" style={{ animationDelay: "40ms" }}>
        <label className="pillow flex h-13 min-w-0 flex-1 items-center gap-2 rounded-2xl px-3.5 focus-within:border-brand">
          <MagnifyingGlass size={22} weight="bold" className="shrink-0 text-ink-3" />
          <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setOpen(null); }} placeholder="搜尋：折舊、捷運、徵收…" aria-label="搜尋知識卡"
            className="h-full min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-ink-3" />
          {q && <button onClick={() => setQ("")} aria-label="清除搜尋" className="grid size-8 place-items-center rounded-full text-ink-3 hover:bg-paper"><X size={18} weight="bold" /></button>}
        </label>
        <button onClick={randomCard} className="btn-3d flex h-13 shrink-0 items-center gap-1.5 rounded-2xl bg-sun px-4 font-display text-[16px] text-white" style={{ "--edge": HUE.sun.edge } as React.CSSProperties}>
          <Shuffle size={20} weight="bold" />抽一張
        </button>
      </div>

      {/* 主題：手機 3×3 方塊、平板以上一排排攤開；九個主題一次全部看得到，不用左右滑 */}
      <nav aria-label="主題" className="rise mt-4" style={{ animationDelay: "80ms" }}>
        <ul className="grid grid-cols-3 gap-2 md:flex md:flex-wrap">
          {WORLDS.map((x) => {
            const total = CARDS.filter((c) => c.w === x.id).length;
            const read = ready ? CARDS.filter((c, i) => c.w === x.id && S.read.includes(i)).length : 0;
            const on = !term && x.id === world;
            const h = HUE[worldHue(x.id)];
            return (
              <li key={x.id} className="min-w-0">
                <button onClick={() => pickWorld(x.id)} aria-pressed={on}
                  className={`flex h-full w-full flex-col items-center gap-1 rounded-2xl px-1.5 pb-2 pt-2.5 text-center text-[13px] font-semibold leading-tight md:h-12 md:w-auto md:flex-row md:gap-2 md:pb-0 md:pl-1.5 md:pr-3.5 md:pt-0 md:text-left md:text-[15px] ${on ? `btn-3d ${h.solid}` : "pillow text-ink-2"}`}
                  style={on ? ({ "--edge": h.edge } as React.CSSProperties) : undefined}>
                  <ContentIcon emoji={leadEmoji(x.name)} size={36} hue={worldHue(x.id)} weight="fill" className={on ? "!bg-white/25 !text-white" : ""} />
                  <span className="line-clamp-2 md:line-clamp-none">{plain(x.name)}</span>
                  <span className={`num text-[12px] md:text-[13px] ${on ? "text-white/85" : "text-ink-3"}`}>{read}/{total}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div ref={listTop} className="mt-3">
        {term ? <p className="px-1 text-[15px] text-ink-2">搜尋「{term}」找到 {list.length} 張</p> : <MascotSay face="ok" size={52} text={w.desc} />}
      </div>

      {list.length ? (
        <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 md:items-start">
          {list.map(({ c, i }) => (
            <li key={i} id={`kc${i}`}>
              <KCard c={c} i={i} read={ready && S.read.includes(i)} open={open === i} onToggle={() => setOpen(open === i ? null : i)} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="rise mt-8 text-center">
          <img src={stkSrc("duck")} alt={`${MASCOT}：真的 duck 不必`} className="bob mx-auto h-36 w-auto" />
          <p className="mt-3 font-display text-[20px]">找不到相關的卡片</p>
          <p className="mt-1 text-ink-2">換個關鍵字試試看。</p>
        </div>
      )}
    </div>
  );
}

function KCard({ c, i, read, open, onToggle }: { c: Card; i: number; read: boolean; open: boolean; onToggle: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const hue = worldHue(c.w);
  const h = HUE[hue];
  const toggle = () => {
    sfx.click();
    if (!open && !read) {
      burstFrom(ref.current, 12, 90);
      floatText(ref.current, "+5 XP");
      update((s) => { if (!s.read.includes(i)) s.read.push(i); });
      addXP(5, "閱讀知識卡", true);
      logEvent({ game: "card", world: c.w, question: c.t });
    }
    onToggle();
  };
  return (
    <article className={`overflow-hidden rounded-[26px] border-2 bg-white transition-shadow ${open ? "border-transparent shadow-lift" : "border-line shadow-[0_4px_0_var(--color-line)]"}`}>
      <button ref={ref} onClick={toggle} aria-expanded={open} className="flex w-full items-start gap-3 p-4 text-left">
        <ContentIcon emoji={c.ico} size={50} hue={hue} />
        <span className="min-w-0 flex-1">
          <span className="flex items-start gap-2">
            <span className="font-display text-[19px] leading-snug">{c.t}</span>
            {read && <CheckCircle size={20} weight="fill" className="mt-0.5 shrink-0 text-ok" aria-label="讀過了" />}
          </span>
          <span className="mt-1 block text-[15px] leading-relaxed text-ink-2">{c.q}</span>
          {!open && <span className={`mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${h.soft} ${h.ink}`}>
            {read ? "再看一次" : <>翻開看答案 <span className="num">+5 XP</span></>}
          </span>}
        </span>
        <CaretDown size={20} weight="bold" className={`mt-1 shrink-0 text-ink-3 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="rise space-y-3 px-4 pb-4 text-[16px] leading-[1.85]">
          <p>{c.a}</p>
          <div className="flex gap-3 rounded-3xl bg-brand-50 p-3.5 text-[15px] text-ink-2">
            <img src="/assets/gxt-wink.png" alt="" className="mascot-in size-11 shrink-0 object-contain" />
            <p><b className="font-display font-normal text-brand">{MASCOT}小知識　</b>{c.tip}</p>
          </div>
          {c.fun && (
            <div className="flex gap-3 rounded-3xl bg-sun-50 p-3.5 text-[15px] text-ink-2">
              <Lightbulb size={26} weight="fill" className="shrink-0 text-sun" />
              <p><b className="font-display font-normal text-sun-700">你知道嗎？　</b>{c.fun}</p>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
