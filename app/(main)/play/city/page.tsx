"use client";
/* 城市規劃師：在格子地圖放公園、捷運、工廠……讓所有住宅的地價總和越高越好。
   規則與計分照舊版 app.js＋tiers.js（cityValues／cityBest／cityPlace／cityFinish；依難度列關卡，中階以後有河流、山地、醫院、高速公路）。 */
import { useCallback, useMemo, useRef, useState } from "react";
import type { Icon } from "@phosphor-icons/react";
import { ArrowRight, ArrowUUpLeft, Bridge, Check, Buildings, City, FlagCheckered, HouseSimple, Lightbulb, MoonStars, Mountains, Star, Waves } from "@phosphor-icons/react";
import { tierInfo, type TierId } from "@/lib/content";
import { addXP, checkBadges, feedback, logEvent, markShown, tierOf, toast, update, useGame, useHydrated, xpMult } from "@/lib/game/store";
import { sfx } from "@/lib/game/sfx";
import { ITEMS, LEVELS, cityBaseGrid, cityBest, cityRemaining, cityStars, cityTargets, cityValues, legendFor, levelsFor, type CityLevel } from "@/lib/games/city";
import { burstFrom, floatText, replay } from "@/lib/ui/fx";
import { HUE } from "@/lib/ui/hue";
import { CityIcon } from "@/components/games/city/CityArt";
import { GameHeader, ResultScreen } from "@/components/game/ui";
import { CityGrid, itemHue } from "@/components/games/city/CityGrid";

type Run = { li: number; L: CityLevel; n: number; grid: string[]; tool: string; best: number };
type Done = Run & { total: number; stars: number; gain: number };

/* 關卡圖示（舊版是 🏘️🏙️🌆🌉⛰️🌃🌊） */
const LEVEL_ICON: Icon[] = [HouseSimple, City, Buildings, Bridge, Mountains, MoonStars, Waves];
const edge = { "--edge": HUE.leaf.edge } as React.CSSProperties;

export default function CityGame() {
  const [run, setRun] = useState<Run | null>(null);
  const [done, setDone] = useState<Done | null>(null);

  const start = useCallback((li: number) => {
    const L = LEVELS[li];
    sfx.click();
    setDone(null);
    setRun({ li, L, n: L.size, grid: cityBaseGrid(L), tool: Object.keys(L.req)[0], best: cityBest(L) });
    markShown();
    window.scrollTo({ top: 0 });
  }, []);

  const finish = useCallback((r: Run) => {
    const total = cityValues(r.grid, r.n).total;
    const stars = cityStars(total, r.best);
    logEvent({ game: "city", question: r.L.name, chosen: "總地價 " + total, correct: "最佳約 " + r.best, ok: stars >= 2, extra: { stars } });
    update((x) => { const prev = (x.city[r.li] as number) || 0; if (stars > prev) x.city[r.li] = stars; });
    if (stars >= 2) sfx.ok(); else sfx.bad();
    const gain = stars ? Math.max(1, Math.round(stars * 40 * xpMult())) : 0;
    if (stars) { addXP(stars * 40, "", true); if (stars === 3) feedback({ kind: "confetti", n: 150 }); }
    checkBadges();
    setRun(null); setDone({ ...r, total, stars, gain });
    window.scrollTo({ top: 0 });
  }, []);

  if (run) return <Play run={run} setRun={setRun} finish={finish} menu={() => setRun(null)} />;
  if (done) return <Result d={done} again={() => start(done.li)} menu={() => setDone(null)} next={start} />;
  return <Menu start={start} />;
}

function MiniStars({ n, size = 16 }: { n: number; size?: number }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${n} 顆星`}>
      {[0, 1, 2].map((k) => <Star key={k} size={size} weight="fill" className={k < n ? "text-gold" : "text-dim"} />)}
    </span>
  );
}

function Menu({ start }: { start: (li: number) => void }) {
  const S = useGame();
  const ready = useHydrated();
  const tier: TierId = ready ? tierOf(S) : "basic";
  const ti = tierInfo(tier);
  const lv = levelsFor(tier);
  return (
    <div>
      <GameHeader title="城市規劃師" hue="leaf" Icon={City} tier={ti.name} face="ok"
        say="你是城市規劃師。在地圖上放置設施，讓所有「住宅」的地價總和越高越好。" />

      <section className="rise mt-7" aria-labelledby="lv-h" style={{ animationDelay: "80ms" }}>
        <h2 id="lv-h" className="px-1 font-display text-[21px]">選一個關卡</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lv.map(({ L, i }) => {
            const I = LEVEL_ICON[i] ?? City;
            const st = ready ? ((S.city[i] as number) || 0) : 0;
            const tried = ready && S.city[i] != null;
            return (
              <button key={i} onClick={() => start(i)} className="pillow group flex flex-col rounded-[26px] p-4 text-left">
                <span className="flex items-center gap-3">
                  <span className="btn-3d grid size-14 shrink-0 place-items-center rounded-[18px] bg-leaf text-ink transition-transform group-hover:-rotate-3" style={edge}><I size={32} weight="fill" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-[19px] leading-snug">{L.name}</span>
                    <span className="num mt-0.5 block text-[14px] text-ink-3">{L.size} × {L.size} 格</span>
                  </span>
                  <ArrowRight size={18} weight="bold" className="shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5" />
                </span>
                <span className="mt-3 text-[13px] font-semibold text-ink-3">要放的設施</span>
                <span className="mt-1 flex flex-wrap gap-1.5">
                  {Object.entries(L.req).map(([k, c]) => (
                    <span key={k} className="num flex items-center gap-1 rounded-xl bg-paper py-0.5 pl-0.5 pr-2 text-[14px] font-semibold text-ink-2" title={ITEMS[k].name}>
                      <span className={`grid size-[26px] place-items-center rounded-lg ${HUE[itemHue(k)].soft}`}><CityIcon k={k} size={22} /></span><span className="sr-only">{ITEMS[k].name}</span>×{c}
                    </span>
                  ))}
                </span>
                <span className="mt-3 flex items-center gap-2 text-[13px]">
                  {tried ? <><MiniStars n={st} /><span className="font-semibold text-leaf-700">最佳 {st} 星</span></> : <span className="rounded-full bg-mute px-2 py-0.5 font-medium text-ink-2">還沒挑戰</span>}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rise mt-8" aria-labelledby="lg-h" style={{ animationDelay: "140ms" }}>
        <h2 id="lg-h" className="px-1 font-display text-[21px]">設施會怎麼影響地價</h2>
        <p className="mt-1 px-1 text-[14px] text-ink-2">「隔壁」是周圍一圈八格，「隔兩格」再往外一圈。</p>
        <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {legendFor(tier).map(([k, v]) => (
            <li key={k} className="flex items-center gap-3 rounded-[20px] bg-white px-3 py-2.5 shadow-card">
              <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${HUE[itemHue(k)].soft}`}><CityIcon k={k} size={34} /></span>
              <span className="min-w-0">
                <span className="block font-display text-[16px]">{v.name}</span>
                <span className="block text-[13px] leading-snug text-ink-2">{v.desc}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Play({ run, setRun, finish, menu }: { run: Run; setRun: (r: Run) => void; finish: (r: Run) => void; menu: () => void }) {
  const { L, n, grid, tool, best } = run;
  const { vals, total } = useMemo(() => cityValues(grid, n), [grid, n]);
  const rem = cityRemaining(grid, L);
  const left = Object.values(rem).reduce((a, b) => a + Math.max(0, b), 0);
  const allPlaced = Object.values(rem).every((v) => v === 0);
  const [t1, t2, t3] = cityTargets(best);
  const totalRef = useRef<HTMLSpanElement>(null);

  const pickTool = (k: string) => { sfx.click(); setRun({ ...run, tool: k }); };

  const place = (i: number, el: HTMLElement) => {
    const cur = grid[i];
    if (ITEMS[cur]?.fixed) { toast(`這裡是${ITEMS[cur].name}，不能蓋`, "info"); replay(el, "shake"); sfx.bad(); return; }
    const k = tool;
    if (k !== "home" && rem[k] <= 0 && cur !== k) { toast(`${ITEMS[k].name}已經放完了，點它可以移回住宅`, "info"); replay(el, "shake"); return; }
    const g = grid.slice();
    g[i] = cur === k && k !== "home" ? "home" : k;
    if (g[i] === cur) return;
    sfx.click();
    const d = cityValues(g, n).total - total;
    setRun({ ...run, grid: g });
    if (d) floatText(totalRef.current, `${d > 0 ? "+" : "−"}${Math.abs(d)}`);
    if (d >= 40) burstFrom(el, 8, 60);
    replay(totalRef.current, d >= 0 ? "boing" : "shake");
  };

  const lo = best * 0.6;
  const pos = (v: number) => Math.max(0, Math.min(1, (v - lo) / (t3 - lo)));
  const tools = ["home", ...Object.keys(L.req)];
  const cur = ITEMS[tool];
  return (
    <div className="pb-28">
      <div className="flex items-center gap-2">
        <button onClick={menu} className="pillow flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[14px] font-semibold text-ink-2">
          <ArrowUUpLeft size={17} weight="bold" />選關卡
        </button>
        <h1 className="min-w-0 truncate font-display text-[20px]">{L.name}</h1>
      </div>

      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] md:items-start md:gap-6">
        <div className="space-y-3">
          {/* 住宅地價總和＋星星門檻 */}
          <div className="rounded-[24px] bg-white p-4 shadow-card">
            <div className="flex items-end justify-between gap-2">
              <span className="text-[14px] font-semibold text-ink-3">住宅地價總和</span>
              <span ref={totalRef} className="num inline-block text-[34px] font-semibold leading-none text-leaf-700">{total}</span>
            </div>
            <div className="relative mt-3 h-3.5 rounded-full bg-paper shadow-[inset_0_0_0_2px_var(--color-line)]">
              <div className={`h-full rounded-full transition-[width,background-color] duration-500 ${allPlaced ? "bg-leaf" : "bg-mute"}`} style={{ width: `${pos(total) * 100}%` }} />
              {[t1, t2, t3].map((t, k) => (
                <span key={k} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: `${Math.min(pos(t) * 100, 95)}%` }} aria-hidden>
                  <Star size={k === 2 ? 22 : 18} weight="fill" className={allPlaced && total >= t ? "pop text-gold drop-shadow-[0_2px_0_var(--color-gold-700)]" : "text-dim"} />
                </span>
              ))}
            </div>
            <p className="num mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-2">
              {[t1, t2, t3].map((t, k) => (
                <span key={k} className="flex items-center gap-0.5"><MiniStars n={k + 1} size={12} /><span className="ml-0.5">{t}</span></span>
              ))}
            </p>
            {!allPlaced && <p className="mt-1.5 text-[13px] text-ink-3">設施全部放好，才開始算星星。</p>}
          </div>

          {/* 選要放的東西：全部排出來，換行不捲動 */}
          <div>
            <p className="px-1 text-[14px] font-semibold text-ink-2">選一個，再點地圖放上去</p>
            <div className="mt-2 grid grid-cols-5 gap-2 sm:grid-cols-9 md:grid-cols-5" role="radiogroup" aria-label="要放的東西">
              {tools.map((k) => {
                const it = ITEMS[k];
                const on = tool === k;
                const r = k === "home" ? null : rem[k];
                const h = HUE[itemHue(k)];
                return (
                  <button key={k} role="radio" aria-checked={on} onClick={() => pickTool(k)}
                    className={`relative flex min-w-0 flex-col items-center gap-0.5 rounded-2xl border-2 px-0.5 pb-1.5 pt-2 transition ${on ? `${h.soft} -translate-y-0.5` : "pillow"}`}
                    style={on ? { borderColor: h.edge, boxShadow: `0 4px 0 ${h.edge}` } : undefined}>
                    <CityIcon k={k} size={34} />
                    <span className="w-full truncate text-center text-[12px] font-semibold leading-tight">{it.name}</span>
                    <span className={`num absolute -right-1.5 -top-1.5 grid h-6 min-w-6 place-items-center rounded-full px-1 text-[12px] font-semibold ${r === null ? "border-2 border-ink bg-white text-ink-2" : r > 0 ? `border-2 border-ink ${h.solid}` : "border-2 border-ink bg-ok text-white"}`}>
                      {r === null ? "∞" : r > 0 ? r : <Check size={13} weight="bold" aria-label="放完了" />}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 flex items-start gap-2 rounded-2xl bg-white/70 px-3 py-2 text-[14px] leading-snug text-ink-2">
              <CityIcon k={tool} size={24} className="mt-px" />
              <span><b className="font-semibold text-ink">{cur.name}</b>：{tool === "home" ? "點設施可以把它移回住宅" : cur.desc}</span>
            </p>
          </div>

          <p className="hidden items-start gap-2 rounded-2xl bg-sun-50 px-3 py-2.5 text-[14px] leading-relaxed text-sun-700 md:flex">
            <Lightbulb size={20} weight="fill" className="mt-0.5 shrink-0" />{L.hint}
          </p>
        </div>

        {/* 地圖 */}
        <div className={n >= 7 ? "-mx-1.5 md:mx-auto md:w-full md:max-w-[560px]" : "mx-auto w-full max-w-[560px]"}>
          <CityGrid grid={grid} n={n} vals={vals} onCell={place} />
          <p className="mt-3 flex items-start gap-2 rounded-2xl bg-sun-50 px-3 py-2.5 text-[14px] leading-relaxed text-sun-700 md:hidden">
            <Lightbulb size={20} weight="fill" className="mt-0.5 shrink-0" />{L.hint}
          </p>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-paper via-paper/95 to-paper/0 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-6">
        <button onClick={() => allPlaced && finish(run)} disabled={!allPlaced} aria-label={allPlaced ? "完成規劃" : `還要放 ${left} 個設施`}
          className={`mx-auto flex h-14 w-full max-w-2xl items-center justify-center gap-2 rounded-2xl font-display text-[20px] ${allPlaced ? "btn-3d bg-leaf text-ink" : "cursor-not-allowed border-[3px] border-dashed border-ink-3 bg-mute text-ink-2"}`}
          style={allPlaced ? edge : undefined}>
          <FlagCheckered size={22} weight="fill" />
          {allPlaced ? "完成規劃" : <>還要放 <span className="num">{left}</span> 個設施</>}
        </button>
      </div>
    </div>
  );
}

function Result({ d, again, menu, next }: { d: Done; again: () => void; menu: () => void; next: (li: number) => void }) {
  const S = useGame();
  const { vals } = cityValues(d.grid, d.n);
  const list = levelsFor(tierOf(S));
  const pos = list.findIndex((x) => x.i === d.li);
  const nx = pos >= 0 ? list[pos + 1] : undefined;
  const sticker = ["jiayou", "xinkule", "qingzhu", "jingzhun"][d.stars];
  const title = ["還可以更好", "不錯的城市", "很棒的規劃", "完美城市"][d.stars];
  return (
    <ResultScreen sticker={sticker} label={`${d.L.name} · 住宅地價總和`} score={d.total} of={d.best} stars={d.stars} title={title} onAgain={again} onMenu={menu} menuLabel="選關卡"
      note={<>
        <p className="num">電腦找到的最佳解約 {d.best}{d.gain ? <span className="ml-2 rounded-full bg-gold-50 px-2 py-0.5 text-[14px] font-semibold text-gold-700">+{d.gain} XP</span> : null}</p>
        <div className="mx-auto mt-4 w-full max-w-[240px] rounded-2xl bg-white p-2 shadow-card">
          <CityGrid grid={d.grid} n={d.n} vals={vals} small />
        </div>
        <div className="mt-4 rounded-[22px] bg-white p-4 text-left shadow-card">
          <p className="flex items-center gap-1.5 font-display text-[17px] text-ink"><Lightbulb size={20} weight="fill" className="text-sun" />估小泰的規劃心得</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-ink-2">
            <li>嫌惡設施（工廠、垃圾場）放角落，只影響到少數格子，最好讓它們互相靠近、一起「犧牲」同一區。</li>
            <li>加分設施（捷運、公園、學校）放中間，周圍八個方向的住宅都能受惠。</li>
            <li>這就是真實城市「土地使用分區」的道理：把相容的放一起，把衝突的分開。</li>
          </ul>
        </div>
      </>}
      more={nx ? (
        <button onClick={() => next(nx.i)} className="pillow flex h-14 items-center justify-center gap-2 rounded-2xl font-display text-[18px] text-leaf-700">
          下一關：{nx.L.name.replace(/^第 \d+ 關：/, "")}<ArrowRight size={20} weight="bold" />
        </button>
      ) : null} />
  );
}
