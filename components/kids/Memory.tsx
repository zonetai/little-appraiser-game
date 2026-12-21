"use client";
/* 翻翻卡：翻開兩張一樣的就配對成功。3／4／6 對（看玩過幾次）。翻錯的次數不超過對數三顆星、兩倍以內兩顆、更多一顆。 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { MEM, MEMC, T } from "@/lib/kids/content";
import { confettiFrom } from "@/lib/kids/confetti";
import { sfx } from "@/lib/kids/sfx";
import { level } from "@/lib/kids/state";
import { rnd, shuffle, sleep } from "@/lib/kids/util";
import { armIdle, clearIdle, currentRun, owl, prompt, say, setLive } from "@/lib/kids/voice";
import { burstFrom } from "@/lib/ui/fx";
import { Guide } from "./Guide";
import type { ScreenProps } from "./Quiz";

export function Memory({ run, setDots, onFinish }: ScreenProps) {
  const [S] = useState(() => {
    const pairs = [3, 4, 6][level("memory")];
    const pick = shuffle(MEM).slice(0, pairs);
    const deck = shuffle(pick.flatMap((m, i) => [[m[0], m[1], MEMC[i % MEMC.length]], [m[0], m[1], MEMC[i % MEMC.length]]] as [string, string, string][]));
    return { pairs, deck, open: [] as number[], done: 0, miss: 0, busy: false };
  });
  const [up, setUpState] = useState<boolean[]>(() => S.deck.map(() => false));
  const upRef = useRef(up);
  const [matched, setMatched] = useState<boolean[]>(() => S.deck.map(() => false));
  const els = useRef<(HTMLButtonElement | null)[]>([]);
  const alive = () => run === currentRun();
  const setUp = (idx: number[], v: boolean) => {
    upRef.current = upRef.current.map((x, j) => (idx.includes(j) ? v : x));
    setUpState(upRef.current);
  };

  useEffect(() => {
    setDots(S.pairs, 0);
    let dead = false;
    setLive(true);
    prompt(T.memQ).then(() => { if (!dead) armIdle(); });
    return () => { dead = true; };
  }, [S, setDots]);

  const flip = async (i: number) => {
    if (S.busy || !alive() || upRef.current[i]) return;
    clearIdle();
    const d = S.deck[i];
    setUp([i], true); sfx.flip(); say(d[1]);
    S.open.push(i);
    if (S.open.length < 2) return;
    S.busy = true;
    const [a, b] = S.open; S.open = [];
    if (S.deck[a][0] === S.deck[b][0]) {
      await sleep(420);
      if (!alive()) return;
      setMatched((m) => m.map((x, j) => x || j === a || j === b));
      sfx.ok(); burstFrom(els.current[a], 12, 90); burstFrom(els.current[b], 12, 90); confettiFrom(els.current[a], 25); confettiFrom(els.current[b], 25);
      owl(rnd(["happy", "sparkle", "wink"]));
      S.done++; setDots(S.pairs, S.done);
      const sp = say(T.same); S.busy = false;
      if (S.done === S.pairs) {
        setLive(false);
        await sp; await sleep(300);
        if (alive()) onFinish("memory", S.miss <= S.pairs ? 3 : S.miss <= S.pairs * 2 ? 2 : 1);
      } else armIdle();
    } else {
      S.miss++;
      await sleep(950);
      if (!alive()) return;
      sfx.no(); owl(rnd(["blank", "sweat", "skeptical"]));
      setUp([a, b], false); S.busy = false; armIdle();
    }
  };

  return (
    <section className="kd-game kd-memory">
      <div className="kd-top"><Guide /></div>
      <div className={`kd-mem p${S.pairs}`}>
        {S.deck.map((d, i) => (
          <button key={i} ref={(el) => { els.current[i] = el; }} type="button" aria-label={up[i] ? d[1] : "卡片"}
            className={`kd-mcard ${up[i] ? "open" : ""} ${matched[i] ? "done" : ""}`} style={{ "--d": `${i * 0.05}s` } as CSSProperties} onClick={() => flip(i)}>
            <span className="in">
              <span className="f" />
              <span className="b" style={{ background: d[2] }}><span className="kd-emoji">{d[0]}</span></span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
