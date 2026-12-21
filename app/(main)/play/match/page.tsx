"use client";
/* 名詞連連看：翻牌配對「名詞」和「它的意思」，一局 8 對。
   規則照舊版 app.js（各階層相同）：配對成功 +5 XP，全部完成 +30 XP；matchDone、matchBestMoves 存在最上層。 */
import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle, HandTap, PuzzlePiece, Trophy } from "@phosphor-icons/react";
import { PAIRS } from "@/lib/content";
import { GAMES } from "@/lib/game/games";
import { addXP, checkBadges, getState, logEvent, update, useGame, useHydrated, xpMult } from "@/lib/game/store";
import { sfx } from "@/lib/game/sfx";
import { shuffle } from "@/lib/game/util";
import { burstFrom } from "@/lib/ui/fx";
import { GameHeader, ModeTile, ResultScreen, cheer } from "@/components/game/ui";

const G = GAMES.find((g) => g.id === "match")!;
const N = 8;

type Tile = { id: number; txt: string; term: boolean };
type Done = { moves: number; best: number; isNew: boolean; pairs: [string, string][] };

export default function Match() {
  const [game, setGame] = useState<{ key: number; pairs: [string, string][] } | null>(null);
  const [done, setDone] = useState<Done | null>(null);

  const start = useCallback(() => {
    sfx.click();
    setDone(null);
    setGame({ key: Date.now(), pairs: shuffle(PAIRS).slice(0, N) });
    window.scrollTo({ top: 0 });
  }, []);

  const finish = useCallback((moves: number, pairs: [string, string][]) => {
    const before = getState().matchBestMoves;
    logEvent({ game: "match", question: "名詞連連看", extra: { moves } });
    update((x) => {
      x.matchDone++;
      if (!x.matchBestMoves || moves < x.matchBestMoves) x.matchBestMoves = moves;
    });
    addXP(30, "完成連連看");
    checkBadges();
    setGame(null);
    setDone({ moves, best: getState().matchBestMoves, isNew: !before || moves < before, pairs });
    window.scrollTo({ top: 0 });
  }, []);

  if (game) return <Play key={game.key} pairs={game.pairs} finish={finish} />;
  if (done) return <Result r={done} again={start} />;
  return <Menu start={start} />;
}

function Menu({ start }: { start: () => void }) {
  const S = useGame();
  const ready = useHydrated();
  return (
    <div>
      <GameHeader title={G.name} hue={G.hue} Icon={G.Icon} face="wink"
        say="翻開兩張卡片，把「名詞」和「它的意思」配成一對。翻的次數越少越厲害。" />
      <div className="rise mt-6 grid gap-4 sm:max-w-md" style={{ animationDelay: "80ms" }}>
        <ModeTile hue="coral" Icon={PuzzlePiece} title="開始配對" onClick={start}
          desc={`${N} 對卡片。配對成功一對 +5 XP，全部完成再 +30 XP。`}
          best={ready ? (S.matchBestMoves ? `最少 ${S.matchBestMoves} 次 · 完成 ${S.matchDone} 局` : `完成 ${S.matchDone} 局`) : ""} />
      </div>
    </div>
  );
}

function Play({ pairs, finish }: { pairs: [string, string][]; finish: (moves: number, pairs: [string, string][]) => void }) {
  const [tiles] = useState<Tile[]>(() => {
    const t: Tile[] = [];
    pairs.forEach((p, i) => { t.push({ id: i, txt: p[0], term: true }); t.push({ id: i, txt: p[1], term: false }); });
    return shuffle(t);
  });
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [miss, setMiss] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [lock, setLock] = useState(false);
  const [justHit, setJustHit] = useState<number[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const movesRef = useRef(0);
  const pairsRef = useRef(pairsDone(matched));
  pairsRef.current = pairsDone(matched);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };

  const flip = (i: number) => {
    if (lock || open.includes(i) || matched.includes(i)) return;
    sfx.click();
    const o = [...open, i];
    setOpen(o);
    if (o.length < 2) return;
    const m = moves + 1;
    movesRef.current = m;
    setMoves(m);
    setLock(true);
    const [a, b] = o, ta = tiles[a], tb = tiles[b];
    if (ta.id === tb.id && ta.term !== tb.term) {
      later(() => {
        const nowDone = pairsRef.current + 1;
        setMatched((x) => [...x, a, b]);
        setJustHit([a, b]);
        setOpen([]);
        setLock(false);
        sfx.ok();
        const gain = Math.max(1, Math.round(5 * xpMult()));
        cheer(document.querySelector(`[data-tile="${b}"]`), gain);
        burstFrom(document.querySelector(`[data-tile="${a}"]`), 8, 70);
        addXP(5, "", true);
        if (nowDone === N) later(() => finish(movesRef.current, pairs), 900);
      }, 400);
    } else {
      later(() => setMiss([a, b]), 380);
      later(() => { setOpen([]); setMiss([]); setLock(false); }, 900);
    }
  };

  const nDone = pairsDone(matched);
  return (
    <div className="mx-auto max-w-2xl pb-10">
      <div className="flex flex-wrap items-center gap-2 text-[15px]">
        <span className="num flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 font-semibold text-ink-2 shadow-card"><HandTap size={17} weight="fill" className="text-coral" />翻牌 {moves} 次</span>
        <span key={nDone} className={`num flex items-center gap-1 rounded-full bg-ok-50 px-2.5 py-0.5 font-semibold text-ok-700 ${nDone ? "combo-pop" : ""}`}><CheckCircle size={17} weight="fill" />配對 {nDone} / {N}</span>
        <BestPill />
      </div>
      <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-white shadow-[inset_0_0_0_2px_var(--color-line)]" aria-hidden>
        <div className="h-full rounded-full bg-ok transition-[width] duration-500" style={{ width: `${(nDone / N) * 100}%` }} />
      </div>
      <h1 className="rise mt-5 font-display text-[21px] leading-[1.5] sm:text-[24px]">翻開兩張卡片，把「名詞」和「它的意思」配成一對。</h1>

      <div className="rise mt-5 grid grid-cols-4 gap-1.5 sm:gap-3" role="group" aria-label="卡片" style={{ animationDelay: "60ms" }}>
        {tiles.map((t, i) => {
          const up = open.includes(i) || matched.includes(i);
          const isDone = matched.includes(i);
          const bad = miss.includes(i);
          const fx = bad ? "shake" : justHit.includes(i) ? "boing" : "";
          return (
            <button key={i} data-tile={i} onClick={() => flip(i)} disabled={isDone}
              aria-label={up ? `${t.term ? "名詞" : "意思"}：${t.txt}` : `第 ${i + 1} 張，還沒翻開`}
              className={`relative aspect-[4/5] w-full rounded-2xl perspective-[800px] sm:aspect-[4/3] lg:aspect-[3/2] ${fx} ${isDone ? "scale-[0.96]" : ""}`}>
              <span className={`absolute inset-0 transition-transform duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)] transform-3d ${up ? "rotate-y-180" : ""}`}>
                {/* 背面 */}
                <span className="absolute inset-0 grid place-items-center rounded-2xl border-[3px] border-ink bg-coral text-ink shadow-[0_4px_0_#1b1b1b] backface-hidden">
                  <span className="absolute inset-1.5 rounded-xl border-2 border-dashed border-white/35" aria-hidden />
                  <PuzzlePiece size={30} weight="fill" className="opacity-90" />
                </span>
                {/* 正面 */}
                <span className={`absolute inset-0 grid rotate-y-180 place-items-center rounded-2xl border-2 px-1 text-center backface-hidden ${
                  isDone ? "border-ok bg-ok-50 text-ok-700 shadow-[0_3px_0_var(--color-ok)]"
                  : bad ? "border-ng bg-ng-50 shadow-[0_3px_0_var(--color-ng)]"
                  : t.term ? "border-coral bg-coral-50 text-coral-700 shadow-[0_3px_0_var(--color-coral)]"
                  : "border-coral/60 bg-white shadow-[0_3px_0_var(--color-line-2)]"}`}>
                  {isDone && <CheckCircle size={16} weight="fill" className="absolute right-1 top-1 text-ok" aria-hidden />}
                  <span className={t.term ? "font-display text-[16px] leading-tight sm:text-[21px]" : "text-[13px] leading-[1.3] sm:text-[16px]"}>{t.txt}</span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-4 text-center text-[13px] text-ink-3">彩色底的是名詞，白色底的是意思</p>
    </div>
  );
}
const pairsDone = (matched: number[]) => matched.length / 2;

function BestPill() {
  const S = useGame();
  if (!S.matchBestMoves) return null;
  return <span className="num ml-auto flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 font-semibold text-ink-2 shadow-card" title="最少次數"><Trophy size={16} weight="fill" className="text-gold" />最少 {S.matchBestMoves}</span>;
}

function Result({ r, again }: { r: Done; again: () => void }) {
  const S = useGame();
  const great = r.moves <= 12;
  return (
    <>
      <ResultScreen sticker={great ? "qingzhu" : "ganxie"} label={`${G.name} · 翻牌次數`} score={r.moves} stars={great ? 3 : r.moves <= 18 ? 2 : 1}
        title={great ? "記憶力超強" : "再玩一次，挑戰更少次數"} onAgain={again}
        note={<>
          <p className="num flex flex-wrap items-center justify-center gap-x-2">
            <span>最少紀錄 {r.best} 次</span>
            {r.isNew && <span className="pop rounded-full bg-gold px-2 py-0.5 text-[13px] font-semibold text-ink">新紀錄</span>}
          </p>
          <p className="num mt-1">已完成 {S.matchDone} 局</p>
        </>} />
      <section className="rise mx-auto mt-8 max-w-md" aria-labelledby="m-rev" style={{ animationDelay: "200ms" }}>
        <h2 id="m-rev" className="px-1 font-display text-[20px]">這局學到的名詞</h2>
        <ul className="mt-3 grid gap-2">
          {r.pairs.map(([a, b]) => (
            <li key={a} className="flex items-center gap-3 rounded-[20px] border-2 border-line bg-white px-3 py-2.5">
              <span className="shrink-0 rounded-xl bg-coral-50 px-2.5 py-1 font-display text-[17px] text-coral-700">{a}</span>
              <span className="text-[15px] leading-snug text-ink-2">{b}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
