/* 城市規劃的 11 種格子（住宅、公園、捷運、學校、商店、醫院、工廠、垃圾場、高速公路、河流、山地）：
   跟小鎮房子同一套畫法——墨線外框、白牆右邊淡藍陰影、圓角；大一點（≥ 24px）才套手繪抖動濾鏡，小圖抖了會看不清楚。 */
const K = "#1b1b1b", W = "#ffffff", WS = "#dcebf3", BL = "#bfe4f7";
const Y = "#ffc531", C = "#ff7a59", CS = "#e35d3d", B = "#1689c7", G = "#5bb549", GS = "#3f9433", S = "#c9d3d9", P = "#7556c8";

const ART: Record<string, React.ReactNode> = {
  home: (
    <>
      <path d="M9 18h22v16H9z" fill={W} strokeWidth="2.6" />
      <path d="M26 19.5h3.5v13H26z" fill={WS} stroke="none" />
      <path d="M5 19.5 20 7l15 12.5z" fill={C} strokeWidth="2.6" />
      <path d="M20 9.5 32 19H20z" fill={CS} stroke="none" opacity=".5" />
      <path d="M17 34v-8h6v8" fill={B} strokeWidth="2.2" />
      <path d="M4 34h32" strokeWidth="2.6" />
    </>
  ),
  park: (
    <>
      <ellipse cx="20" cy="34" rx="15" ry="3" fill="rgba(27,27,27,.15)" stroke="none" />
      <path d="M18.5 24h3v10h-3z" fill="#b97a45" strokeWidth="2" />
      <path d="M8 19q-2-8 5-9q1-6 7-6q6 0 7 6q7 1 5 9q-1 6-7 6H15q-7 0-7-6z" fill="#6cc152" strokeWidth="2.6" />
      <path d="M22 22q7 0 9-6q2 6-4 8h-5z" fill="#46a03a" stroke="none" />
      <path d="M12 13q1-3 4-3" stroke={W} strokeWidth="2" fill="none" />
      <path d="M4 31h9M5 31v3M12 31v3" strokeWidth="2" />
      <path d="M28 31h8M29 31v3M35 31v3" strokeWidth="2" />
    </>
  ),
  mrt: (
    <>
      <rect x="9" y="5" width="22" height="25" rx="6" fill={B} strokeWidth="2.6" />
      <rect x="12.5" y="9" width="15" height="9" rx="2" fill={BL} strokeWidth="2" />
      <path d="M14 16l5-5" stroke={W} strokeWidth="1.8" />
      <circle cx="14.5" cy="24" r="2" fill={Y} strokeWidth="1.6" /><circle cx="25.5" cy="24" r="2" fill={Y} strokeWidth="1.6" />
      <path d="M13 30l-4 5M27 30l4 5M8 35h24" strokeWidth="2.4" />
    </>
  ),
  school: (
    <>
      <path d="M20 4v7" strokeWidth="2" />
      <path d="M20 4h7l-2 2 2 2h-7z" fill={C} strokeWidth="1.6" />
      <path d="M6 18h28v16H6z" fill={W} strokeWidth="2.6" />
      <path d="M29 19.5h3.5v13H29z" fill={WS} stroke="none" />
      <path d="M4 19 20 10l16 9z" fill={Y} strokeWidth="2.6" />
      <circle cx="20" cy="16" r="2.6" fill={W} strokeWidth="1.6" />
      <path d="M17 34v-7h6v7" fill={B} strokeWidth="2" />
      <rect x="9" y="22" width="5" height="5" rx="1" fill={BL} strokeWidth="1.6" /><rect x="26" y="22" width="5" height="5" rx="1" fill={BL} strokeWidth="1.6" />
      <path d="M3 34h34" strokeWidth="2.6" />
    </>
  ),
  shop: (
    <>
      <path d="M7 17h26v17H7z" fill={W} strokeWidth="2.6" />
      <path d="M28.5 18.5h3v14h-3z" fill={WS} stroke="none" />
      <path d="M6 8h28l3 9H3z" fill={W} strokeWidth="2.4" />
      {[0, 2, 4].map((i) => <path key={i} d={`M${8 + i * 5.3} 8h5.3l.8 9h-6.6z`} fill={P} stroke="none" />)}
      <path d="M3 17q2.8 3 5.6 0q2.8 3 5.6 0q2.8 3 5.6 0q2.8 3 5.6 0q2.8 3 5.6 0q2.8 3 5.6 0" fill={W} strokeWidth="2" />
      <path d="M6 8h28" strokeWidth="2.4" />
      <rect x="20" y="22" width="10" height="8" rx="1.5" fill={BL} strokeWidth="1.8" />
      <path d="M10 34v-11h7v11" fill={Y} strokeWidth="2" />
      <path d="M4 34h32" strokeWidth="2.6" />
    </>
  ),
  hospital: (
    <>
      <path d="M8 10h24v24H8z" fill={W} strokeWidth="2.6" />
      <path d="M27.5 11.5h3v21h-3z" fill={WS} stroke="none" />
      <rect x="14" y="4" width="12" height="11" rx="2.5" fill={W} strokeWidth="2.4" />
      <path d="M20 6.5v6M17 9.5h6" stroke="#1d9c8f" strokeWidth="3" />
      <rect x="11" y="19" width="5" height="5" rx="1" fill={BL} strokeWidth="1.6" /><rect x="24" y="19" width="5" height="5" rx="1" fill={BL} strokeWidth="1.6" />
      <path d="M16 34v-6h8v6" fill={BL} strokeWidth="2" />
      <path d="M20 28v6" strokeWidth="1.4" />
      <path d="M4 34h32" strokeWidth="2.6" />
    </>
  ),
  factory: (
    <>
      <path d="M27 6q3-3 6 0q3 0 3 3" fill="none" stroke="#8a969d" strokeWidth="2.2" />
      <path d="M25 22V8h5v14" fill={S} strokeWidth="2.4" />
      <path d="M5 34V20l7-5v5l7-5v5l7-5v19z" fill={W} strokeWidth="2.6" />
      <path d="M26 15h9v19h-9z" fill={S} strokeWidth="2.6" />
      <rect x="8" y="25" width="5" height="4" rx="1" fill={Y} strokeWidth="1.6" /><rect x="16" y="25" width="5" height="4" rx="1" fill={Y} strokeWidth="1.6" />
      <path d="M3 34h34" strokeWidth="2.6" />
    </>
  ),
  dump: (
    <>
      <path d="M10 14h20l-2 20H12z" fill="#8a969d" strokeWidth="2.6" />
      <path d="M8 10h24v4H8zM16 10V7h8v3" fill="#a9b6be" strokeWidth="2.4" />
      <path d="M15 18v12M20 18v12M25 18v12" stroke="#5e6a71" strokeWidth="2" />
      <path d="M3 30q0-4 4-4q3 0 3 4z" fill={GS} strokeWidth="2" />
      <path d="M31 31q1-5 5-4q2 1 0 4z" fill={C} strokeWidth="1.8" />
      <path d="M32 7q2-2 3 0q1-2 3 0M4 10q2-2 3 0" fill="none" strokeWidth="1.4" />
    </>
  ),
  highway: (
    <>
      <path d="M8 22v12M32 22v12" strokeWidth="3" />
      <path d="M2 14h36v8H2z" fill={S} strokeWidth="2.6" />
      <path d="M4 18h6M15 18h6M26 18h6" stroke={W} strokeWidth="2" />
      <path d="M2 22h36" strokeWidth="2.6" />
      <rect x="5" y="9" width="8" height="5" rx="2" fill={C} strokeWidth="1.8" />
      <rect x="26" y="9" width="8" height="5" rx="2" fill={B} strokeWidth="1.8" />
      <path d="M2 34h36" strokeWidth="2.4" />
    </>
  ),
  water: (
    <>
      <path d="M3 13q4-4 8.5 0t8.5 0t8.5 0t8.5 0" fill="none" stroke={B} strokeWidth="3" />
      <path d="M3 22q4-4 8.5 0t8.5 0t8.5 0t8.5 0" fill="none" stroke={B} strokeWidth="3" />
      <path d="M3 31q4-4 8.5 0t8.5 0t8.5 0t8.5 0" fill="none" stroke={B} strokeWidth="3" />
    </>
  ),
  mountain: (
    <>
      <path d="M2 34 14 12l8 12 5-7 11 17z" fill="#a8cf86" strokeWidth="2.6" />
      <path d="M14 12l-4 7 3 -1 2 2 3-2z" fill={W} strokeWidth="1.8" />
      <path d="M14 12l8 12 4 10H20z" fill={GS} stroke="none" opacity=".35" />
      <path d="M27 17l-3 4 2-.5 1 1.5 2-1z" fill={W} strokeWidth="1.6" />
    </>
  ),
};

export function CityIcon({ k, size = 32, className = "" }: { k: string; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} className={`shrink-0 overflow-visible ${className}`} aria-hidden>
      <g filter={size >= 24 ? "url(#sk)" : undefined} stroke={K} strokeLinejoin="round" strokeLinecap="round" fill="none">{ART[k] ?? ART.home}</g>
    </svg>
  );
}
