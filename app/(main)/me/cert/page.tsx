"use client";
/* 我的證書（照舊版 tiers.js 的 renderCert）：拿到最高的那張認證就印那張，還沒有就是學習歷程證明。可列印。 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, NotePencil, Printer } from "@phosphor-icons/react";
import { BADGES, CARDS, CERTS, MISSIONS } from "@/lib/content";
import { levelOf, logEvent, update, useGame, useHydrated } from "@/lib/game/store";
import { HUE, type Hue } from "@/lib/ui/hue";
import { iconFor } from "@/lib/ui/icons";
import { Pic } from "@/components/Pic";

const CERT_HUE: Hue[] = ["leaf", "sky", "grape"];

export default function Cert() {
  const S = useGame();
  const ready = useHydrated();
  const [name, setName] = useState("");
  const [today, setToday] = useState("");
  useEffect(() => { if (ready) setName(S.name || ""); }, [ready, S.name]);
  useEffect(() => { const d = new Date(); setToday(`${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`); }, []);
  const save = () => { const v = name.trim().slice(0, 12); if (v !== (S.name || "")) update((s) => { s.name = v; }); };

  const has = (id: string) => ready && S.badges.includes(id);
  const top = [...CERTS].reverse().find((c) => has(c.badge));
  const L = levelOf(ready ? S.xp : 0);
  const TopI = iconFor(top ? top.ico : L.lv.ico);
  const stats = [
    { k: "等級", v: L.lv.name },
    { k: "XP", v: (ready ? S.xp : 0).toLocaleString() },
    { k: "知識卡", v: `${ready ? S.read.length : 0}/${CARDS.length}` },
    { k: "徽章", v: `${ready ? S.badges.length : 0}/${BADGES.length}` },
    { k: "任務", v: `${ready ? Object.keys(S.missions || {}).length : 0}/${MISSIONS.length}` },
  ];

  return (
    <div>
      <div className="print:hidden">
        <Link href="/me" className="inline-flex items-center gap-1 rounded-xl px-1 py-1 text-[15px] font-semibold text-ink-2 hover:text-ink"><ArrowLeft size={16} weight="bold" />我的</Link>
        <h1 className="rise mt-1 px-1 font-display text-[28px]">我的證書</h1>
        <p className="mt-1 px-1 text-[15px] leading-relaxed text-ink-2">每集滿一個階層的徽章，就換一張估小泰認證：初階「小小估價師」、中階「精打細算師」、進階「泰精準大師」。</p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <label className="flex flex-1 items-center gap-2 rounded-2xl border-2 border-line bg-white px-3 focus-within:border-brand">
            <NotePencil size={20} className="shrink-0 text-ink-3" />
            <span className="sr-only">你的名字</span>
            <input value={name} maxLength={12} onChange={(e) => setName(e.target.value)} onBlur={save} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
              placeholder="輸入要印在證書上的名字" className="h-12 min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-ink-3" />
          </label>
          <button onClick={() => { save(); logEvent({ game: "cert_download", question: "列印證書" }); window.print(); }} className="btn-3d flex h-12 items-center justify-center gap-1.5 rounded-2xl bg-brand px-5 font-display text-[17px] text-white">
            <Printer size={20} weight="bold" />列印證書
          </button>
        </div>
      </div>

      {/* 證書本體 */}
      <article className="rise mt-5 rounded-[28px] bg-gradient-to-br from-gold via-[#f7c95a] to-gold p-2 shadow-lift print:mt-0 print:shadow-none" style={{ animationDelay: "80ms" }} aria-label="證書">
        <div className="relative overflow-hidden rounded-[22px] border-2 border-gold/50 bg-[#fffdf6] px-5 pb-6 pt-7 text-center sm:px-10">
          <Pic sizes="(min-width: 640px) 112px, 96px" src="/assets/gxt-wink.png" alt="估小泰" className="mx-auto size-24 object-contain sm:size-28" />
          <p className="mt-1 text-[14px] font-semibold tracking-[0.2em] text-gold-700">小小估價師大冒險</p>
          <p className="text-[13px] text-ink-3">估專業 ・ 泰安心</p>
          <h2 className="mt-3 font-display text-[26px] leading-snug sm:text-[32px]">{top ? `${top.full}證書` : "學習歷程證明"}</h2>
          <p className="mt-4 text-[15px] text-ink-2">茲證明</p>
          <p className="mx-auto mt-1 min-h-[1.4em] max-w-xs border-b-2 border-dashed border-gold/60 pb-1 font-display text-[32px] leading-tight">{ready && S.name ? S.name : "\u3000"}</p>
          <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-ink-2">{top ? `通過${top.full}，${top.line}，授予認證稱號` : "正在學習不動產與估價知識，目前等級為"}</p>
          <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2 font-display text-[22px] text-white">
            <TopI size={26} weight="fill" />{top ? top.name : L.lv.name}
          </p>

          <ul className="mx-auto mt-6 grid max-w-lg grid-cols-3 gap-2">
            {CERTS.map((c, i) => {
              const on = has(c.badge);
              const I = iconFor(c.ico);
              const h = HUE[CERT_HUE[i]];
              return (
                <li key={c.badge} className={`rounded-2xl p-2 ${on ? h.soft : "bg-paper opacity-60"}`}>
                  <span className={`mx-auto grid size-10 place-items-center rounded-full ${on ? `${h.solid}` : "bg-mute text-ink-2"}`}><I size={22} weight="fill" /></span>
                  <p className={`mt-1 font-display text-[14px] ${on ? h.ink : "text-ink-3"}`}>{c.name}</p>
                  <p className="text-[11px] text-ink-3">{c.full}</p>
                </li>
              );
            })}
          </ul>

          <dl className="mx-auto mt-5 grid max-w-lg grid-cols-5 divide-x divide-line rounded-2xl bg-paper py-2.5">
            {stats.map((s) => (
              <div key={s.k} className="px-1">
                <dt className="text-[11px] text-ink-3">{s.k}</dt>
                <dd className={`mt-0.5 font-semibold ${s.k === "等級" ? "font-display text-[13px] font-normal" : "num text-[15px]"}`}>{s.v}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 flex items-end justify-between gap-3 text-left text-[13px] text-ink-2">
            <div>
              <p className="num">{today}</p>
              <p className="mt-3">估價師簽證　＿＿＿＿＿＿</p>
            </div>
            <div className="grid size-20 shrink-0 -rotate-12 place-items-center rounded-full border-[3px] border-ng/70 text-center font-display text-[13px] leading-tight text-ng/80">估小泰<br />認證</div>
          </div>
        </div>
      </article>
    </div>
  );
}
