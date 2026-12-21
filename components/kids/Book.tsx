"use client";
/* 貼紙簿：21 張估小泰貼紙，拿到的會歪歪地貼著，按一下聽估小泰說那句話；還沒拿到的是灰色的影子。 */
import { useRef, type CSSProperties } from "react";
import { ArrowLeft, House as HouseIcon } from "@phosphor-icons/react";
import { STICKERS, T } from "@/lib/kids/content";
import { sfx } from "@/lib/kids/sfx";
import { useKids } from "@/lib/kids/state";
import { faceUrl, say } from "@/lib/kids/voice";
import { replay } from "@/lib/ui/fx";

export function Book({ onHome }: { onHome: () => void }) {
  const K = useKids();
  const head = useRef<HTMLImageElement>(null);
  const n = K.stickers.length, all = STICKERS.length;
  const tapHead = () => { sfx.pop(); replay(head.current, "kd-jump"); say(n ? T.bookHave : T.bookNone); };
  return (
    <section className="kd-book">
      <div className="kd-bookhead">
        <button type="button" onClick={tapHead} aria-label="估小泰：再說一次" className="kd-bookowl">
          <img ref={head} src={faceUrl(n === all ? "moved" : "wink")} alt="估小泰" draggable={false} />
        </button>
        <div className="kd-bookbar" role="progressbar" aria-valuenow={n} aria-valuemin={0} aria-valuemax={all} aria-label="貼紙">
          <i style={{ width: `${(n / all) * 100}%` }} />
          <b className="num">{n} / {all}</b>
        </div>
      </div>
      <div className="kd-stks">
        {STICKERS.map((s, i) => {
          const have = K.stickers.includes(s[0]);
          return (
            <button key={s[0]} type="button" className={`kd-stk ${have ? "" : "no"}`} style={{ "--d": `${(i % 7) * 0.06}s` } as CSSProperties}
              aria-label={have ? s[1] : "還沒拿到"}
              onClick={(e) => {
                replay(e.currentTarget.querySelector("img"), "kd-boing");
                if (have) { sfx.boing(); say(s[2]); } else { sfx.no(); say(T.bookLocked); }
              }}>
              <img src={faceUrl(s[0])} alt="" draggable={false} loading="lazy" />
            </button>
          );
        })}
      </div>
      <div className="kd-backrow">
        <button type="button" className="kd-bigbtn home wide btn-3d" onClick={onHome} aria-label="回遊樂園">
          <span className="kd-wide-ico"><ArrowLeft weight="bold" /><HouseIcon weight="fill" /></span><small className="font-display">回遊樂園</small>
        </button>
      </div>
    </section>
  );
}
