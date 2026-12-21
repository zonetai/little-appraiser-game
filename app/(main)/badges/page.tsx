"use client";
/* 貼紙簿：三張認證、依階層分組的徽章（每枚徽章是一張估小泰貼紙，拿到才會貼上去）、等級階梯。 */
import Link from "next/link";
import { ArrowRight, Check, LockSimple, MapPin } from "@phosphor-icons/react";
import { BADGES, CERTS, LEVELS, tierInfo, type Badge, type TierId } from "@/lib/content";
import { levelOf, useGame, useHydrated } from "@/lib/game/store";
import { HUE, type Hue } from "@/lib/ui/hue";
import { iconFor } from "@/lib/ui/icons";
import { GXT, STK } from "@/lib/ui/mascot";
import { MascotSay } from "@/components/Mascot";
import { Pic } from "@/components/Pic";

const GROUPS: { id: TierId; name: string; hue: Hue }[] = [
  { id: "basic", name: "初階", hue: "leaf" },
  { id: "mid", name: "中階", hue: "sky" },
  { id: "adv", name: "進階", hue: "grape" },
];
const CERT_HUE: Hue[] = ["leaf", "sky", "grape"];
const shortName = (b: Badge) => CERTS.find((c) => c.badge === b.id)?.name ?? b.name;
/* 每枚徽章對應一張貼紙：先用貼圖，再用表情，依徽章順序固定分配 */
const STK_ORDER = ["zhuanye", "jingda", "qiazhi", "tiekou", "xiankan", "jingzhun", "lima", "ok", "qingzhu", "jiayou", "ganxie", "xinkule", "tongxiao", "deadline", "duck", "bengkui", "zaoan", "wanan"];
const ART = [...STK_ORDER.map((k) => `/assets/${STK[k][1]}`), ...Object.keys(GXT).map((k) => `/assets/gxt-${k}.png`)];
const artOf = (id: string) => ART[Math.max(0, BADGES.findIndex((b) => b.id === id)) % ART.length];
const TILT = [-4, 3, -2, 5, -5, 2, 4, -3];

export default function Badges() {
  const S = useGame();
  const ready = useHydrated();
  const got = (id: string) => ready && S.badges.includes(id);
  const total = ready ? S.badges.length : 0;
  const L = levelOf(ready ? S.xp : 0);

  return (
    <div>
      <header className="rise flex items-end justify-between gap-3 px-1">
        <h1 className="font-display text-[30px]">貼紙簿</h1>
        <span className="num mb-1 rounded-full bg-white px-3 py-1 text-[14px] font-semibold text-ink-2 shadow-card">{total} / {BADGES.length}</span>
      </header>
      <MascotSay className="mt-3" face={total ? "smug" : "ok"} size={56}
        text={total ? `已經貼了 ${total} 張！每集滿一個階層，就換一張估小泰認證。` : "每拿到一枚徽章，就能貼一張估小泰貼紙。去小鎮玩玩看吧！"} />

      {/* 三張認證 */}
      <section className="mt-6" aria-labelledby="certs-h">
        <div className="flex items-center justify-between px-1">
          <h2 id="certs-h" className="font-display text-[22px]">估小泰認證</h2>
          <Link href="/me/cert" className="flex items-center gap-1 rounded-xl px-2 py-1 text-[15px] font-semibold text-brand hover:bg-white">看我的證書<ArrowRight size={16} weight="bold" /></Link>
        </div>
        <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {CERTS.map((c, i) => {
            const on = got(c.badge);
            const h = HUE[CERT_HUE[i]];
            const I = iconFor(c.ico);
            return (
              <li key={c.badge} className={`rise relative overflow-hidden rounded-[26px] p-4 ${on ? `${h.solid} shadow-lift` : "border-2 border-dashed border-line-2 bg-white/70"}`} style={{ animationDelay: `${i * 60}ms` }}>
                <div className="flex items-center gap-3">
                  <span className={`grid size-14 shrink-0 place-items-center rounded-2xl ${on ? "bg-white/40" : "bg-paper text-ink-3"}`}>
                    {on ? <I size={32} weight="fill" /> : <LockSimple size={26} weight="bold" />}
                  </span>
                  <div className="min-w-0">
                    <p className={`text-[13px] font-semibold ${on ? "opacity-90" : "text-ink-3"}`}>{c.full}</p>
                    <p className={`font-display text-[21px] leading-tight ${on ? "" : "text-ink-2"}`}>{c.name}</p>
                  </div>
                </div>
                <p className={`mt-2 text-[14px] leading-relaxed ${on ? "opacity-90" : "text-ink-3"}`}>{on ? c.line : c.desc}</p>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 徽章牆 */}
      {GROUPS.map((g) => {
        const list = BADGES.filter((b) => (b.tier ?? "basic") === g.id);
        const open = g.id === "basic" || (ready && S.unlocked?.[g.id as "mid" | "adv"]);
        const n = list.filter((b) => got(b.id)).length;
        const h = HUE[g.hue];
        return (
          <section key={g.id} className="mt-8" aria-labelledby={`g-${g.id}`}>
            <div className="flex flex-wrap items-center gap-2 px-1">
              <h2 id={`g-${g.id}`} className="font-display text-[22px]">{g.name}貼紙</h2>
              <span className={`num rounded-full px-2.5 py-0.5 text-[14px] font-semibold ${h.soft} ${h.ink}`}>{n} / {list.length}</span>
              {!open && <span className="flex items-center gap-1 text-[14px] text-ink-3"><LockSimple size={15} weight="bold" />{tierInfo(g.id).unlock}</span>}
            </div>
            <ul className={`dot-paper mt-3 grid grid-cols-2 gap-x-3 gap-y-4 rounded-[26px] p-4 shadow-card min-[480px]:grid-cols-3 lg:grid-cols-4 ${open ? "" : "opacity-60"}`}>
              {list.map((b, i) => {
                const on = got(b.id);
                return (
                  <li key={b.id} className="flex flex-col items-center text-center">
                    <span className={`relative grid aspect-square w-full max-w-[132px] place-items-center rounded-[22px] ${on ? "" : "border-[2.5px] border-dashed border-ink/30 bg-white/60"}`}>
                      <Pic w={121} src={artOf(b.id)} alt="" loading="lazy" className={on ? "sticker-cut w-[92%]" : "w-[70%] opacity-[0.12] brightness-0"}
                        style={on ? { transform: `rotate(${TILT[i % TILT.length]}deg)` } : undefined} />
                      {!on && <LockSimple size={22} weight="bold" className="absolute text-ink/40" aria-hidden />}
                      {on && <span className="absolute -right-1 -top-1 grid size-7 place-items-center rounded-full border-[2.5px] border-ink bg-ok text-white"><Check size={14} weight="bold" /></span>}
                    </span>
                    <h3 className={`mt-2 font-display text-[16px] leading-snug ${on ? "" : "text-ink-2"}`}>{shortName(b)}<span className="sr-only">{on ? "（已拿到）" : "（還沒拿到）"}</span></h3>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-ink-3">{b.desc}</p>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {/* 等級階梯 */}
      <section className="mt-8" aria-labelledby="lv-h">
        <h2 id="lv-h" className="px-1 font-display text-[22px]">等級與稱號</h2>
        <p className="mt-1 px-1 text-[15px] text-ink-2">估小泰從一顆蛋慢慢長大，XP 越多，稱號越高。</p>
        <ol className="relative mt-4 rounded-[26px] bg-white p-3 shadow-card sm:p-4">
          {LEVELS.map((l, i) => {
            const done = ready && i <= L.idx;
            const here = ready && i === L.idx;
            const I = iconFor(l.ico);
            return (
              <li key={l.name} className={`relative flex items-center gap-3 rounded-2xl px-2 py-2 ${here ? "bg-gold-50" : ""}`}>
                {i < LEVELS.length - 1 && <span aria-hidden className={`absolute left-[31px] top-[46px] h-[calc(100%-28px)] w-1 rounded-full ${ready && i < L.idx ? "bg-gold" : "bg-mute"}`} />}
                <span className={`relative z-[1] grid size-11 shrink-0 place-items-center rounded-2xl ${done ? "bg-gold text-ink shadow-[0_3px_0_var(--color-gold-700)]" : "bg-paper text-ink-3"}`}>
                  <I size={24} weight={done ? "fill" : "duotone"} />
                </span>
                <span className={`flex-1 font-display text-[17px] ${done ? "" : "text-ink-3"}`}>{l.name}</span>
                {here && <span className="flex items-center gap-1 rounded-full bg-gold px-2.5 py-0.5 text-[13px] font-semibold text-ink"><MapPin size={14} weight="fill" />你在這裡</span>}
                <span className={`num w-20 text-right text-[14px] ${done ? "text-ink-2" : "text-ink-3"}`}>{l.xp.toLocaleString()} XP</span>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
