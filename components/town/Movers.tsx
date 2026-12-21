/* 小鎮上會動的東西：沿著路開的車和機車、走來走去的路人、公車站上甩尾巴的貓、飛過的鳥、池塘的鴨子。
   用 SVG 的 animateMotion（不用 JS 每格算位置），疊在地圖上單獨一層（will-change），不會讓底下有手繪濾鏡的大圖每格重畫。
   still＝使用者設定「減少動態」：車和鳥不出現，路人、貓、鴨子停在原地。 */
const K = "#1b1b1b", W = "#ffffff", BL = "#bfe4f7";

export const ROADS = [
  "M-20 240 C 90 200, 160 300, 250 270 S 380 220, 410 240",
  "M-20 580 C 100 550, 260 630, 410 580",
  "M180 -10 C 165 140, 195 240, 175 410 S 185 740, 175 870",
];

/* 從上面看的車：車頭朝右（+x），前後各一片擋風玻璃 */
const Car = ({ c, long = false }: { c: string; long?: boolean }) => {
  const L = long ? 34 : 21;
  return (
    <g>
      <rect x={-L / 2} y="-6.5" width={L} height="13" rx="4" fill={c} stroke={K} strokeWidth="2" />
      <rect x={L / 2 - 8} y="-4.8" width="5" height="9.6" rx="1.6" fill={BL} stroke={K} strokeWidth="1.4" />
      <rect x={-L / 2 + 2.5} y="-4.8" width="3.5" height="9.6" rx="1.2" fill={BL} stroke={K} strokeWidth="1.4" />
      {long && [0, 1, 2].map((i) => <rect key={i} x={-L / 2 + 8 + i * 6} y="-4" width="4" height="8" rx="1" fill={W} stroke={K} strokeWidth="1" />)}
    </g>
  );
};
/* 機車：細細的車身＋騎士的安全帽 */
const Scooter = ({ c, helmet }: { c: string; helmet: string }) => (
  <g>
    <rect x="-8" y="-2.6" width="16" height="5.2" rx="2.6" fill={c} stroke={K} strokeWidth="1.6" />
    <path d="M7 -4v8" stroke={K} strokeWidth="1.6" />
    <circle cx="-1" cy="0" r="3.6" fill={helmet} stroke={K} strokeWidth="1.6" />
  </g>
);

/* 沿著路開：rev 是反方向；lane 往行進方向的右邊靠（台灣靠右開） */
const Drive = ({ road, dur, begin, rev = false, children }: { road: number; dur: number; begin: number; rev?: boolean; children: React.ReactNode }) => (
  <g>
    <g transform="translate(0 8)">{children}</g>
    <animateMotion path={ROADS[road]} dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" rotate={rev ? "auto-reverse" : "auto"}
      keyPoints={rev ? "1;0" : "0;1"} keyTimes="0;1" calcMode="linear" />
  </g>
);

/* 路人（側面）：still 時就站著 */
const Person = ({ shirt, hair, still }: { shirt: string; hair: string; still: boolean }) => (
  <g stroke={K} strokeLinecap="round" strokeLinejoin="round">
    <path d="M-2 -5l-1.5 5M2 -5l1.5 5" strokeWidth="2">
      {!still && <animate attributeName="d" values="M-2 -5l-1.5 5M2 -5l1.5 5;M-2 -5l1.5 5M2 -5l-1.5 5;M-2 -5l-1.5 5M2 -5l1.5 5" dur=".6s" repeatCount="indefinite" />}
    </path>
    <rect x="-4" y="-13.5" width="8" height="9.5" rx="2.5" fill={shirt} strokeWidth="1.8" />
    <circle cx="0" cy="-17.5" r="4" fill="#ffd9b3" strokeWidth="1.8" />
    <path d="M-4 -18.5q0-5 4.5-4.6q3 .3 3.6 2.8z" fill={hair} strokeWidth="1.4" />
    <ellipse cx="0" cy="0.5" rx="5" ry="1.5" fill="rgba(27,27,27,.15)" stroke="none" />
  </g>
);
/* 走過來走過去：translate 來回，走到頭轉身 */
const Walk = ({ x, y, dx, dur, begin = 0, still, children }: { x: number; y: number; dx: number; dur: number; begin?: number; still: boolean; children: React.ReactNode }) => (
  <g transform={`translate(${x} ${y})`}>
    <g>
      <g>
        {children}
        {!still && <animateTransform attributeName="transform" type="scale" values="1 1;-1 1" keyTimes="0;.5" calcMode="discrete" dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" />}
      </g>
      {!still && <animateTransform attributeName="transform" type="translate" values={`0 0;${dx} 0;0 0`} keyTimes="0;.5;1" dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" />}
    </g>
  </g>
);

const Bird = ({ still }: { still: boolean }) => (
  <path d="M-7 0q3.5-5 7 0q3.5-5 7 0" fill="none" stroke={K} strokeWidth="2" strokeLinecap="round">
    {!still && <animate attributeName="d" values="M-7 0q3.5-5 7 0q3.5-5 7 0;M-7 -3q3.5 2 7 3q3.5-1 7-3;M-7 0q3.5-5 7 0q3.5-5 7 0" dur=".5s" repeatCount="indefinite" />}
  </path>
);

const Duck = () => (
  <g stroke={K} strokeWidth="1.6" strokeLinejoin="round">
    <path d="M-7 0q0-6 7-6q2-5 6-3q2 1 1 4l3 1-3 1.5q-1 3-7 3h-6q-2 0-1-1z" fill={W} />
    <path d="M7 -4.5l3.5 1-3.5 1.5z" fill="#ff9f2e" strokeWidth="1.2" />
    <circle cx="4.6" cy="-6" r=".9" fill={K} stroke="none" />
    <path d="M-3 -2q3 2 6 0" fill="none" strokeWidth="1.3" />
  </g>
);

/* 貓：坐在公車站的雨棚上，尾巴慢慢甩 */
const Cat = ({ still }: { still: boolean }) => (
  <g stroke={K} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
    <path d="M5 -2q8 -1 7-10" fill="none" strokeWidth="2.6">
      {!still && <animateTransform attributeName="transform" type="rotate" values="0 5 -2;-25 5 -2;0 5 -2" dur="2.4s" repeatCount="indefinite" />}
    </path>
    <path d="M-7 0q-1-9 5-11q6 0 7 6q1 5-1 5z" fill="#f0a35c" />
    <path d="M-6 -11l-1-6 4 3M1 -12l2-5 1 5" fill="#f0a35c" />
    <path d="M-7 -12q4-4 9 0q1 5-4 6q-5 0-5-6z" fill="#f0a35c" />
    <circle cx="-4.5" cy="-11" r=".8" fill={K} stroke="none" /><circle cx="-0.5" cy="-11" r=".8" fill={K} stroke="none" />
    <path d="M-3 -5v3M1 -5v3" strokeWidth="1.2" />
  </g>
);

export function Movers({ still }: { still: boolean }) {
  return (
    <svg viewBox="0 0 358 860" className="pointer-events-none absolute inset-0 h-full w-full" style={{ willChange: "transform" }} aria-hidden>
      {/* 鴨子在池塘裡慢慢游一圈 */}
      <g transform="translate(296 818)">
        <g>
          <g><Duck />{!still && <animateTransform attributeName="transform" type="scale" values="1 1;-1 1" keyTimes="0;.5" calcMode="discrete" dur="18s" repeatCount="indefinite" />}</g>
          {!still && <animateTransform attributeName="transform" type="translate" values="0 0;30 -6;0 0" keyTimes="0;.5;1" dur="18s" repeatCount="indefinite" />}
        </g>
      </g>
      <g transform="translate(334 824)">
        <g>
          <g transform="scale(.8)"><g><Duck />{!still && <animateTransform attributeName="transform" type="scale" values="-1 1;1 1" keyTimes="0;.5" calcMode="discrete" dur="14s" repeatCount="indefinite" />}</g></g>
          {!still && <animateTransform attributeName="transform" type="translate" values="0 0;-22 2;0 0" keyTimes="0;.5;1" dur="14s" repeatCount="indefinite" />}
        </g>
      </g>

      <g data-spot="cat" transform="translate(320 527)"><Cat still={still} /></g>

      {/* 路人 */}
      <Walk x={28} y={612} dx={86} dur={16} still={still}><Person shirt="#ff7a59" hair="#3b2a20" still={still} /></Walk>
      <Walk x={204} y={768} dx={52} dur={11} begin={-4} still={still}><Person shirt="#7556c8" hair="#1b1b1b" still={still} /></Walk>
      <Walk x={46} y={200} dx={70} dur={14} begin={-9} still={still}><Person shirt="#5bb549" hair="#8a5a2b" still={still} /></Walk>

      {!still && (
        <>
          <Drive road={0} dur={26} begin={0}><Car c="#1689c7" /></Drive>
          <Drive road={0} dur={31} begin={-14} rev><Car c="#ff7a59" /></Drive>
          <Drive road={1} dur={36} begin={-6}><Car c="#ffc531" long /></Drive>
          <Drive road={1} dur={19} begin={-3} rev><Scooter c="#5bb549" helmet="#ffffff" /></Drive>
          <Drive road={2} dur={34} begin={-20}><Car c="#ffffff" /></Drive>
          <Drive road={2} dur={25} begin={-8} rev><Scooter c="#ff7a59" helmet="#ffc531" /></Drive>
          {/* 鳥：三隻排成一小隊飛過去 */}
          <g>
            <Bird still={false} /><g transform="translate(-14 7)"><Bird still={false} /></g><g transform="translate(-26 -2) scale(.85)"><Bird still={false} /></g>
            <animateMotion path="M-40 150 C 90 90, 220 170, 420 70" dur="21s" begin="-6s" repeatCount="indefinite" />
          </g>
        </>
      )}
    </svg>
  );
}
