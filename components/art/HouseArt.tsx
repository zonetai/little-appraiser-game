/* 房型小插畫（哪間比較貴、找鄰居用）：跟小鎮建築同一種手繪畫法。
   透天＝窄窄的三層樓＋斜屋頂；電梯大樓＝高樓＋很多窗；無電梯公寓＝四五層、陽台、屋頂水塔。 */
const K = "#1b1b1b", W = "#fff", WS = "#dcebf3", BL = "#cfeaf8";

function Win({ x, y, w = 7, h = 7 }: { x: number; y: number; w?: number; h?: number }) {
  return <g><rect x={x} y={y} width={w} height={h} rx="1" fill={BL} strokeWidth="1.8" /><path d={`M${x + 2} ${y + h - 2}l${w * 0.4} -${h * 0.4}`} stroke={W} strokeWidth="1.4" /></g>;
}

export function HouseArt({ type, className = "" }: { type: string; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <g filter="url(#sk)" stroke={K} strokeLinejoin="round" strokeLinecap="round">
        {type === "透天" ? (
          <>
            <path d="M18 24h28v36H18z" fill={W} strokeWidth="2.6" />
            <path d="M39 25.5h5.5v33H39z" fill={WS} stroke="none" />
            <path d="M14 26 32 8l18 18z" fill="#ff7a59" strokeWidth="2.6" />
            <path d="M32 11 46.5 25.5H32z" fill="#e35d3d" stroke="none" opacity="0.5" />
            <Win x={23} y={30} /><Win x={34} y={30} /><Win x={23} y={41} /><Win x={34} y={41} />
            <path d="M27 60V52q5-4 10 0v8" fill="#1689c7" strokeWidth="2.2" />
          </>
        ) : type === "電梯大樓" ? (
          <>
            <path d="M19 6h26v54H19z" fill={W} strokeWidth="2.6" />
            <path d="M38 7.5h5.5v51H38z" fill={WS} stroke="none" />
            <path d="M17 6h30" strokeWidth="3" />
            {[11, 20, 29, 38].map((y) => <g key={y}><Win x={23} y={y} w={6} h={6} /><Win x={33} y={y} w={6} h={6} /></g>)}
            <path d="M27 60V49h10v11" fill="#ffc531" strokeWidth="2.2" />
            <path d="M32 49v11" strokeWidth="1.4" />
          </>
        ) : (
          <>
            <path d="M40 8h8v7h-8z" fill="#c9d3d9" strokeWidth="2" />
            <path d="M14 15h36v45H14z" fill="#f6ebd9" strokeWidth="2.6" />
            <path d="M43 16.5h5.5v42H43z" fill="#e8d7bc" stroke="none" />
            {[19, 30, 41].map((y) => (
              <g key={y}><Win x={19} y={y} w={8} h={7} /><Win x={35} y={y} w={8} h={7} /><path d={`M17 ${y + 8}h14M33 ${y + 8}h14`} strokeWidth="2" /></g>
            ))}
            <path d="M27 60V51h10v9" fill="#d9442b" strokeWidth="2.2" />
          </>
        )}
        <path d="M6 60h52" strokeWidth="2.8" />
      </g>
    </svg>
  );
}
