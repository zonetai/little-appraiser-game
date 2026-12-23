/* 現勘的場景：公寓（apt）或透天（house）。has 裡有的東西才畫出來，同一個場景換組合就是一件新委託。
   座標都在 352×394 裡，線索的熱點位置寫在 lib/games/survey.ts。 */
import type { Template } from "@/lib/games/survey";

const K = "#1b1b1b";

/* 雲：跟估小泰貼圖的雲一樣——淡藍、底部深一點的藍 */
function Cloud({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinejoin="round">
      <path d="M9 26q-8 0-7-7q1-6 9-5q1-9 11-9q7 0 10 6q4-5 11-3q8 2 7 9q8-1 9 5q0 4-5 4z" fill="#c4e8fa" stroke={K} strokeWidth={2} />
      <path d="M5 21q22 4 54 0q3 4-4 5H9q-5 0-4-5z" fill="#8fd0f0" />
    </g>
  );
}
function Clouds() {
  return <g><Cloud x={12} y={22} s={0.8} /><Cloud x={250} y={12} s={0.7} /></g>;
}
/* 太陽：一圈短短的光芒 */
function Sun({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={K} strokeLinecap="round">
      <g strokeWidth={2.6}>{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d="M0-24v-6" transform={`rotate(${a})`} />)}</g>
      <circle r="16" fill="#ffc531" strokeWidth={2.6} />
      <path d="M-7-6a9 9 0 0 1 8-5" stroke="#fff" strokeWidth={2.4} fill="none" />
    </g>
  );
}
/* 樹：蓬蓬的樹冠＋陰影＋反光，r 是大概的半徑 */
function Tree({ x, y, r, c = "#6cc152" }: { x: number; y: number; r: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 20})`} stroke={K} strokeWidth={2.4 * 20 / r} strokeLinejoin="round" strokeLinecap="round">
      <path d="M-3 6h6v22h-6z" fill="#b97a45" />
      <path d="M-19 2q-3-12 8-14q2-10 12-9q9-1 11 8q11 1 9 11q-1 9-11 9h-20q-10 0-9-5z" fill={c} />
      <path d="M4 7q10 1 13-8q4 10-6 14h-9z" fill="#46a03a" stroke="none" />
      <path d="M-11-5q2-4 7-4" stroke="#fff" fill="none" />
    </g>
  );
}
function Road({ bike }: { bike: boolean }) {
  return (
    <g>
      <rect x="0" y="342" width="352" height="52" fill="#b9c4cb" stroke={K} strokeWidth={3} />
      <path d="M0 368h352" stroke="#fff" strokeWidth={4} strokeDasharray="18 14" />
      {bike && (
        <g transform="translate(220 350)" stroke={K} strokeWidth={2.4} strokeLinejoin="round">
          <circle cx="8" cy="22" r="7" fill="#fff" /><circle cx="42" cy="22" r="7" fill="#fff" />
          <path d="M8 22l12-12h14l8 12M20 10l-4-7h-5" fill="#ff7a59" />
        </g>
      )}
    </g>
  );
}
function Cat({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={K} strokeWidth={2} strokeLinejoin="round">
      <path d="M0 14q0-10 10-10l2-4 3 4h4l3-4 2 4q8 2 8 10z" fill="#ffc531" />
      <path d="M32 12q8-2 6-10" fill="none" />
      <circle cx="12" cy="9" r="1" fill={K} /><circle cx="20" cy="9" r="1" fill={K} />
    </g>
  );
}

export function Scene({ template, has }: { template: Template; has: Set<string> }) {
  return (
    <svg viewBox="0 0 352 394" className="absolute inset-0 h-full w-full" aria-hidden>
      <rect width="352" height="394" fill="#e3f4fc" />
      <g filter="url(#sk)" strokeLinecap="round">
        <Clouds />
        {template === "apt" ? <Apt has={has} /> : <House has={has} />}
        <Road bike={has.has("bike")} />
      </g>
    </svg>
  );
}

function Apt({ has }: { has: Set<string> }) {
  return (
    <g stroke={K} strokeLinejoin="round">
      {has.has("highway") ? (
        <g strokeWidth={3}>
          <rect x="250" y="104" width="110" height="18" fill="#c9d3d9" />
          <path d="M272 122v80M332 122v80" strokeWidth={6} />
          <rect x="262" y="94" width="26" height="10" rx="2" fill="#ff7a59" strokeWidth={2} />
          <rect x="300" y="96" width="20" height="8" rx="2" fill="#1689c7" strokeWidth={2} />
        </g>
      ) : (
        <Sun x={318} y={70} />
      )}
      <g fill="rgba(27,27,27,.14)" stroke="none"><ellipse cx="176" cy="344" rx="84" ry="6" /><ellipse cx="48" cy="344" rx="44" ry="5" /><ellipse cx="300" cy="344" rx="44" ry="5" /></g>
      {has.has("roof") && (
        <g strokeWidth={3}>
          <path d="M112 92l6-26h116l6 26z" fill="#7fc8ee" />
          <path d="M132 66v26M150 66v26M168 66v26M186 66v26M204 66v26M222 66v26" strokeWidth={1.8} />
        </g>
      )}
      <rect x="104" y="92" width="144" height="250" fill={has.has("paint") ? "#f6e2b3" : "#f6ebd9"} strokeWidth={3} />
      <rect x="228" y="93.5" width="18.5" height="247" fill="#e8d7bc" stroke="none" />
      <path d="M104 152h144M104 212h144M104 272h144" strokeWidth={1.8} strokeDasharray="4 4" />
      <g fill="#cfeaf8" strokeWidth={2.4}>
        {[[118, 106], [190, 106], [118, 166], [190, 166], [118, 226], [190, 226]].map(([x, y]) => (
          <g key={`${x}${y}`}><rect x={x} y={y} width="44" height="30" rx="2" /><path d={`M${x + 30} ${y + 6}l-10 10M${x + 38} ${y + 8}l-5 5`} stroke="#fff" strokeWidth={2.6} /><path d={`M${x - 3} ${y + 32}h50`} strokeWidth={3} /></g>
        ))}
      </g>
      <g strokeWidth={2}><path d="M126 106v30M134 106v30M142 106v30M150 106v30M198 166v30M206 166v30M214 166v30M222 166v30M126 226v30M134 226v30M142 226v30M150 226v30" /></g>
      <g fill="#fff" strokeWidth={2.2}><rect x="240" y="114" width="24" height="16" rx="2" /><rect x="88" y="176" width="24" height="16" rx="2" /></g>
      {has.has("leak") && <path d="M196 214q4 10 0 18q8 6 2 16q-6 6-10-2q-6-8 2-14q-2-10 6-18z" fill="#b9a27a" strokeWidth={1.8} />}
      <rect x="156" y="290" width="40" height="52" fill="#d9442b" strokeWidth={3} />
      <path d="M164 290v52M172 290v52M180 290v52M188 290v52" strokeWidth={1.6} />
      <rect x="150" y="282" width="52" height="8" fill="#1689c7" strokeWidth={2.4} />
      {has.has("mrt") && (
        <g strokeWidth={3}>
          <rect x="8" y="270" width="80" height="72" rx="6" fill="#fff" />
          <path d="M8 290h80" />
          <rect x="22" y="300" width="52" height="42" fill={K} />
          <path d="M28 342l10-34h20l10 34" fill="#9fd3f0" strokeWidth={2} />
          <rect x="30" y="232" width="36" height="30" rx="6" fill="#1689c7" />
          <path d="M38 254v-14l10 9 10-9v14" fill="none" stroke="#fff" />
          <path d="M48 262v8" />
        </g>
      )}
      {has.has("store") && (
        <g strokeWidth={3}>
          <rect x="8" y="268" width="80" height="74" fill="#fff" />
          <rect x="8" y="268" width="80" height="14" fill="#5bb549" />
          <path d="M8 286h80" stroke="#ff7a59" strokeWidth={4} />
          <rect x="20" y="300" width="56" height="42" fill="#d9f0fb" strokeWidth={2.5} />
          <path d="M48 300v42" strokeWidth={2} />
        </g>
      )}
      {has.has("park") && (
        <g strokeWidth={3}>
          <Tree x={290} y={304} r={26} /><Tree x={332} y={320} r={16} c="#7fcb63" />
          <rect x="268" y="326" width="40" height="6" rx="2" fill="#ffc531" strokeWidth={2.2} /><path d="M272 332v10M304 332v10" strokeWidth={2.4} />
        </g>
      )}
      {has.has("school") && (
        <g strokeWidth={3}>
          <rect x="262" y="262" width="84" height="80" fill="#fff" />
          <path d="M256 262h96l-48-22z" fill="#ff7a59" />
          <path d="M304 222v18" /><path d="M304 222h18l-5 5 5 5h-18" fill="#ffc531" strokeWidth={2} />
          <g fill="#d9f0fb" strokeWidth={2.2}><rect x="272" y="276" width="18" height="14" /><rect x="318" y="276" width="18" height="14" /></g>
          <rect x="294" y="304" width="20" height="38" fill="#1689c7" />
        </g>
      )}
      {has.has("cat") && <Cat x={220} y={has.has("roof") ? 50 : 76} />}
    </g>
  );
}

function House({ has }: { has: Set<string> }) {
  return (
    <g stroke={K} strokeLinejoin="round">
      {has.has("river") && (
        <g strokeWidth={2.5}>
          <path d="M0 100q40-14 80 0t80 0v30q-40 14-80 0t-80 0z" fill="#7fc8ee" />
          <path d="M14 112q10-4 20 0M60 120q10-4 20 0" stroke="#fff" />
        </g>
      )}
      {has.has("fields") ? (
        <g strokeWidth={2.5}>
          <path d="M240 150h112v80H240z" fill="#c7e59a" />
          <path d="M252 162v58M268 162v58M284 162v58M300 162v58M316 162v58M332 162v58" stroke="#5bb549" strokeWidth={3} strokeDasharray="6 6" />
        </g>
      ) : (
        <Sun x={318} y={70} />
      )}
      <g fill="rgba(27,27,27,.14)" stroke="none"><ellipse cx="176" cy="344" rx="96" ry="6" /></g>
      {/* 透天：三層樓、斜屋頂 */}
      <path d="M100 74l76-36 76 36z" fill="#d9442b" strokeWidth={3} />
      <rect x="110" y="74" width="132" height="268" fill="#fff" strokeWidth={3} />
      <rect x="222" y="75.5" width="18.5" height="265" fill="#e3eef4" stroke="none" />
      <path d="M110 160h132M110 246h132" strokeWidth={2.5} />
      <g fill="#d9f0fb" strokeWidth={2.4}><rect x="126" y="96" width="40" height="40" /><rect x="186" y="96" width="40" height="40" /><rect x="126" y="182" width="40" height="40" /><rect x="186" y="182" width="40" height="40" /></g>
      <g strokeWidth={2}><path d="M146 96v40M126 116h40M206 182v40M186 202h40" /></g>
      {has.has("leak") && <path d="M200 140q8 6 4 14q10 2 6 12q-8 4-12-4q-8 0-4-10q-4-8 6-12z" fill="#9fa58a" strokeWidth={1.8} />}
      {has.has("shop") ? (
        <g strokeWidth={3}>
          <path d="M104 262h144l-8 18H112z" fill="#ffc531" />
          <path d="M124 262v18M148 262v18M172 262v18M196 262v18M220 262v18" strokeWidth={2} />
          <rect x="122" y="286" width="108" height="56" fill="#9fd3f0" />
          <path d="M176 286v56" strokeWidth={2} />
          <rect x="140" y="250" width="72" height="12" rx="3" fill="#fff" strokeWidth={2.4} />
        </g>
      ) : (
        <g strokeWidth={3}>
          <rect x="122" y="276" width="108" height="66" fill="#c9d3d9" />
          <path d="M122 290h108M122 304h108M122 318h108M122 332h108" strokeWidth={1.6} />
        </g>
      )}
      {has.has("lane") && (
        <g strokeWidth={3}>
          <rect x="0" y="200" width="100" height="142" fill="#f6ebd9" />
          <path d="M40 342V230h20v112" fill="#b9c4cb" strokeWidth={2.5} />
        </g>
      )}
      {has.has("school") && (
        <g strokeWidth={3}>
          <rect x="262" y="262" width="84" height="80" fill="#fff" />
          <path d="M256 262h96l-48-22z" fill="#ff7a59" />
          <path d="M304 222v18" /><path d="M304 222h18l-5 5 5 5h-18" fill="#ffc531" strokeWidth={2} />
          <g fill="#d9f0fb" strokeWidth={2.2}><rect x="272" y="276" width="18" height="14" /><rect x="318" y="276" width="18" height="14" /></g>
          <rect x="294" y="304" width="20" height="38" fill="#1689c7" />
        </g>
      )}
      {!has.has("school") && (
        <Tree x={296} y={311} r={22} />
      )}
      {has.has("cat") && <Cat x={156} y={38} />}
    </g>
  );
}
