"use client";
/* 蓋房子：選牆壁、屋頂、幾層樓、窗戶、院子（最多三樣），最後請估小泰估價：
   土地一個金幣、每層樓兩個、院子裡每樣東西一個，一個一個數給孩子聽。完成一定三顆星（照舊版）。 */
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, MagnifyingGlass } from "@phosphor-icons/react";
import { BSTEPS, ROOFS, T, WALLS, WSTYLE, YARD, ZHC, floorName, tPick, tWorth, type WinStyle } from "@/lib/kids/content";
import { confetti } from "@/lib/kids/confetti";
import { House, INK, WinIcon } from "@/lib/kids/draw";
import { sfx } from "@/lib/kids/sfx";
import { rnd, shade, sleep } from "@/lib/kids/util";
import { armIdle, clearIdle, currentRun, owl, prompt, say, setLive } from "@/lib/kids/voice";
import { replay } from "@/lib/ui/fx";
import { Guide } from "./Guide";
import type { ScreenProps } from "./Quiz";

type BuildState = { wall: string; roof: string; floors: number; ws: WinStyle; yard: number[] };

export function Build({ run, setDots, onFinish }: ScreenProps) {
  const [B, setB] = useState<BuildState>(() => ({ wall: rnd(WALLS)[0], roof: rnd(ROOFS)[0], floors: 1, ws: "sq", yard: [] }));
  const [step, setStep] = useState(0);
  const [go, setGo] = useState(false);
  const [coins, setCoins] = useState(0);
  const [glow, setGlow] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const houseEl = useRef<HTMLDivElement>(null);
  const alive = () => run === currentRun();
  const k = BSTEPS[step].k;

  useEffect(() => {
    setDots(BSTEPS.length, step);
    setGo(false);
    let dead = false;
    setLive(true);
    prompt(BSTEPS[step].t).then(() => { if (!dead) armIdle(); });
    return () => { dead = true; };
  }, [step, setDots]);

  const pick = (v: string | number, n: string) => {
    if (!alive() || busy) return;
    clearIdle();
    if (k === "yard") {
      const i = v as number;
      if (B.yard.includes(i)) { setB((b) => ({ ...b, yard: b.yard.filter((x) => x !== i) })); sfx.flip(); say(T.take); }
      else if (B.yard.length >= 3) { sfx.no(); owl("sweat"); say(T.yardFull); armIdle(); return; }
      else { setB((b) => ({ ...b, yard: [...b.yard, i] })); sfx.pop(); owl(rnd(["happy", "sparkle"])); say(n); }
    } else {
      setB((b) => ({ ...b, [k]: v }));
      sfx.pop(); owl(rnd(["happy", "sparkle", "wink"])); say(tPick(n));
    }
    replay(houseEl.current, "kd-boing");
    setGo(true);
    armIdle();
  };
  const move = (d: number) => { if (busy) return; sfx.pop(); clearIdle(); setStep((s) => s + d); };

  const appraise = async () => {
    if (busy || !alive()) return;
    setBusy(true); setLive(false); clearIdle();
    owl("normal");
    await say(T.appraise);
    let total = 0;
    const add = async (key: string, cnt: number) => {
      setGlow(key);
      for (let j = 0; j < cnt; j++) {
        if (!alive()) return;
        total++; setCoins(total); sfx.coin();
        await say(ZHC[total]);
      }
      setGlow(null);
    };
    await add("ground", 1);                                         // 土地
    for (let f = 0; f < B.floors; f++) await add("house", 2);       // 每層樓兩個金幣
    for (let i = 0; i < B.yard.length; i++) await add("y" + i, 1);  // 院子裡每樣東西一個
    if (!alive()) return;
    owl("sparkle"); sfx.win(); confetti();
    await say(tWorth(total));
    await sleep(500);
    if (alive()) onFinish("build", 3);
  };

  let choices: React.ReactNode = null;
  const ch = (key: string | number, sel: boolean, v: string | number, n: string, label: string, body: React.ReactNode, extra = "", style?: React.CSSProperties) => (
    <button key={key} type="button" className={`kd-ch ${extra} ${sel ? "sel" : ""}`} style={style} aria-label={label} aria-pressed={sel} onClick={() => pick(v, n)}>{body}</button>
  );
  if (k === "wall") choices = WALLS.map(([c, n]) => ch(c, B.wall === c, c, n, n, null, "sw", { background: `radial-gradient(circle at 35% 30%, #fff 0 12%, ${c} 45%, ${shade(c, -0.12)})` }));
  if (k === "roof") choices = ROOFS.map(([c, n]) => ch(c, B.roof === c, c, n, n,
    <svg viewBox="0 0 60 44" aria-hidden="true"><path d="M4 40 L30 4 L56 40 Z" fill={c} stroke={INK} strokeWidth="3" strokeLinejoin="round" /></svg>));
  if (k === "floors") choices = [1, 2, 3].map((f) => ch(f, B.floors === f, f, floorName(f), `${f}層樓`,
    <House floors={f} cols={2} wall={B.wall} roof={B.roof} bush={false} smoke={false} w="100%" />, "tall"));
  if (k === "ws") choices = WSTYLE.map(([v, n]) => ch(v, B.ws === v, v, n, n, <WinIcon ws={v} />));
  if (k === "yard") choices = YARD.map(([e, n], i) => ch(i, B.yard.includes(i), i, n, n, <span className="kd-emoji">{e}</span>, "emoji"));

  return (
    <section className="kd-game kd-build">
      <div className="kd-prev">
        <Guide key={step} face={k === "app" ? "smirk" : "normal"} className="small" />
        <div className="kd-prevbox">
          <div ref={houseEl} className={glow === "house" ? "kd-glow" : ""}>
            <House floors={B.floors} cols={2} wall={B.wall} roof={B.roof} ws={B.ws} face w={190} />
          </div>
          <div className={`kd-yard ${glow === "ground" ? "kd-glow" : ""}`}>
            {B.yard.map((y, i) => <span key={y} className={`kd-emoji ${glow === "y" + i ? "kd-glow" : ""}`}>{YARD[y][0]}</span>)}
          </div>
        </div>
        <div className="kd-coins" aria-label={`${coins} 個金幣`}>{Array.from({ length: coins }, (_, i) => <i key={i} className="kd-coin" />)}</div>
      </div>
      <div className="kd-panel">
        {k === "app" ? (
          <button type="button" className="kd-appbtn" onClick={appraise} disabled={busy} aria-label="請估小泰估價">
            <img src="/assets/gxt-smirk.png" alt="估小泰" draggable={false} />
            <span className="mag"><MagnifyingGlass weight="duotone" /></span>
          </button>
        ) : <div className="kd-choices">{choices}</div>}
        <div className="kd-nav">
          {step > 0 && <button type="button" className="kd-navb back btn-3d" onClick={() => move(-1)} disabled={busy} aria-label="上一步"><ArrowLeft weight="bold" /></button>}
          {k !== "app" && <button type="button" className={`kd-navb next btn-3d ${go ? "go" : ""}`} onClick={() => move(1)} aria-label="下一步"><ArrowRight weight="bold" /></button>}
        </div>
      </div>
    </section>
  );
}
