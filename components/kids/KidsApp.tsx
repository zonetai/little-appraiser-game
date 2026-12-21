"use client";
/* 小小估價師大冒險・幼兒園版（給還不識字的孩子）：
   所有指示由估小泰用語音說出，選項都是圖片，答錯不扣分、會提示；每玩完一輪得到星星與一張估小泰貼紙。
   進度只存在這台裝置（lib/kids/state.ts），不登入、不上傳。畫面流程照舊版 public/kids.js：
   開始畫面（按下去才能出聲）→ 遊樂園 → 遊戲 → 完成（禮物）／貼紙簿；手機的「上一頁」回到遊樂園。 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, BookOpenText, House as HouseIcon, Play, SpeakerHigh, SpeakerSlash, Star, X } from "@phosphor-icons/react";
import { BSTEPS, PRAISE, STICKERS, T, TRYAGAIN, ZHC, type GameId, type Sticker } from "@/lib/kids/content";
import { confetti, setConfettiCanvas, sparkle } from "@/lib/kids/confetti";
import { ac, sfx } from "@/lib/kids/sfx";
import { getKids, updateKids, useKids } from "@/lib/kids/state";
import { rnd } from "@/lib/kids/util";
import { faceUrl, initVoice, prefetchVoice, say, stopAll, stopVoice } from "@/lib/kids/voice";
import { replay } from "@/lib/ui/fx";
import { Book } from "./Book";
import { Build } from "./Build";
import { Home } from "./Home";
import { Memory } from "./Memory";
import { Quiz } from "./Quiz";
import { Reward } from "./Reward";
import { Scenery } from "./Scenery";

type View =
  | { v: "home" }
  | { v: "game"; id: GameId }
  | { v: "reward"; id: GameId; stars: number; got: Sticker | null }
  | { v: "book" };

/* 會用到的表情先載好，換臉時才不會閃一下 */
const FACES = ["normal", "ok", "happy", "sparkle", "wink", "smug", "moved", "surprised", "sweat", "blank", "skeptical", "shocked", "smirk"];

export function KidsApp() {
  const router = useRouter();
  const K = useKids();
  const [started, setStarted] = useState(false);
  const [view, setView] = useState<View>({ v: "home" });
  const [run, setRun] = useState(0);
  const [dots, setDotsState] = useState<[number, number]>([0, 0]);
  const [starsOpen, setStarsOpen] = useState(false);
  const viewRef = useRef<View["v"]>("home");
  const skipPop = useRef(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const starPill = useRef<HTMLButtonElement>(null);
  const bookPill = useRef<HTMLButtonElement>(null);

  const setDots = useCallback((n: number, done: number) => setDotsState([n, done]), []);

  /* 換畫面：先停掉上一個畫面的聲音與流程。進遊戲時記一筆瀏覽紀錄，手機的「上一頁」就回到遊樂園而不是離開 */
  const show = useCallback((v: View) => {
    setRun(stopAll());
    setDotsState([0, 0]);
    setStarsOpen(false);
    viewRef.current = v.v;
    try { if (v.v !== "home" && !(history.state && history.state.k)) history.pushState({ k: 1 }, ""); } catch {}
    setView(v);
  }, []);
  const goHome = useCallback(() => {
    sfx.pop(); show({ v: "home" }); say(T.homeAgain);
    try {
      if (history.state && history.state.k) { skipPop.current = true; setTimeout(() => { skipPop.current = false; }, 600); history.back(); }
    } catch {}
  }, [show]);
  const startGame = (id: GameId) => { sfx.pop(); show({ v: "game", id }); };
  const book = () => { sfx.pop(); show({ v: "book" }); say(getKids().stickers.length ? T.bookHave : T.bookNone); };

  /* 完成一輪：記成績、加星星、抽一張還沒拿到的貼紙 */
  const finish = (id: GameId, stars: number) => {
    const left = STICKERS.filter((s) => !getKids().stickers.includes(s[0]));
    const got = left.length ? rnd(left) : null;
    updateKids((k) => {
      const st = k.games[id] || { plays: 0, best: 0 };
      st.plays++; st.best = Math.max(st.best, stars); k.games[id] = st;
      k.stars += stars;
      if (got) k.stickers.push(got[0]);
    });
    sfx.win(); confetti();
    setTimeout(() => confetti(innerWidth * 0.2, innerHeight * 0.4, 60), 350);
    setTimeout(() => confetti(innerWidth * 0.8, innerHeight * 0.4, 60), 700);
    replay(starPill.current, "kd-bump"); replay(bookPill.current, "kd-bump");
    show({ v: "reward", id, stars, got });
  };

  const play = () => {
    ac(); initVoice();
    setStarted(true);
    show({ v: "home" });
    say(T.welcome); // 在按下按鈕的當下開始播放，iPad／手機才會允許出聲
    setTimeout(() => prefetchVoice([...ZHC.slice(1), ...PRAISE, ...TRYAGAIN, ...BSTEPS.map((s) => s.t)]), 2500);
  };
  const toggleSound = () => {
    updateKids((k) => { k.sound = !k.sound; });
    if (getKids().sound) { sfx.pop(); say(T.soundOn); } else stopVoice();
  };
  const openStars = () => { sfx.coin(); say(getKids().stars ? T.starsHave : T.starsNone); setStarsOpen(true); };

  useEffect(() => {
    initVoice();
    setConfettiCanvas(canvas.current);
    FACES.forEach((f) => { const i = new Image(); i.src = faceUrl(f); });
    const onPop = () => {
      if (skipPop.current) { skipPop.current = false; return; }
      if (viewRef.current !== "home") { show({ v: "home" }); say(T.homeAgain); }
    };
    const onDown = (e: PointerEvent) => { if (!(e.target as Element | null)?.closest?.(".kd-start")) sparkle(e.clientX, e.clientY); };
    const onVis = () => { if (document.hidden) stopVoice(); };
    const onMenu = (e: MouseEvent) => { if ((e.target as Element | null)?.closest?.(".kd-root img")) e.preventDefault(); };
    window.addEventListener("popstate", onPop);
    document.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    document.addEventListener("contextmenu", onMenu);
    return () => {
      window.removeEventListener("popstate", onPop);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("visibilitychange", onVis);
      document.removeEventListener("contextmenu", onMenu);
      stopAll();
      setConfettiCanvas(null);
    };
  }, [show]);

  const [n, done] = dots;
  return (
    <div className="kd-root" data-view={view.v}>
      <Scenery />
      <header className="kd-head" inert={!started}>
        <div className="kd-head-l">
          {view.v !== "home" && (
            <button type="button" className="kd-back btn-3d" onClick={goHome} aria-label="回遊樂園">
              <ArrowLeft weight="bold" className="kd-back-arrow" /><HouseIcon weight="fill" className="kd-back-house" /><small className="font-display">回遊樂園</small>
            </button>
          )}
        </div>
        {n > 0 && (
          <div className="kd-dots" role="progressbar" aria-label="進度" aria-valuenow={done} aria-valuemin={0} aria-valuemax={n}>
            {Array.from({ length: n }, (_, i) => <Star key={i} weight="fill" className={i < done ? "on" : ""} />)}
          </div>
        )}
        <div className="kd-head-r">
          <button ref={starPill} type="button" className="kd-pill stars" onClick={openStars} aria-label={`我的星星：${K.stars} 顆`}>
            <Star weight="fill" /><b className="num">{K.stars}</b>
          </button>
          <button ref={bookPill} type="button" className="kd-pill book" onClick={book} aria-label={`貼紙簿：${K.stickers.length} 張`}>
            <BookOpenText weight="fill" /><b className="num">{K.stickers.length}</b>
          </button>
          <button type="button" className="kd-pill sound" onClick={toggleSound} aria-label={K.sound ? "關掉聲音" : "打開聲音"} aria-pressed={K.sound}>
            {K.sound ? <SpeakerHigh weight="fill" /> : <SpeakerSlash weight="fill" />}
          </button>
        </div>
      </header>

      <main className="kd-stage" inert={!started}>
        {view.v === "home" && <Home key={run} onPlay={startGame} onLeave={() => { stopAll(); router.push("/"); }} />}
        {view.v === "game" && (
          view.id === "build" ? <Build key={run} run={run} setDots={setDots} onFinish={finish} />
            : view.id === "memory" ? <Memory key={run} run={run} setDots={setDots} onFinish={finish} />
              : <Quiz key={run} id={view.id} run={run} setDots={setDots} onFinish={finish} />
        )}
        {view.v === "reward" && (
          <Reward key={run} run={run} stars={view.stars} got={view.got}
            onAgain={() => startGame(view.id)} onHome={goHome} onBook={book} />
        )}
        {view.v === "book" && <Book key={run} onHome={goHome} />}
      </main>

      {starsOpen && <StarsView stars={K.stars} onClose={() => { sfx.pop(); setStarsOpen(false); }} />}

      <div className={`kd-start ${started ? "hide" : ""}`} inert={started} aria-hidden={started}>
        <div className="kd-start-title font-display">小小估價師大冒險<small>幼兒園版 ・ 估小泰陪你玩</small></div>
        <div className="kd-start-owl"><span className="kd-rays" aria-hidden="true" /><img src={faceUrl("ok")} alt="估小泰" draggable={false} /></div>
        <button type="button" className="kd-play" onClick={play} aria-label="開始玩"><Play weight="fill" /></button>
        <p className="kd-start-note">請打開聲音 <SpeakerHigh weight="fill" aria-label="喇叭" /> ・ 估小泰會用說的告訴你怎麼玩</p>
      </div>

      <canvas ref={canvas} className="kd-confetti" aria-hidden="true" />
    </div>
  );
}

/* 我的星星：拿到的星星一顆一顆跳出來（太多時只排 60 顆，後面寫數字） */
function StarsView({ stars, onClose }: { stars: number; onClose: () => void }) {
  const shown = Math.min(stars, 60);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="kd-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="我的星星">
      <div className="kd-starsbox" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="kd-close" onClick={onClose} aria-label="關閉"><X weight="bold" /></button>
        <div className="kd-starsbig"><Star weight="fill" /><b className="num">{stars}</b></div>
        {stars ? (
          <div className="kd-starsgrid">
            {Array.from({ length: shown }, (_, i) => <Star key={i} weight="fill" style={{ animationDelay: `${Math.min(i * 0.035, 1.6)}s` }} />)}
            {stars > shown && <span className="more num">+{stars - shown}</span>}
          </div>
        ) : <img className="kd-starsowl" src={faceUrl("normal")} alt="估小泰" draggable={false} />}
      </div>
    </div>
  );
}
