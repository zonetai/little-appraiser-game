/* 小鎮的小東西（設計稿 358×860 的座標，直接畫在地圖的 SVG 裡）：公園和遊樂設施、公車站、捷運站入口、
   路燈、住家、便利商店、空地的「Lv.3 解鎖」牌子、節日裝飾。畫法跟建築一樣：墨線外框、白牆右邊一塊淡藍陰影。 */
const K = "#1b1b1b", W = "#ffffff", WS = "#dcebf3", BL = "#bfe4f7";
const Y = "#ffc531", C = "#ff7a59", CS = "#e35d3d", B = "#1689c7", G = "#5bb549", GS = "#3f9433";

/* 樹：蓬蓬的樹冠（右下一塊陰影、左上一道反光）＋樹幹＋地上的影子 */
export const Tree = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 20})`}>
    <ellipse cx="0" cy="21" rx="18" ry="4.5" fill="rgba(27,27,27,.15)" stroke="none" />
    <path d="M-3 6h6v15h-6z" fill="#b97a45" />
    <path d="M-19 2q-3-12 8-14q2-10 12-9q9-1 11 8q11 1 9 11q-1 9-11 9h-20q-10 0-9-5z" fill="#6cc152" />
    <path d="M4 7q10 1 13-8q4 10-6 14h-9z" fill="#46a03a" stroke="none" />
    <path d="M-11-5q2-4 7-4" stroke="#fff" strokeWidth="2.4" fill="none" />
  </g>
);

/* 公園：一塊有矮樹叢圍起來的草地，裡面有溜滑梯、盪鞦韆、長椅 */
export const Park = () => (
  <g>
    <rect x="262" y="404" width="92" height="112" rx="20" fill="#8fd16e" strokeWidth="2.6" />
    <path d="M270 412q8-6 16 0q8-6 16 0q8-6 16 0q8-6 16 0q8-6 12 0" fill="none" stroke={GS} strokeWidth="2.2" />
    {/* 溜滑梯：梯子、平台、斜坡 */}
    <path d="M276 470V434M286 470V434" strokeWidth="2.4" />
    <path d="M276 444h10M276 454h10M276 464h10" strokeWidth="1.8" />
    <path d="M273 434h16v-6h-16z" fill={Y} strokeWidth="2.2" />
    <path d="M289 428l26 38h8l-26-40z" fill={C} strokeWidth="2.4" />
    <path d="M293 431l22 33" stroke={W} strokeWidth="1.8" />
    {/* 盪鞦韆：A 字架、兩個座位 */}
    <path d="M300 508l7-32 5 32M336 508l7-32 5 32M305 476h40" fill="none" strokeWidth="2.6" />
    <path d="M316 476v20M326 476v20M331 476v18M341 476v18" strokeWidth="1.4" />
    <rect x="313" y="495" width="16" height="4" rx="1.5" fill={Y} strokeWidth="1.8" />
    <rect x="328" y="493" width="16" height="4" rx="1.5" fill={C} strokeWidth="1.8" />
    {/* 長椅 */}
    <path d="M268 492h22v5h-22zM270 486h18" fill={"#c08a55"} strokeWidth="2" />
    <path d="M271 497v6M287 497v6" strokeWidth="2" />
  </g>
);

/* 公車站：藍色雨棚、長椅、黃色站牌 */
export const BusStop = () => (
  <g>
    <path d="M300 534v30M340 534v30" strokeWidth="2.6" />
    <rect x="303" y="538" width="34" height="16" rx="2" fill={BL} strokeWidth="2.2" />
    <path d="M306 550l8-8" stroke={W} strokeWidth="2" />
    <path d="M296 534h48l-4-8h-40z" fill={B} strokeWidth="2.6" />
    <path d="M304 560h32" strokeWidth="3" />
    <path d="M352 566v-40" strokeWidth="2.4" />
    <rect x="343" y="512" width="18" height="16" rx="3" fill={Y} strokeWidth="2.2" />
    <rect x="347" y="515.5" width="10" height="6.5" rx="1.5" fill={W} strokeWidth="1.4" />
    <circle cx="349" cy="524" r="1.2" fill={K} stroke="none" /><circle cx="355" cy="524" r="1.2" fill={K} stroke="none" />
  </g>
);

/* 捷運站入口：玻璃雨棚、往下的樓梯、旁邊一根有小火車的站牌（沒有任何公司的標誌） */
export const MrtEntrance = () => (
  <g>
    <path d="M198 244v-24q23-16 46 0v24z" fill={BL} strokeWidth="2.8" />
    <path d="M204 224q17-11 34 0" fill="none" stroke={W} strokeWidth="2.2" />
    <path d="M207 244v-16h28v16z" fill="#36434b" strokeWidth="2.4" />
    <path d="M207 232h28M207 236.5h28M207 241h28" stroke="#7c8b94" strokeWidth="1.6" />
    <rect x="203" y="196" width="36" height="13" rx="3.5" fill={B} strokeWidth="2.4" />
    <text x="221" y="205.8" textAnchor="middle" fontSize="8.6" fontWeight="800" fill={W} stroke="none" style={{ fontFamily: "var(--font-display)" }}>捷運</text>
    <path d="M252 246v-40" strokeWidth="2.4" />
    <circle cx="252" cy="200" r="10" fill={B} strokeWidth="2.4" />
    <rect x="246" y="195" width="12" height="9" rx="2.5" fill={W} strokeWidth="1.4" />
    <path d="M247.5 199h9" stroke={BL} strokeWidth="2" />
    <path d="M248 206l-2 2M256 206l2 2" strokeWidth="1.4" />
  </g>
);

/* 路燈：細桿子＋一顆暖黃色的燈 */
export const Lamp = ({ x, y }: { x: number; y: number }) => (
  <g>
    <ellipse cx={x} cy={y} rx="5" ry="1.8" fill="rgba(27,27,27,.18)" stroke="none" />
    <path d={`M${x} ${y}v-28q0-5 6-5`} fill="none" strokeWidth="2.2" />
    <path d={`M${x + 3} ${y - 33}h8l-1 4h-6z`} fill="#56656e" strokeWidth="1.8" />
    <circle cx={x + 7} cy={y - 27.5} r="2.6" fill={Y} strokeWidth="1.4" />
  </g>
);

/* 住家（小透天）：牆色、屋頂色可以換 */
export const Home = ({ x, y, wall = W, roof = C, roofS = CS, w = 44 }: { x: number; y: number; wall?: string; roof?: string; roofS?: string; w?: number }) => {
  const h = w * 0.72, r = w * 0.42;
  return (
    <g>
      <ellipse cx={x + w / 2} cy={y + 1} rx={w * 0.6} ry="3.5" fill="rgba(27,27,27,.15)" stroke="none" />
      <rect x={x} y={y - h} width={w} height={h} fill={wall} strokeWidth="2.6" />
      <path d={`M${x + w - 7} ${y - h + 1.5}h5.5v${h - 3}h-5.5z`} fill={WS} stroke="none" />
      <path d={`M${x - 5} ${y - h + 1}L${x + w / 2} ${y - h - r}L${x + w + 5} ${y - h + 1}z`} fill={roof} strokeWidth="2.6" />
      <path d={`M${x + w / 2} ${y - h - r + 3}L${x + w + 1} ${y - h}H${x + w / 2}z`} fill={roofS} stroke="none" opacity=".5" />
      <path d={`M${x + w * 0.38} ${y}v-${h * 0.5}h${w * 0.24}v${h * 0.5}`} fill={B} strokeWidth="2.2" />
      <rect x={x + w * 0.1} y={y - h * 0.8} width={w * 0.22} height={w * 0.2} rx="1.5" fill={BL} strokeWidth="1.8" />
      <rect x={x + w * 0.68} y={y - h * 0.8} width={w * 0.22} height={w * 0.2} rx="1.5" fill={BL} strokeWidth="1.8" />
    </g>
  );
};

/* 便利商店：綠橘色條紋招牌、整面玻璃、自動門（不畫任何真實品牌） */
export const Store = () => (
  <g>
    <ellipse cx="229" cy="836" rx="36" ry="4" fill="rgba(27,27,27,.15)" stroke="none" />
    <rect x="198" y="790" width="62" height="45" fill={W} strokeWidth="2.6" />
    <path d="M252 792h6.5v41H252z" fill={WS} stroke="none" />
    <rect x="195" y="774" width="68" height="16" rx="3" fill={G} strokeWidth="2.6" />
    <path d="M196.5 784h65" stroke={C} strokeWidth="4" />
    <text x="229" y="783" textAnchor="middle" fontSize="8" fontWeight="800" fill={W} stroke="none" style={{ fontFamily: "var(--font-num)" }}>24H</text>
    <rect x="203" y="797" width="27" height="24" rx="2" fill={BL} strokeWidth="2.2" />
    <path d="M206 818l9-9M214 818l6-6" stroke={W} strokeWidth="1.8" />
    <path d="M207 821h19" stroke={Y} strokeWidth="3" />
    <rect x="235" y="800" width="20" height="35" fill={BL} strokeWidth="2.2" />
    <path d="M245 800v35" strokeWidth="1.6" />
  </g>
);

/* 空地：一塊翻過的土，插一支「Lv.N 解鎖」的木牌 */
export const Lot = ({ x, y, w, lv }: { x: number; y: number; w: number; lv: number }) => (
  <g>
    <ellipse cx={x + w / 2} cy={y - 6} rx={w / 2 + 2} ry="11" fill="#d9b77c" strokeWidth="2.2" strokeDasharray="5 4" />
    <path d={`M${x + 8} ${y - 8}l4-2M${x + w - 14} ${y - 4}l4 1M${x + w / 2 + 6} ${y - 12}l3-2`} stroke="#a37a3e" strokeWidth="1.8" />
    <path d={`M${x + w / 2} ${y - 4}v-22`} stroke="#8d6238" strokeWidth="3" />
    <rect x={x + w / 2 - 20} y={y - 40} width="40" height="16" rx="3" fill="#f3d9a6" strokeWidth="2.2" />
    <text x={x + w / 2} y={y - 29} textAnchor="middle" fontSize="8.5" fontWeight="800" fill={K} stroke="none" style={{ fontFamily: "var(--font-display)" }}>Lv.{lv} 解鎖</text>
  </g>
);

/* 聖誕樹：三層樹、金色星星、彩球、禮物 */
export const XmasTree = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx="0" cy="0" rx="20" ry="4" fill="rgba(27,27,27,.18)" stroke="none" />
    <path d="M-4 0v-8h8v8z" fill="#b97a45" strokeWidth="2" />
    <path d="M-20-6L0-30L20-6z" fill={G} strokeWidth="2.6" />
    <path d="M-16-22L0-44L16-22z" fill={G} strokeWidth="2.6" />
    <path d="M-12-37L0-56L12-37z" fill={G} strokeWidth="2.6" />
    <path d="M0-30l18 23h-14zM0-44l14 20h-10z" fill={GS} stroke="none" opacity=".55" />
    <path d="M0-63l2.2 4.6 5 .6-3.7 3.4 1 5-4.5-2.5-4.5 2.5 1-5-3.7-3.4 5-.6z" fill={Y} strokeWidth="1.6" />
    {[[-9, -12, C], [7, -15, Y], [-5, -27, B], [6, -31, C], [-2, -44, Y], [11, -9, B]].map(([cx, cy, c], i) => <circle key={i} cx={cx} cy={cy} r="2.4" fill={c as string} strokeWidth="1.3" />)}
    <rect x="9" y="-8" width="11" height="9" rx="1.5" fill={C} strokeWidth="1.8" />
    <path d="M14.5-8v9M9-4h11" stroke={Y} strokeWidth="1.8" />
  </g>
);
