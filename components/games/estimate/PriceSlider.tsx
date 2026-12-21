"use client";
/* 價格猜猜樂的估價滑桿：大圓鈕好拖、兩邊 − ＋ 按住會連續調整（每次 0.5 萬）。
   送出後在軌道上插一支「合理價格」旗子，軌道下方標出 3 星範圍。 */
import { useEffect, useRef } from "react";
import { Minus, Plus } from "@phosphor-icons/react";
import { HUE } from "@/lib/ui/hue";
import { EST_MAX, EST_MIN, EST_STEP } from "@/lib/games/estimate";

const THUMB = 40;
const frac = (v: number) => (v - EST_MIN) / (EST_MAX - EST_MIN);
/* 數值在軌道上的位置（跟圓鈕中心對齊） */
const at = (v: number) => `calc(${THUMB / 2}px + ${frac(Math.min(EST_MAX, Math.max(EST_MIN, v)))} * (100% - ${THUMB}px))`;
export const clampEst = (v: number) => Math.min(EST_MAX, Math.max(EST_MIN, Math.round(v / EST_STEP) * EST_STEP));
const TICKS = [10, 40, 70, 100, 120];

const CSS = `
.est-range{-webkit-appearance:none;appearance:none;display:block;width:100%;height:${THUMB + 4}px;background:transparent;cursor:pointer;margin:0}
.est-range:focus{outline:none}
.est-range::-webkit-slider-runnable-track{height:16px;border-radius:99px;background:linear-gradient(to right,var(--color-sky) 0,var(--color-sky) var(--fill),#fff var(--fill),#fff 100%);box-shadow:inset 0 0 0 2px var(--color-line-2)}
.est-range::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:${THUMB}px;height:${THUMB}px;margin-top:-12px;border-radius:50%;background:#fff;border:5px solid var(--color-sky);box-shadow:0 4px 0 var(--color-sky-700);transition:transform 120ms}
.est-range:active::-webkit-slider-thumb{transform:scale(1.12)}
.est-range:focus-visible::-webkit-slider-thumb{outline:3px solid color-mix(in oklab,var(--color-sky) 55%,white);outline-offset:2px}
.est-range::-moz-range-track{height:16px;border-radius:99px;background:#fff;box-shadow:inset 0 0 0 2px var(--color-line-2)}
.est-range::-moz-range-progress{height:16px;border-radius:99px;background:var(--color-sky)}
.est-range::-moz-range-thumb{width:${THUMB - 10}px;height:${THUMB - 10}px;border-radius:50%;background:#fff;border:5px solid var(--color-sky);box-shadow:0 4px 0 var(--color-sky-700)}
.est-range:disabled{cursor:default}
.est-range:disabled::-webkit-slider-thumb{border-color:var(--color-ink-3);box-shadow:0 4px 0 var(--color-ink-2)}
.est-range:disabled::-webkit-slider-runnable-track{background:linear-gradient(to right,var(--color-sky-50) 0,var(--color-sky-50) var(--fill),#fff var(--fill),#fff 100%)}
.est-range:disabled::-moz-range-thumb{border-color:var(--color-ink-3)}
`;

function StepBtn({ dir, onStep, disabled }: { dir: 1 | -1; onStep: () => void; disabled: boolean }) {
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fn = useRef(onStep);
  fn.current = onStep;
  const stop = () => { if (t.current) { clearTimeout(t.current); t.current = null; } };
  const loop = (delay: number) => { fn.current(); t.current = setTimeout(() => loop(Math.max(45, delay * 0.82)), delay); };
  useEffect(() => stop, []);
  useEffect(() => { if (disabled) stop(); }, [disabled]);
  const I = dir > 0 ? Plus : Minus;
  return (
    <button type="button" disabled={disabled} aria-label={dir > 0 ? "加 0.5 萬" : "減 0.5 萬"}
      onPointerDown={(e) => { if (disabled) return; e.preventDefault(); stop(); loop(380); }}
      onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => { if (e.detail === 0) fn.current(); }}
      className={`btn-3d grid size-14 shrink-0 touch-manipulation select-none place-items-center rounded-full text-white disabled:opacity-40 ${HUE.sky.solid}`}
      style={{ "--edge": HUE.sky.edge } as React.CSSProperties}>
      <I size={26} weight="bold" />
    </button>
  );
}

export function PriceSlider({ v, setV, area, disabled, reveal, valueRef }: {
  v: number; setV: (f: (x: number) => number) => void; area: number; disabled: boolean;
  reveal?: { P: number; lo: number; hi: number } | null; valueRef?: React.Ref<HTMLSpanElement>;
}) {
  return (
    <div className="rounded-[28px] bg-white px-4 pb-3 pt-4 shadow-card">
      <style href="est-range" precedence="default">{CSS}</style>
      <p className="text-center text-[14px] font-semibold text-ink-3">我的估價</p>
      <div className="mt-1 flex items-center justify-between gap-2">
        <StepBtn dir={-1} disabled={disabled} onStep={() => setV((x) => clampEst(x - EST_STEP))} />
        <p className="num min-w-0 text-center leading-none" aria-live="polite">
          <span ref={valueRef} className="inline-block text-[46px] font-semibold tracking-tight text-sky-700">{v.toFixed(1)}</span>
          <span className="ml-1 text-[16px] text-ink-2">萬／坪</span>
        </p>
        <StepBtn dir={1} disabled={disabled} onStep={() => setV((x) => clampEst(x + EST_STEP))} />
      </div>
      <p className="num mt-1.5 text-center text-[14px] text-ink-3">總價約 {(v * area).toFixed(0)} 萬（{area} 坪）</p>

      <div className="relative mt-2">
        {/* 軌道上方：送出前是操作提示，送出後是合理價格的旗子 */}
        <div className="relative h-8">
          {reveal ? (
            <span className="pop absolute bottom-0 flex -translate-x-1/2 flex-col items-center" style={{ left: at(reveal.P) }}>
              <span className="num whitespace-nowrap rounded-full bg-ok px-2.5 py-0.5 text-[13px] font-semibold text-white shadow-[0_3px_0_var(--color-ok-700)]">合理 {reveal.P}</span>
              <span className="-mt-px size-0 border-x-[6px] border-t-[7px] border-x-transparent border-t-ok" aria-hidden />
            </span>
          ) : (
            <span className="absolute inset-x-0 bottom-1 text-center text-[13px] text-ink-3">拖動圓鈕，或按 − ＋ 慢慢調</span>
          )}
        </div>
        <input type="range" className="est-range" min={EST_MIN} max={EST_MAX} step={EST_STEP} value={v} disabled={disabled}
          aria-label="我的估價（萬元／坪）" aria-valuetext={`${v.toFixed(1)} 萬元每坪`}
          onChange={(e) => { const n = Number(e.target.value); setV(() => n); }}
          style={{ "--fill": at(v) } as React.CSSProperties} />
        {/* 軌道下方：刻度；送出後多一條 3 星範圍 */}
        <div className="relative h-7">
          {reveal && (
            <span className="pop absolute top-0.5 h-2 rounded-full bg-gold shadow-[0_2px_0_var(--color-gold-700)]"
              style={{ left: at(reveal.lo), width: `calc(${frac(reveal.hi) - frac(reveal.lo)} * (100% - ${THUMB}px))` }} aria-hidden />
          )}
          {TICKS.map((t) => (
            <span key={t} className="num absolute top-2.5 -translate-x-1/2 text-[12px] text-ink-3" style={{ left: at(t) }}>{t}</span>
          ))}
        </div>
      </div>
      {reveal && <p className="pop mt-1 flex items-center justify-center gap-1.5 text-[13px] text-ink-2"><span className="inline-block h-2 w-5 rounded-full bg-gold" aria-hidden />3 星範圍 {reveal.lo.toFixed(1)}–{reveal.hi.toFixed(1)}</p>}
    </div>
  );
}
