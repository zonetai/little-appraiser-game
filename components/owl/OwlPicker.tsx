"use client";
/* 選我的小泰（我的頁）：從估小泰的表情圖、換色版、貼紙簿拿到的貼圖裡挑一張；有些要升級或拿到徽章才能選，鎖住的寫出條件。
   換色只換領結和眉毛（原圖的藍綠色），外框底色只換頭像外面。 */
import { ArrowCounterClockwise, Check, LockSimple } from "@phosphor-icons/react";
import { levelOf, update, useGame, useHydrated } from "@/lib/game/store";
import { sfx } from "@/lib/game/sfx";
import { BGS, COLORS, DEFAULT_MY_OWL, PICS, lockOf, lockReason, myOwlOf, picOf, srcOf, type Lock, type MyOwl } from "@/lib/owl/mine";
import { Pic } from "@/components/Pic";
import { MyAvatar } from "./MyOwl";

export function OwlPicker() {
  const S = useGame();
  const ready = useHydrated();
  const m = ready ? myOwlOf(S) : DEFAULT_MY_OWL;
  const st = { lv: ready ? levelOf(S.xp).idx + 1 : 1, badges: ready ? S.badges : [] };
  const set = (patch: Partial<MyOwl>) => { sfx.click(); update((s) => { s.myOwl = { ...myOwlOf(s), ...patch }; }); };
  const cur = picOf(m.pic);
  const isDefault = JSON.stringify(m) === JSON.stringify(DEFAULT_MY_OWL);
  const groups = [
    { title: "表情", list: PICS.filter((p) => !p.sticker) },
    { title: "貼紙簿裡的貼圖", list: PICS.filter((p) => p.sticker) },
  ];

  return (
    <section className="rise rounded-4xl bg-white p-5 shadow-card" style={{ animationDelay: "40ms" }} aria-labelledby="myowl-h">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 id="myowl-h" className="font-display text-[22px]">選我的小泰</h2>
          <p className="text-[14px] text-ink-3">頭像、首頁、小鎮和分享圖都會換成這一隻</p>
        </div>
        {!isDefault && (
          <button type="button" onClick={() => set(DEFAULT_MY_OWL)} className="pillow flex h-10 shrink-0 items-center gap-1 rounded-xl px-3 text-[14px] font-semibold text-ink-2">
            <ArrowCounterClockwise size={16} weight="bold" />換回預設
          </button>
        )}
      </div>

      <div className="mt-4 grid gap-5 md:grid-cols-[180px_1fr]">
        <div className="flex items-end justify-center gap-4 md:sticky md:top-24 md:flex-col md:items-center md:self-start">
          <div className="w-36 rounded-[26px] bg-[#a6dc86] p-3 shadow-[inset_0_-14px_0_#95d175]">
            <Pic src={srcOf(m)} w={120} alt={`我的小泰：${cur.name}`} className="mx-auto block w-full" />
          </div>
          <MyAvatar size={64} m={m} />
          {cur.sticker && <p className="max-w-40 text-[12.5px] leading-snug text-ink-3 md:text-center">貼圖有字和道具，縮小會擠，所以頭像和小鎮上用同顏色的比讚小泰；分享圖會用完整貼圖。</p>}
        </div>

        <div className="space-y-5">
          {groups.map((g) => (
            <div key={g.title}>
              <h3 className="font-display text-[17px]">{g.title}</h3>
              <ul className="mt-2 grid grid-cols-3 gap-2 min-[420px]:grid-cols-4 sm:grid-cols-6">
                {g.list.map((p) => {
                  const lock = lockReason(p.need, st), lk = lockOf(p.need, st), on = m.pic === p.id;
                  return (
                    <li key={p.id}>
                      <button type="button" disabled={!!lock} onClick={() => set({ pic: p.id })} aria-pressed={on}
                        aria-label={lock ? `${p.name}（還沒解鎖：${lock}）` : p.name}
                        className={`relative flex h-full w-full flex-col items-center rounded-2xl border-[3px] px-1 pb-1.5 pt-1.5 text-center ${on ? "border-ink bg-gold-50 shadow-[0_3px_0_#1b1b1b]" : "border-ink/25 bg-white hover:border-ink"} ${lock ? "cursor-not-allowed" : ""}`}>
                        <Pic src={srcOf({ ...m, pic: p.id })} w={64} alt="" loading="lazy" className={`aspect-square w-full max-w-16 object-contain ${lock ? "opacity-30 grayscale" : ""}`} />
                        <span className="mt-0.5 font-display text-[13px] leading-tight">{p.name}</span>
                        {lk && <LockText l={lk} />}
                        {on && <span className="absolute -right-1.5 -top-1.5 grid size-6 place-items-center rounded-full border-2 border-ink bg-brand text-white"><Check size={13} weight="bold" /></span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          <div>
            <h3 className="font-display text-[17px]">領結和眉毛的顏色</h3>
            {!cur.colors && <p className="mt-1 text-[13px] text-ink-3">這張圖不能換顏色；選「比讚」「開心」「眨眼」「沒問題」「眼睛發亮」「戴眼鏡」才可以換。</p>}
            <ul className="mt-2 flex flex-wrap gap-2.5">
              {COLORS.map((c) => {
                const lock = lockReason(c.need, st), lk = lockOf(c.need, st), on = m.color === c.id, off = !cur.colors;
                return (
                  <li key={c.id} className="flex w-[74px] flex-col items-center text-center">
                    <button type="button" disabled={!!lock || off} onClick={() => set({ color: c.id })} aria-pressed={on && !off}
                      aria-label={lock ? `${c.name}（還沒解鎖：${lock}）` : c.name}
                      className={`grid size-11 place-items-center rounded-full border-[3px] border-ink ${on && !off ? "shadow-[0_0_0_3px_#fff,0_0_0_6px_#1b1b1b]" : ""} ${lock || off ? "opacity-35" : ""}`} style={{ background: c.hex }}>
                      {lock ? <LockSimple size={17} weight="fill" className="text-white" /> : on && !off ? <Check size={19} weight="bold" className="text-white" /> : null}
                    </button>
                    <span className="mt-1.5 font-display text-[13px] leading-tight">{c.name}</span>
                    {lk && <LockText l={lk} />}
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-[17px]">頭像外框的底色</h3>
            <ul className="mt-2 flex flex-wrap gap-2.5">
              {BGS.map((b) => {
                const on = m.bg === b.id;
                return (
                  <li key={b.id} className="flex w-[64px] flex-col items-center text-center">
                    <button type="button" onClick={() => set({ bg: b.id })} aria-pressed={on} aria-label={`底色：${b.name}`}
                      className={`grid size-11 place-items-center rounded-full border-[3px] border-ink ${on ? "shadow-[0_0_0_3px_#fff,0_0_0_6px_#1b1b1b]" : ""}`} style={{ background: b.hex }}>
                      {on && <Check size={19} weight="bold" />}
                    </button>
                    <span className="mt-1.5 text-[13px] leading-tight">{b.name}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* 解鎖條件分兩行：「升到 Lv.2」／「破殼小泰」。名字用 keep-all 不從中間斷開，
   真的太長（例如很長的徽章名）才在格子邊緣換行 */
function LockText({ l }: { l: Lock }) {
  return (
    <span className="mt-0.5 block text-center text-[11.5px] leading-snug text-ink-2" aria-hidden>
      <span className="flex items-center justify-center gap-0.5 whitespace-nowrap"><LockSimple size={12} weight="fill" className="shrink-0" />{l.top}</span>
      <span className="block [overflow-wrap:anywhere] [word-break:keep-all]">{l.name}</span>
    </span>
  );
}
