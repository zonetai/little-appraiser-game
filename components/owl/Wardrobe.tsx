"use client";
/* 小泰衣櫃（我的頁）：換領結和眉毛的顏色、帽子、眼鏡、手上的工具。
   有些要升級或集貼紙才能穿，鎖住的格子直接寫出怎麼解鎖。換好會存在遊戲狀態的 look，頭像、首頁、小鎮、分享圖都跟著換。 */
import { ArrowCounterClockwise, Check, LockSimple } from "@phosphor-icons/react";
import { LEVELS } from "@/lib/content";
import { levelOf, update, useGame, useHydrated } from "@/lib/game/store";
import { sfx } from "@/lib/game/sfx";
import { COLORS, DEFAULT_LOOK, GLASSES, HATS, TOOLS, lockReason, lookOf, type Look } from "@/lib/owl/look";
import { Owl } from "./Owl";

const levelName = (lv: number) => LEVELS[lv - 1]?.name ?? "";

export function Wardrobe() {
  const S = useGame();
  const ready = useHydrated();
  const look = ready ? lookOf(S) : DEFAULT_LOOK;
  const lv = ready ? levelOf(S.xp).idx + 1 : 1;
  const stickers = ready ? S.badges.length : 0;
  const why = (need?: { lv?: number; stk?: number }) => lockReason(need, lv, stickers, levelName);
  const wear = (patch: Partial<Look>) => { sfx.click(); update((s) => { s.look = { ...lookOf(s), ...patch }; }); };
  const isDefault = JSON.stringify(look) === JSON.stringify(DEFAULT_LOOK);

  /* 一格選項：小泰穿上它的樣子＋名稱；鎖住的是灰的，底下寫條件 */
  const Item = ({ id, name, need, on, preview, onPick, head = true }:
    { id: string; name: string; need?: { lv?: number; stk?: number }; on: boolean; preview: Look; onPick: () => void; head?: boolean }) => {
    const lock = why(need);
    return (
      <li key={id}>
        <button type="button" disabled={!!lock} onClick={onPick} aria-pressed={on}
          aria-label={lock ? `${name}（還沒解鎖：${lock}）` : name}
          className={`relative flex h-full w-full flex-col items-center rounded-2xl border-[3px] px-1 pb-1.5 pt-1 text-center transition-transform ${on ? "border-ink bg-gold-50 shadow-[0_3px_0_#1b1b1b]" : "border-ink/25 bg-white hover:border-ink"} ${lock ? "cursor-not-allowed" : "active:translate-y-0.5"}`}>
          <span className={`block w-full max-w-[64px] ${lock ? "opacity-45 grayscale" : ""}`}><Owl look={preview} head={head} blink={false} className="block w-full" /></span>
          <span className="mt-0.5 font-display text-[14px] leading-tight">{name}</span>
          {lock && <span className="mt-0.5 flex items-start gap-0.5 text-left text-[11.5px] leading-snug text-ink-2"><LockSimple size={12} weight="fill" className="mt-0.5 shrink-0" />{lock}</span>}
          {on && <span className="absolute -right-1.5 -top-1.5 grid size-6 place-items-center rounded-full border-2 border-ink bg-brand text-white"><Check size={13} weight="bold" /></span>}
        </button>
      </li>
    );
  };
  const grid = "mt-2 grid grid-cols-3 gap-2 min-[420px]:grid-cols-4 sm:grid-cols-6";

  return (
    <section className="rise rounded-4xl bg-white p-5 shadow-card" style={{ animationDelay: "40ms" }} aria-labelledby="closet-h">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 id="closet-h" className="font-display text-[22px]">小泰衣櫃</h2>
          <p className="text-[14px] text-ink-3">幫你的小泰換裝，小鎮和頭像都會一起換</p>
        </div>
        {!isDefault && (
          <button type="button" onClick={() => wear(DEFAULT_LOOK)} className="pillow flex h-10 shrink-0 items-center gap-1 rounded-xl px-3 text-[14px] font-semibold text-ink-2">
            <ArrowCounterClockwise size={16} weight="bold" />原本的樣子
          </button>
        )}
      </div>

      <div className="mt-4 grid gap-5 md:grid-cols-[180px_1fr]">
        <div className="mx-auto w-36 md:sticky md:top-24 md:w-full md:self-start">
          <div className="rounded-[26px] bg-[#a6dc86] p-3 shadow-[inset_0_-14px_0_#95d175]">
            <Owl look={look} shadow className="block w-full" title="我的小泰現在的樣子" />
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <h3 className="font-display text-[17px]">領結和眉毛的顏色</h3>
            <ul className="mt-2 flex flex-wrap gap-2.5">
              {COLORS.map((c) => {
                const lock = why(c.need), on = look.c === c.id;
                return (
                  <li key={c.id} className="flex w-[74px] flex-col items-center text-center">
                    <button type="button" disabled={!!lock} onClick={() => wear({ c: c.id })} aria-pressed={on}
                      aria-label={lock ? `${c.name}（還沒解鎖：${lock}）` : c.name}
                      className={`grid size-12 place-items-center rounded-full border-[3px] border-ink ${on ? "shadow-[0_0_0_3px_#fff,0_0_0_6px_#1b1b1b]" : ""} ${lock ? "opacity-40" : ""}`}
                      style={{ background: c.main }}>
                      {lock ? <LockSimple size={18} weight="fill" className="text-white" /> : on ? <Check size={20} weight="bold" className="text-white" /> : null}
                    </button>
                    <span className="mt-1.5 font-display text-[13px] leading-tight">{c.name}</span>
                    {lock && <span className="text-[11.5px] leading-snug text-ink-2">{lock}</span>}
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-[17px]">帽子</h3>
            <ul className={grid}>
              {HATS.map((h) => <Item key={h.id} id={h.id} name={h.name} need={h.need} on={look.hat === h.id} preview={{ ...look, hat: h.id, tool: "none" }} onPick={() => wear({ hat: h.id })} />)}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-[17px]">眼鏡</h3>
            <ul className={grid}>
              {GLASSES.map((g) => <Item key={g.id} id={g.id} name={g.name} need={g.need} on={look.glasses === (g.id === "on")} preview={{ ...look, glasses: g.id === "on", tool: "none" }} onPick={() => wear({ glasses: g.id === "on" })} />)}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-[17px]">手上拿的工具</h3>
            <ul className={grid}>
              {TOOLS.map((t) => <Item key={t.id} id={t.id} name={t.name} need={t.need} on={look.tool === t.id} preview={{ ...look, hat: "none", glasses: false, tool: t.id }} head={false} onPick={() => wear({ tool: t.id })} />)}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
