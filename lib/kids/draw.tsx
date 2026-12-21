"use client";
/* 幼兒園版的圖（遊戲內容本身）：房子、窗戶、有招牌的建築、裂縫、禮物、數量點點。
   房子照舊版 houseSVG() 的比例與構圖重畫成 React；牆與屋頂顏色從 content.ts 的 WALLS／ROOFS 來，名稱要跟顏色一致。 */
import { useId, type CSSProperties } from "react";
import type { Bld, HouseProps } from "./games";
import type { WinStyle } from "./content";
import { shade } from "./util";

export const INK = "#3d3a40";

/* SVG 的 id 只能用英數字（url(#id) 參照漸層與裁切） */
function useSvgId() { return "k" + useId().replace(/[^a-zA-Z0-9]/g, ""); }

function WinDefs({ id }: { id: string }) {
  return (
    <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#e8f8ff" /><stop offset="1" stopColor="#8fcdf3" />
    </linearGradient>
  );
}
/* 一扇窗：sq 方形（有窗簾）、round 圓形、arch 拱形（有花台）。lit 時玻璃變黃、旁邊出現數到的數字 */
function Win({ x, y, ws, id, lit, n }: { x: number; y: number; ws?: WinStyle; id: string; lit?: boolean; n?: number }) {
  const st = { stroke: INK, strokeWidth: 2.5 };
  const gl = lit ? "#ffd23f" : `url(#${id}g)`;
  const shine = <path d={`M${x + 5} ${y + 16} L${x + 15} ${y + 5}`} stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".75" />;
  const badge = lit && n ? (
    <g className="kd-winn">
      <circle cx={x + 27} cy={y - 1} r="11" fill="#f2735a" stroke="#fff" strokeWidth="3" />
      <text x={x + 27} y={y + 4} textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff" className="num">{n}</text>
    </g>
  ) : null;
  const cls = `kd-win${lit ? " lit" : ""}`;
  if (ws === "round") return (
    <g className={cls}>
      <circle cx={x + 13} cy={y + 13} r="15" fill="#fff" {...st} /><circle cx={x + 13} cy={y + 13} r="11" fill={gl} />
      <path d={`M${x + 13} ${y + 2} V${y + 24} M${x + 2} ${y + 13} H${x + 24}`} stroke="#fff" strokeWidth="2.5" />{shine}{badge}
    </g>
  );
  if (ws === "arch") return (
    <g className={cls}>
      <path d={`M${x - 2} ${y + 27} V${y + 11} A15 13 0 0 1 ${x + 28} ${y + 11} V${y + 27} Z`} fill="#fff" {...st} />
      <path d={`M${x + 2} ${y + 25} V${y + 12} A11 10 0 0 1 ${x + 24} ${y + 12} V${y + 25} Z`} fill={gl} />
      <path d={`M${x + 13} ${y + 3} V${y + 25}`} stroke="#fff" strokeWidth="2.5" />{shine}
      <rect x={x - 4} y={y + 25} width="34" height="8" rx="3" fill="#c97b4a" {...st} />
      <circle cx={x + 3} cy={y + 24} r="3.5" fill="#ff5d8f" /><circle cx={x + 13} cy={y + 23} r="3.5" fill="#ffd23f" /><circle cx={x + 23} cy={y + 24} r="3.5" fill="#ff5d8f" />{badge}
    </g>
  );
  return (
    <g className={cls}>
      <rect x={x - 2} y={y - 2} width="30" height="30" rx="5" fill="#fff" {...st} />
      <rect x={x + 2} y={y + 2} width="22" height="22" rx="2" fill={gl} />
      <path d={`M${x + 13} ${y + 2} V${y + 24} M${x + 2} ${y + 13} H${x + 24}`} stroke="#fff" strokeWidth="2.5" />{shine}
      <path d={`M${x + 2} ${y + 2} H${x + 10} Q${x + 4} ${y + 8} ${x + 2} ${y + 16} Z M${x + 24} ${y + 2} H${x + 16} Q${x + 22} ${y + 8} ${x + 24} ${y + 16} Z`} fill="#ff9ec2" opacity=".85" />{badge}
    </g>
  );
}

/* 窗戶樣式的小圖（蓋房子選窗戶用） */
export function WinIcon({ ws, className = "" }: { ws: WinStyle; className?: string }) {
  const id = useSvgId();
  return <svg viewBox="-6 -5 38 41" className={className} aria-hidden="true"><defs><WinDefs id={id} /></defs><Win x={0} y={0} ws={ws} id={id} /></svg>;
}

/* 一間房子：cols 每層幾扇窗、n 窗戶總數、floors 樓層、face 笑臉、bush 樹叢、smoke 煙囪冒煙、lit 已經數到第幾扇窗 */
export function House({ cols = 2, n, floors = 1, w = 150, wall = "#ffe59a", roof = "#e9524a", door = "#b5653a", ws = "sq", face, bush = true, smoke = true, lit = 0, className = "" }:
  HouseProps & { lit?: number; className?: string }) {
  const id = useSvgId();
  const N = n != null ? n : floors * cols;
  const F = Math.max(floors, Math.ceil(N / cols) || 1);
  const W = cols * 40 + 20, fh = 44, gh = 60, bodyH = F * fh + gh, roofH = 54, X = 22;
  const vbW = W + X * 2, base = roofH + bodyH, vbH = base + 12;
  const st = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const };
  const tri = `M${X - 12} ${roofH + 5} L${vbW / 2} 4 L${X + W + 12} ${roofH + 5} Z`;
  const cx = X + W * 0.68;
  const lines: number[] = [];
  for (let yy = roofH + 14; yy < base - 4; yy += 14) lines.push(yy);
  const shingles: string[] = [];
  for (let ry = 22; ry < roofH + 4; ry += 11) { let d = `M${X - 14} ${ry}`; for (let xx = X - 14; xx < X + W + 14; xx += 12) d += " q6 7 12 0"; shingles.push(d); }
  const wins = Array.from({ length: N }, (_, i) => {
    const r = Math.floor(i / cols), inRow = Math.min(cols, N - r * cols), c = i % cols, off = (cols - inRow) * 20;
    return { x: X + 10 + off + c * 40 + 7, y: roofH + 12 + r * fh };
  });
  const dx = X + W / 2 - 16, dy = base - 50, fy = dy - 12, mx = X + W / 2;
  return (
    <svg className={`kd-house ${className}`} viewBox={`0 0 ${vbW} ${vbH}`} style={{ width: typeof w === "number" ? `${w}px` : w }} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={shade(wall, 0.35)} /><stop offset="1" stopColor={shade(wall, -0.06)} /></linearGradient>
        <linearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={shade(roof, 0.22)} /><stop offset="1" stopColor={shade(roof, -0.12)} /></linearGradient>
        <linearGradient id={`${id}d`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={shade(door, 0.15)} /><stop offset="1" stopColor={shade(door, -0.18)} /></linearGradient>
        <clipPath id={`${id}c`}><path d={tri} /></clipPath>
        <WinDefs id={id} />
      </defs>
      <ellipse cx={vbW / 2} cy={base + 3} rx={W / 2 + 18} ry="7" fill="rgba(40,60,40,.16)" />
      {smoke && <g className="kd-smoke"><circle cx={cx + 7} cy="2" r="6" /><circle cx={cx + 11} cy="-8" r="8" /><circle cx={cx + 5} cy="-20" r="10" /></g>}
      <rect x={cx} y="8" width="16" height={roofH - 4} rx="2" fill="#c98b6b" {...st} />
      <rect x={cx - 3} y="5" width="22" height="7" rx="3" fill="#a86b4f" {...st} />
      <rect x={X} y={roofH} width={W} height={bodyH} rx="6" fill={`url(#${id}w)`} {...st} />
      {lines.map((yy) => <path key={yy} d={`M${X + 4} ${yy} H${X + W - 4}`} stroke={shade(wall, -0.12)} strokeWidth="1.2" opacity=".55" />)}
      <path d={tri} fill={`url(#${id}r)`} />
      <g clipPath={`url(#${id}c)`} fill="none" stroke={shade(roof, -0.25)} strokeWidth="2" opacity=".55">{shingles.map((d, i) => <path key={i} d={d} />)}</g>
      <path d={tri} fill="none" {...st} />
      <path d={`M${X - 14} ${roofH + 5} H${X + W + 14}`} stroke={INK} strokeWidth="5" strokeLinecap="round" />
      {wins.map((p, i) => <Win key={i} x={p.x} y={p.y} ws={ws} id={id} lit={i < lit} n={i + 1} />)}
      <rect x={dx - 5} y={base - 6} width="42" height="7" rx="3" fill="#cfc6c0" {...st} />
      <path d={`M${dx} ${base - 5} V${dy + 14} A16 14 0 0 1 ${dx + 32} ${dy + 14} V${base - 5} Z`} fill={`url(#${id}d)`} {...st} />
      <circle cx={dx + 16} cy={dy + 15} r="5" fill="#ffe7a0" stroke={INK} strokeWidth="2" />
      <circle cx={dx + 25} cy={dy + 30} r="2.8" fill="#ffd23f" stroke={INK} strokeWidth="1.5" />
      {face && (
        <>
          <ellipse cx={X + 18} cy={fy} rx="8" ry="4.5" fill="#ff8fb1" opacity=".6" />
          <ellipse cx={X + W - 18} cy={fy} rx="8" ry="4.5" fill="#ff8fb1" opacity=".6" />
          <path d={`M${mx - 8} ${fy - 3} Q${mx} ${fy + 5} ${mx + 8} ${fy - 3}`} fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {bush && (
        <>
          <g {...st}>
            <circle cx={X - 6} cy={base - 8} r="11" fill="#4fb866" /><circle cx={X + 8} cy={base - 4} r="9" fill="#74cf86" />
            <circle cx={X + W + 6} cy={base - 8} r="11" fill="#4fb866" /><circle cx={X + W - 8} cy={base - 4} r="9" fill="#74cf86" />
          </g>
          <circle cx={X - 8} cy={base - 12} r="2.5" fill="#ff5d8f" /><circle cx={X + W + 9} cy={base - 13} r="2.5" fill="#ffd23f" />
        </>
      )}
    </svg>
  );
}

/* 有招牌的建築（去哪裡上班）：招牌是建築的用途（醫院、學校…） */
export function Building({ sign, roof, wall }: Bld) {
  const style = { "--rc": roof, "--rc2": shade(roof, -0.15), "--wc": shade(wall, 0.2), "--wc2": shade(wall, -0.05) } as CSSProperties;
  return (
    <span className="kd-bld" style={style}>
      <span className="kd-bld-roof" />
      <span className="kd-bld-body">
        <span className="kd-bld-sign kd-emoji">{sign}</span>
        <span className="kd-bld-w l" /><span className="kd-bld-w r" /><span className="kd-bld-door" />
      </span>
    </span>
  );
}

/* 牆上的裂縫（找找哪裡壞掉） */
export function Crack({ size = 46 }: { size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true">
      <path d="M21 2 L14 12 L23 19 L12 29 L19 38" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* 數量點點：五個一排（數一數的答案按鈕） */
export function CountDots({ v }: { v: number }) {
  const rows = v > 5 ? [5, v - 5] : [v];
  return (
    <span className="kd-dotrows" aria-hidden="true">
      {rows.map((n, r) => <span key={r}>{Array.from({ length: n }, (_, i) => <i key={i} />)}</span>)}
    </span>
  );
}

/* 禮物盒（完成一輪的獎品） */
export function GiftBox({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <ellipse cx="60" cy="110" rx="40" ry="6" fill="rgba(120,40,60,.18)" />
      <rect x="18" y="50" width="84" height="58" rx="10" fill="#ff8fb1" stroke={INK} strokeWidth="4" />
      <rect x="18" y="50" width="84" height="14" fill="#ff6f9c" />
      <rect x="12" y="38" width="96" height="22" rx="8" fill="#ffa8c5" stroke={INK} strokeWidth="4" />
      <rect x="52" y="38" width="16" height="70" fill="#ffd23f" stroke={INK} strokeWidth="4" />
      <path d="M60 38 C44 14 22 22 32 34 C38 40 52 39 60 38 Z" fill="#ffd23f" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M60 38 C76 14 98 22 88 34 C82 40 68 39 60 38 Z" fill="#ffd23f" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <circle cx="60" cy="37" r="7" fill="#ffc300" stroke={INK} strokeWidth="4" />
      <circle cx="30" cy="80" r="4" fill="#fff" opacity=".7" /><circle cx="88" cy="92" r="3" fill="#fff" opacity=".7" /><circle cx="84" cy="70" r="2.5" fill="#fff" opacity=".7" />
    </svg>
  );
}
