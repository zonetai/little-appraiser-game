/* 小鎮的建築插畫：照估小泰的畫法——墨線外框粗、裡面的線細，白牆右側有一塊淡藍的陰影，
   形狀稍微歪一點、轉角圓一點，再套 SketchDefs 的 #sk 濾鏡讓線條有手繪的抖動。 */
const K = "#1b1b1b";
const W = "#ffffff", WS = "#dcebf3";          // 白牆、白牆的陰影
const B = "#1689c7", BS = "#0f6fa3", BL = "#bfe4f7"; // 藍、深藍、淺藍（玻璃）
const Y = "#ffc531", YS = "#eba613";          // 黃、黃的陰影
const C = "#ff7a59", CS = "#e35d3d";          // 珊瑚、珊瑚陰影
const G = "#5bb549", GS = "#3f9433";          // 綠
const S = "#c9d3d9", SS = "#a9b6be";          // 石頭灰

const Art = ({ vb, children }: { vb: string; children: React.ReactNode }) => (
  <svg viewBox={vb} aria-hidden className="h-auto w-full overflow-visible">
    <g filter="url(#sk)" stroke={K} strokeLinejoin="round" strokeLinecap="round">{children}</g>
  </svg>
);
/* 窗戶：玻璃＋一道反光 */
const Win = ({ x, y, w = 14, h = 16, r = 2.5 }: { x: number; y: number; w?: number; h?: number; r?: number }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx={r} fill={BL} strokeWidth={2.4} />
    <path d={`M${x + 3} ${y + h - 4}l${Math.min(w, h) * 0.45} -${Math.min(w, h) * 0.45}`} stroke={W} strokeWidth={2.2} />
  </g>
);

export const BUILDINGS = {
  /* 銀行：黃色山牆、四根柱子、山牆上一枚硬幣 */
  bank: (
    <Art vb="0 0 104 92">
      <path d="M8 86h88l-3-8H11z" fill={S} strokeWidth={3} />
      <path d="M14 38h76v40H14z" fill={W} strokeWidth={3.2} />
      <path d="M80 40h8.5v36H80z" fill={WS} stroke="none" />
      {[22, 38, 54, 70].map((x) => (
        <g key={x}>
          <path d={`M${x} 43h9v34h-9z`} fill={W} strokeWidth={2.2} />
          <path d={`M${x + 6} 44.5v31`} stroke={WS} strokeWidth={2.6} />
          <path d={`M${x - 1.5} 41h12M${x - 1.5} 77h12`} strokeWidth={2.2} />
        </g>
      ))}
      <path d="M9 39h86l-2-7H11z" fill={Y} strokeWidth={3} />
      <path d="M10 32 52 7.5 94 32z" fill={Y} strokeWidth={3.2} />
      <path d="M52 10 90 31H52z" fill={YS} stroke="none" opacity={0.55} />
      <circle cx="52" cy="23" r="6.5" fill={W} strokeWidth={2.4} />
      <path d="M52 19.5v7M50 21.5h3.4a1.4 1.4 0 0 1 0 2.8h-2.6a1.4 1.4 0 0 0 0 2.8" strokeWidth={1.6} fill="none" />
    </Art>
  ),
  /* 法院：灰石山牆、天秤 */
  court: (
    <Art vb="0 0 104 92">
      <path d="M6 86h92l-3-8H9z" fill={S} strokeWidth={3} />
      <path d="M12 40h80v38H12z" fill={W} strokeWidth={3.2} />
      <path d="M82 42h8.5v34H82z" fill={WS} stroke="none" />
      {[19, 37, 55, 73].map((x) => (
        <g key={x}><path d={`M${x} 44h10v33H${x}z`} fill={W} strokeWidth={2.2} /><path d={`M${x + 7} 45.5v30`} stroke={WS} strokeWidth={2.6} /></g>
      ))}
      <path d="M8 41h88l-2-7H10z" fill={S} strokeWidth={3} />
      <path d="M9 34 52 9l43 25z" fill={S} strokeWidth={3.2} />
      <path d="M52 12 91 33H52z" fill={SS} stroke="none" opacity={0.6} />
      <path d="M52 15v13M44 18h16" strokeWidth={2} />
      <path d="M41 25q3 4 6 0l-3-7zM57 25q3 4 6 0l-3-7z" fill={Y} strokeWidth={1.6} />
    </Art>
  ),
  /* 圖書館：藍屋頂、窗戶裡排滿書 */
  library: (
    <Art vb="0 0 96 88">
      <path d="M13 26h70v56H13z" fill={W} strokeWidth={3.2} />
      <path d="M73 28h8.5v52H73z" fill={WS} stroke="none" />
      <path d="M5 28 48 6l43 22z" fill={B} strokeWidth={3.2} />
      <path d="M48 9 86 27H48z" fill={BS} stroke="none" opacity={0.45} />
      <circle cx="48" cy="19" r="4.5" fill={W} strokeWidth={2} />
      {[[21, 36], [57, 36]].map(([x, y]) => (
        <g key={x}>
          <rect x={x} y={y} width="18" height="20" rx="2.5" fill={W} strokeWidth={2.4} />
          <path d={`M${x + 2} ${y + 9}h14M${x + 2} ${y + 18}h14`} strokeWidth={1.8} />
          {[0, 1, 2, 3].map((i) => <rect key={i} x={x + 2.5 + i * 3.4} y={y + 2.5 + (i % 2)} width="2.6" height={6 - (i % 2)} fill={[C, Y, G, B][i]} strokeWidth={1} />)}
          {[0, 1, 2].map((i) => <rect key={i} x={x + 3 + i * 4.2} y={y + 11.5 + (i % 2)} width="3" height={6 - (i % 2)} fill={[B, C, Y][i]} strokeWidth={1} />)}
        </g>
      ))}
      <path d="M39 82V64q9-8 18 0v18" fill={C} strokeWidth={3} />
      <circle cx="52.5" cy="73" r="1.3" fill={K} stroke="none" />
      <path d="M8 82h80" strokeWidth={3.2} />
    </Art>
  ),
  /* 估小泰事務所：主角建築——藍屋頂、貓頭鷹眼睛招牌、黃門、窗台花盆 */
  office: (
    <Art vb="0 0 132 112">
      <path d="M18 46h96v58H18z" fill={W} strokeWidth={3.5} />
      <path d="M101 48h11v54h-11z" fill={WS} stroke="none" />
      <path d="M7 48 66 9l59 39z" fill={B} strokeWidth={3.5} />
      <path d="M66 12 120 47H66z" fill={BS} stroke="none" opacity={0.45} />
      <path d="M14 48h104" strokeWidth={3.5} />
      {/* 招牌：估小泰的眉毛＋眼睛 */}
      <rect x="40" y="24" width="52" height="20" rx="6" fill={Y} strokeWidth={3} />
      <path d="M48 31q5-5 10-1M74 30q5-4 10 1" stroke={B} strokeWidth={3} />
      <circle cx="56" cy="36" r="4.5" fill={W} strokeWidth={2} /><circle cx="76" cy="36" r="4.5" fill={W} strokeWidth={2} />
      <circle cx="57" cy="36.5" r="1.8" fill={K} stroke="none" /><circle cx="75" cy="36.5" r="1.8" fill={K} stroke="none" />
      <path d="M64 38.5l2 3 2-3z" fill={C} strokeWidth={1.4} />
      {/* 窗戶＋花盆 */}
      {[30, 80].map((x) => (
        <g key={x}>
          <Win x={x} y={56} w={22} h={18} />
          <path d={`M${x + 11} 56v18`} strokeWidth={1.8} />
          <path d={`M${x - 2} 76h26l-2 6H${x}z`} fill={C} strokeWidth={2.2} />
          <path d={`M${x + 4} 76q-1-5 3-6M${x + 11} 76q0-6 3-7M${x + 18} 76q1-5-2-6`} stroke={GS} strokeWidth={2} fill="none" />
        </g>
      ))}
      <path d="M55 104V82q11-9 22 0v22" fill={Y} strokeWidth={3} />
      <path d="M66 80v24" strokeWidth={1.8} />
      <circle cx="62" cy="94" r="1.4" fill={K} stroke="none" /><circle cx="70" cy="94" r="1.4" fill={K} stroke="none" />
      <path d="M6 106h120l-3 5H9z" fill={S} strokeWidth={3} />
    </Art>
  ),
  /* 房仲店：條紋遮雨棚、櫥窗貼著小房子 */
  shop: (
    <Art vb="0 0 96 84">
      <path d="M11 32h74v44H11z" fill={W} strokeWidth={3.2} />
      <path d="M75 34h8.5v40H75z" fill={WS} stroke="none" />
      <path d="M8 14h80l4 16H4z" fill={W} strokeWidth={3} />
      {[0, 2, 4, 6].map((i) => <path key={i} d={`M${12 + i * 10.5} 14h10.5l1.2 16H${10.5 + i * 10.5}z`} fill={C} stroke="none" />)}
      <path d="M4 30q5.5 6 11 0q5.5 6 11 0q5.5 6 11 0q5.5 6 11 0q5.5 6 11 0q5.5 6 11 0q5.5 6 11 0q5.5 6 11 0" fill={W} strokeWidth={2.6} />
      <path d="M8 14h80" strokeWidth={3} />
      <rect x="44" y="42" width="34" height="24" rx="2.5" fill={BL} strokeWidth={2.6} />
      <path d="M53 58v-7l8-6 8 6v7z" fill={W} strokeWidth={1.8} />
      <path d="M59 58v-4h4v4" strokeWidth={1.6} fill="none" />
      <path d="M18 76V44h20v32" fill={B} strokeWidth={3} />
      <circle cx="33" cy="61" r="1.4" fill={W} stroke="none" />
      <path d="M6 78h84" strokeWidth={3.2} />
    </Art>
  ),
  /* 挑戰賽館：拱頂、旗子、三個拱門 */
  arena: (
    <Art vb="0 0 112 90">
      <path d="M56 6v20" strokeWidth={2.6} />
      <path d="M56 6q11-3 20 2q-4 3 0 7q-9-3-20 0z" fill={C} strokeWidth={2.4} />
      <path d="M8 82V52q48-36 96 0v30z" fill={W} strokeWidth={3.4} />
      <path d="M86 40q11 5 18 12v30H86z" fill={WS} stroke="none" />
      <path d="M9 52q47-34 94 0" fill="none" stroke={Y} strokeWidth={9} />
      <path d="M9 47q47-34 94 0M9 57q47-34 94 0" fill="none" strokeWidth={2.2} />
      {[[20, 60], [49, 56], [78, 60]].map(([x, y]) => (
        <path key={x} d={`M${x} 82V${y + 7}q7-9 14 0V82`} fill={B} strokeWidth={2.6} />
      ))}
      {[[24, 40], [44, 32], [68, 32], [88, 40]].map(([x, y]) => <path key={x} d={`m${x} ${y}l1.5 3 3.3.4-2.4 2.3.6 3.3-3-1.6-3 1.6.6-3.3-2.4-2.3 3.3-.4z`} fill={W} strokeWidth={1.2} />)}
      <path d="M4 84h104l-3 5H7z" fill={S} strokeWidth={3} />
    </Art>
  ),
  /* 工地：蓋到一半的大樓、鷹架、黃色吊車、三角錐 */
  site: (
    <Art vb="0 0 92 84">
      <path d="M58 78V10M58 10h30M58 10l10-6v6M80 10v14" strokeWidth={2.6} fill="none" />
      <path d="M58 10h30" stroke={Y} strokeWidth={5} />
      <path d="M58 10h30" strokeWidth={1.4} />
      <path d="M77 24h6v5h-6z" fill={Y} strokeWidth={1.8} />
      <path d="M14 78V32h36v46" fill={W} strokeWidth={3.2} />
      <path d="M42 34h7v44h-7z" fill={WS} stroke="none" />
      <path d="M14 32h36" strokeWidth={3.2} strokeDasharray="5 4" />
      {[42, 56].map((y) => <g key={y}><Win x={19} y={y} w={9} h={9} r={1.5} /><Win x={33} y={y} w={9} h={9} r={1.5} /></g>)}
      <path d="M10 26v52M54 26v52M10 40h44M10 54h44M10 68h44M10 40l44 14M10 54l44 14" stroke={YS} strokeWidth={1.8} fill="none" />
      <path d="M68 78l5-14 5 14z" fill={C} strokeWidth={2.2} />
      <path d="M70 72h6" stroke={W} strokeWidth={2.4} />
      <path d="M4 79h84" strokeWidth={3.2} />
    </Art>
  ),
  /* 計算所：外牆是一台大計算機 */
  calc: (
    <Art vb="0 0 92 84">
      <path d="M12 22h68v56H12z" fill={W} strokeWidth={3.2} />
      <path d="M70 24h8.5v52H70z" fill={WS} stroke="none" />
      <rect x="22" y="6" width="48" height="22" rx="5" fill={G} strokeWidth={3} />
      <rect x="27" y="11" width="38" height="11" rx="2" fill="#e8f6d9" strokeWidth={2} />
      <path d="M56 14.5h5M58.5 12v5M44 16.5h6" strokeWidth={1.6} />
      {[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => (
        <rect key={`${r}${c}`} x={21 + c * 17} y={36 + r * 13} width="12" height="9" rx="2.5" fill={r === 2 && c === 2 ? C : r === 0 ? Y : W} strokeWidth={2} />
      )))}
      <path d="M6 79h80" strokeWidth={3.2} />
    </Art>
  ),
} as const;
export const BLD_W: Record<keyof typeof BUILDINGS, number> = { bank: 104, court: 104, library: 96, office: 132, shop: 96, arena: 112, site: 92, calc: 92 };
