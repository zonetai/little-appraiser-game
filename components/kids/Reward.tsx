"use client";
/* 完成畫面：一到三顆大星星、會轉的光芒裡有一份禮物（按一下翻開就是新的估小泰貼紙），
   下面三個大按鈕：再玩一次、回遊樂園、貼紙簿。貼紙全部收集完時改成感動的估小泰。 */
import { useEffect, useRef, useState } from "react";
import { ArrowCounterClockwise, BookOpenText, House as HouseIcon, Star } from "@phosphor-icons/react";
import { T, type Sticker } from "@/lib/kids/content";
import { confettiFrom } from "@/lib/kids/confetti";
import { GiftBox } from "@/lib/kids/draw";
import { sfx } from "@/lib/kids/sfx";
import { sleep } from "@/lib/kids/util";
import { armIdle, clearIdle, currentRun, faceUrl, say, setLive, setPrompt } from "@/lib/kids/voice";
import { burstFrom } from "@/lib/ui/fx";

export function Reward({ run, stars, got, onAgain, onHome, onBook }:
  { run: number; stars: number; got: Sticker | null; onAgain: () => void; onHome: () => void; onBook: () => void }) {
  const [opened, setOpened] = useState(false);
  const openedRef = useRef(false);
  const gift = useRef<HTMLButtonElement>(null);
  const starEls = useRef<(HTMLSpanElement | null)[]>([]);
  const alive = () => run === currentRun();

  useEffect(() => {
    let dead = false;
    const ok = () => !dead && run === currentRun();
    /* 星星一顆一顆亮起來時噴一下 */
    const timers = [1, 2, 3].filter((i) => i <= stars).map((i) => setTimeout(() => { if (ok()) burstFrom(starEls.current[i - 1], 10, 70); }, 250 * i + 350));
    (async () => {
      await say(stars === 3 ? T.star3 : stars === 2 ? T.star2 : T.star1);
      if (!ok()) return;
      if (got && !openedRef.current) { setPrompt(T.gift); setLive(true); await say(T.gift); if (ok()) armIdle(); }
      else if (!got) await say(T.allDone);
    })();
    return () => { dead = true; timers.forEach(clearTimeout); };
  }, [run, stars, got]);

  const openGift = async () => {
    if (!got || openedRef.current || !alive()) return;
    openedRef.current = true; setOpened(true);
    clearIdle(); setLive(false);
    sfx.win(); burstFrom(gift.current, 18, 140); confettiFrom(gift.current, 60);
    await sleep(500);
    if (alive()) await say([T.gotSticker, got[2]]);
  };

  return (
    <section className="kd-reward">
      <div className="kd-bigstars" aria-label={`${stars} 顆星星`}>
        {[1, 2, 3].map((i) => (
          <span key={i} ref={(el) => { starEls.current[i - 1] = el; }} className={i <= stars ? "on" : ""} style={{ animationDelay: `${i * 0.25}s` }}>
            <Star weight="fill" />
          </span>
        ))}
      </div>
      <div className="kd-giftwrap">
        <span className="kd-rays" aria-hidden="true" />
        {got ? (
          <button ref={gift} type="button" className={`kd-gift ${opened ? "open" : ""}`} onClick={openGift} aria-label={opened ? `估小泰貼紙：${got[1]}` : "打開禮物"}>
            <span className="in">
              <span className="f"><GiftBox className="kd-giftbox" /></span>
              <span className="b"><img src={faceUrl(got[0])} alt={`估小泰：${got[1]}`} draggable={false} /></span>
            </span>
          </button>
        ) : <img className="kd-allstk" src={faceUrl("moved")} alt="估小泰" draggable={false} />}
      </div>
      <div className="kd-row">
        <button type="button" className="kd-bigbtn again btn-3d" onClick={onAgain} aria-label="再玩一次"><ArrowCounterClockwise weight="bold" /><small className="font-display">再玩一次</small></button>
        <button type="button" className="kd-bigbtn home btn-3d" onClick={onHome} aria-label="回遊樂園"><HouseIcon weight="fill" /><small className="font-display">回遊樂園</small></button>
        <button type="button" className="kd-bigbtn book btn-3d" onClick={onBook} aria-label="貼紙簿"><BookOpenText weight="fill" /><small className="font-display">貼紙簿</small></button>
      </div>
    </section>
  );
}
