"use client";
/* 幼兒園版首頁（估小泰遊樂園）：估小泰（點他會說一句貼紙上的話）、六個房子造型的遊戲入口（屋頂下是最佳星星數）、
   最下面是「學齡版」：要按住約一秒才會回到主網站，避免小朋友誤觸。 */
import { useRef, useState, type CSSProperties } from "react";
import { Backpack, Confetti, FireTruck, GameController, Hammer, HandPointing, House as HouseIcon, MagnifyingGlass, Star } from "@phosphor-icons/react";
import { GAMES, STICKERS, type GameId } from "@/lib/kids/content";
import { Crack, House } from "@/lib/kids/draw";
import { sfx } from "@/lib/kids/sfx";
import { useKids } from "@/lib/kids/state";
import { rnd, shade } from "@/lib/kids/util";
import { faceUrl, owl, say } from "@/lib/kids/voice";
import { useOwlFace } from "./Guide";

export function Home({ onPlay, onLeave }: { onPlay: (id: GameId) => void; onLeave: () => void }) {
  const K = useKids();
  const [face, img] = useOwlFace("ok");
  const heroTap = () => { const s = rnd(STICKERS); owl(s[0]); sfx.boing(); say(s[2]); };
  return (
    <section className="kd-home">
      <div className="kd-hero">
        <button type="button" className="kd-hero-owl" onClick={heroTap} aria-label="戳一下估小泰">
          <img ref={img} src={faceUrl(face)} alt="估小泰" draggable={false} />
        </button>
        <div className="kd-hero-text">
          <h1 className="kd-title font-display" aria-label="估小泰遊樂園">
            {"估小泰遊樂園".split("").map((c, i) => <span key={i} style={{ "--i": i } as CSSProperties} aria-hidden="true">{c}</span>)}
          </h1>
          <div className="kd-bubble" aria-hidden="true">
            <HandPointing weight="fill" className="kd-point" /><GameController weight="duotone" /><Confetti weight="duotone" />
          </div>
        </div>
      </div>

      <div className="kd-tiles">
        {GAMES.map((g, i) => {
          const best = (K.games[g.id] || { best: 0 }).best || 0;
          const style = { "--c": g.c, "--c2": shade(g.c, -0.08), "--r": g.r, "--r2": shade(g.r, -0.2), "--d": `${i * 0.12}s` } as CSSProperties;
          return (
            <button key={g.id} type="button" className="kd-tile" style={style} onClick={() => onPlay(g.id)} aria-label={g.name}>
              <span className="kd-tile-roof" />
              <span className="kd-tile-body">
                <span className="kd-tile-win"><TileArt id={g.id} /></span>
                <span className="kd-starrow" aria-label={`最好 ${best} 顆星`}>
                  {[1, 2, 3].map((n) => <Star key={n} weight="fill" className={n <= best ? "on" : ""} />)}
                </span>
                <small className="font-display">{g.name}</small>
              </span>
            </button>
          );
        })}
      </div>

      <div className="kd-foot"><HoldToGo onGo={onLeave} /></div>
    </section>
  );
}

/* 遊戲入口的圖 */
function TileArt({ id }: { id: GameId }) {
  if (id === "build") return (
    <span className="kd-art">
      <House w={60} wall="#ffe59a" roof="#f98a3a" face smoke={false} />
      <span className="kd-art-badge" style={{ color: "#b8740a" }}><Hammer weight="duotone" /></span>
    </span>
  );
  if (id === "big") return (
    <span className="kd-art kd-art-row">
      <House w={50} wall="#b8e2fb" roof="#3f8fd8" face smoke={false} bush={false} />
      <House w={28} wall="#ffc6da" roof="#e9524a" face smoke={false} bush={false} />
    </span>
  );
  if (id === "count") return (
    <span className="kd-art kd-art-num num" aria-hidden="true">
      <b style={{ background: "#f2735a" }}>1</b><b style={{ background: "#3f9ee0" }}>2</b><b style={{ background: "#8f6fd8" }}>3</b>
    </span>
  );
  if (id === "who") return <span className="kd-art" style={{ color: "#e9524a" }}><FireTruck weight="duotone" className="kd-art-ico" /></span>;
  if (id === "memory") return (
    <span className="kd-art kd-art-cards" aria-hidden="true">
      <i className="back" /><i className="front"><HouseIcon weight="duotone" /></i>
    </span>
  );
  return (
    <span className="kd-art">
      <House w={58} wall="#c6efc0" roof="#a0623c" smoke={false} bush={false} />
      <span className="kd-art-crack"><Crack size={22} /></span>
      <span className="kd-art-badge" style={{ color: "#0c666c" }}><MagnifyingGlass weight="duotone" /></span>
    </span>
  );
}

/* 前往學齡版：要按住約 1.3 秒（看得到進度條慢慢填滿），放開就取消；鍵盤按 Enter 直接前往 */
function HoldToGo({ onGo }: { onGo: () => void }) {
  const [hold, setHold] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const start = (e: React.PointerEvent) => {
    e.preventDefault();
    setHold(true);
    clearTimeout(t.current);
    t.current = setTimeout(onGo, 1300);
  };
  const end = () => { clearTimeout(t.current); t.current = undefined; setHold(false); };
  return (
    <button type="button" className={`kd-adult ${hold ? "hold" : ""}`} aria-label="按住一秒，前往學齡版"
      onPointerDown={start} onPointerUp={end} onPointerLeave={end} onPointerCancel={end}
      onContextMenu={(e) => e.preventDefault()} onKeyDown={(e) => { if (e.key === "Enter") onGo(); }}>
      <i aria-hidden="true" />
      <span><Backpack weight="duotone" className="kd-adult-ico" /><b className="font-display">學齡版</b><small>哥哥姊姊玩的・按住前往</small></span>
    </button>
  );
}
