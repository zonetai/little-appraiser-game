"use client";
/* 題目型遊戲（比大小、數一數、去哪裡上班、找找哪裡壞掉）：一輪 5 題，答錯可以重選、不扣分，同一題錯兩次就提示答案。
   星星：整輪錯 0–1 次三顆、2–3 次兩顆、更多一顆（照舊版 runQuiz）。 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Question } from "@phosphor-icons/react";
import { CRACK, GAMES, PRAISE, T, TRYAGAIN, ZHC, tCountA, type GameId } from "@/lib/kids/content";
import { confettiFrom } from "@/lib/kids/confetti";
import { Building, CountDots, Crack, House, WinIcon } from "@/lib/kids/draw";
import { makeQ, type Ctx, type Q, type QuizId } from "@/lib/kids/games";
import { sfx } from "@/lib/kids/sfx";
import { level } from "@/lib/kids/state";
import { rnd, sleep } from "@/lib/kids/util";
import { armIdle, clearIdle, currentRun, owl, say, setLive, setPrompt } from "@/lib/kids/voice";
import { burstFrom } from "@/lib/ui/fx";
import { Guide } from "./Guide";

export type ScreenProps = { run: number; setDots: (n: number, done: number) => void; onFinish: (id: GameId, stars: number) => void };
const N_Q = 5;

export function Quiz({ id, run, setDots, onFinish }: ScreenProps & { id: QuizId }) {
  const [S] = useState(() => ({ lv: level(id), ctx: {} as Ctx, miss: 0 }));
  const [cur, setCur] = useState(() => ({ qi: 0, q: makeQ(id, S.lv, 0, S.ctx) }));
  const intro = GAMES.find((g) => g.id === id)!.intro;

  useEffect(() => { setDots(N_Q, cur.qi); }, [cur.qi, setDots]);

  const solved = async () => {
    const next = cur.qi + 1;
    setDots(N_Q, next);
    await sleep(450);
    if (run !== currentRun()) return;
    if (next < N_Q) setCur({ qi: next, q: makeQ(id, S.lv, next, S.ctx) });
    else onFinish(id, S.miss <= 1 ? 3 : S.miss <= 3 ? 2 : 1);
  };
  return <QuestionView key={cur.qi} id={id} q={cur.q} first={cur.qi === 0} intro={intro} run={run} onMiss={() => { S.miss++; }} onSolved={solved} />;
}

type Mark = "right" | "wrong" | "found";
const OK_FACES = ["happy", "sparkle", "wink", "smug", "moved"];
const NG_FACES = ["surprised", "sweat", "blank", "skeptical"];

function QuestionView({ id, q, first, intro, run, onMiss, onSolved }:
  { id: QuizId; q: Q; first: boolean; intro: string; run: number; onMiss: () => void; onSolved: () => void }) {
  const [marks, setMarks] = useState<Record<number, Mark>>({});
  const [hint, setHint] = useState(false);
  const [lit, setLit] = useState(0);
  const tries = useRef(0);
  const locked = useRef(false);
  const alive = () => run === currentRun();

  /* 出題：第一題先說開場白，說完開始計時（太久沒動作再說一次） */
  useEffect(() => {
    let dead = false;
    setLive(true);
    setPrompt(q.say);
    say([first ? intro : "", q.say]).then(() => { if (!dead) armIdle(); });
    return () => { dead = true; };
  }, [q, first, intro]);

  /* 答對之後：每種遊戲說的話不同；數一數要一個一個數給孩子聽 */
  const onRight = async (i: number) => {
    if (q.kind === "big" || q.kind === "who") return say(q.after);
    if (q.kind === "count") {
      for (let k = 0; k < q.N; k++) {
        if (!alive()) return;
        setLit(k + 1); sfx.tap();
        await say(ZHC[k + 1]);
      }
      if (alive()) await say(tCountA(q.N));
      return;
    }
    if (q.kind === "fix") {
      setMarks((m) => ({ ...m, [i]: "found" }));
      owl("shocked");
      await say([T.found, q.found]);
      if (alive()) owl("happy");
      return;
    }
    return say(rnd(PRAISE));
  };

  const choose = async (i: number, el: HTMLElement) => {
    const o = q.opts[i];
    if (locked.current || marks[i] === "wrong" || !alive()) return;
    clearIdle();
    if (o.ok) {
      locked.current = true; setLive(false); sfx.ok(); setHint(false);
      setMarks((m) => ({ ...m, [i]: "right" }));
      owl(rnd(OK_FACES));
      burstFrom(el, 14, 120); confettiFrom(el, 40);
      await onRight(i);
      if (alive()) onSolved();
    } else {
      tries.current++; onMiss(); sfx.no();
      setMarks((m) => ({ ...m, [i]: "wrong" }));
      owl(rnd(NG_FACES));
      if (tries.current >= 2) setHint(true);
      await say(o.no || rnd(TRYAGAIN));
      armIdle();
    }
  };

  const cls = (i: number, extra = "") => {
    const m = marks[i], ok = q.opts[i].ok;
    return `kd-opt ${extra} ${m === "right" ? "right" : ""} ${m === "found" ? "right found" : ""} ${m === "wrong" ? "wrong" : ""} ${hint && ok && !m ? "hint" : ""}`;
  };
  const optBtn = (i: number, extra: string, children: React.ReactNode, style?: CSSProperties) => (
    <button key={i} type="button" className={cls(i, extra)} style={style} disabled={marks[i] === "wrong"}
      aria-label={q.opts[i].label} onClick={(e) => choose(i, e.currentTarget)}>
      {children}
    </button>
  );

  if (q.kind === "fix") {
    return (
      <section className={`kd-game kd-${id}`}>
        <div className="kd-top kd-top-col">
          <Guide className="small" />
          <div className="kd-scene sky">
            <div className="kd-fixbox">
              <House {...q.house} />
              <div className="kd-grass" />
              {q.opts.map((o, i) => optBtn(i, "spot", <span className="spot-e kd-emoji">{o.e === CRACK ? <Crack /> : o.e}</span>,
                { left: `${o.pos[0]}%`, top: `${o.pos[1]}%` }))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  let scene: React.ReactNode, sceneCls = "", opts: React.ReactNode;
  if (q.kind === "big") {
    sceneCls = "mini";
    scene = (
      <span className="kd-ask">
        {q.sub === "win" ? <WinIcon ws="sq" className="kd-ask-win" /> : <span className="kd-emoji">{{ big: "🐘", small: "🐭", tall: "🦒" }[q.sub]}</span>}
        <Question weight="fill" className="kd-ask-q" />
      </span>
    );
    opts = q.opts.map((o, i) => optBtn(i, "ground", <House {...o.house} />));
  } else if (q.kind === "count") {
    sceneCls = q.scene.type === "win" ? "" : "meadow";
    const pic = q.scene.type === "items" ? q.scene.pic : "";
    scene = q.scene.type === "win" ? <House {...q.scene.house} lit={lit} /> : (
      <div className="kd-cntrow">
        {Array.from({ length: q.N }, (_, i) => (
          <span key={i} className={`kd-cnt kd-emoji ${i < lit ? "lit" : ""}`} data-n={i + 1} style={{ "--d": `${(i * 0.23) % 1.4}s` } as CSSProperties}>{pic}</span>
        ))}
      </div>
    );
    opts = q.opts.map((o, i) => optBtn(i, "col", <><b className="kd-num num">{o.v}</b><CountDots v={o.v} /></>));
  } else {
    scene = (
      <span className="kd-person-bg">
        {q.person ? <span className="kd-person kd-emoji">{q.person}</span> : <img className="kd-person-img" src="/assets/gxt-smirk.png" alt="估小泰" draggable={false} />}
      </span>
    );
    sceneCls = "person";
    opts = q.opts.map((o, i) => optBtn(i, "bldopt", <Building sign={o.sign} roof={o.roof} wall={o.wall} />));
  }
  return (
    <section className={`kd-game kd-${id}`}>
      <div className="kd-top">
        <Guide />
        <div className={`kd-scene ${sceneCls}`}>{scene}</div>
      </div>
      <div className={`kd-opts cols${q.opts.length}`}>{opts}</div>
    </section>
  );
}
