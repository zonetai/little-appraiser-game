/* 用 SVG 畫的估小泰：跟小鎮房子同一套畫法（3px 墨線、圓角、手繪抖動濾鏡）。
   畫成一段 SVG 字串，網頁上的 <Owl> 和分享圖都用這一份，長相才會一樣。
   臉照 public/assets/owl.png：白色圓身體、藍綠色往外翹的眉毛羽毛、大圓眼、橘色小嘴、領結、黃腳。 */
import { colorOf, DEFAULT_LOOK, type Look } from "./look";

const K = "#1b1b1b", W = "#ffffff", WS = "#dcebf3", BL = "#bfe4f7";
const Y = "#ffc531", YS = "#eba613", BEAK = "#ff9f2e", C = "#ff7a59";

/* 整隻（含帽子、手上工具的空間）與只有頭（頭像用） */
export const VB_FULL = "-16 -20 152 162";
export const VB_HEAD = "8 -10 104 104";

const feet = `
  <g fill="${Y}" stroke-width="2.4">
    <path d="M34 121q-4 9 1 11q3 1 4-4q1 6 5 5q4-1 2-7q4 5 7 2q3-3-3-8z"/>
    <path d="M86 121q4 9-1 11q-3 1-4-4q-1 6-5 5q-4-1-2-7q-4 5-7 2q-3-3 3-8z"/>
  </g>`;

const body = `
  <path d="M60 15C97 15 108 45 106 76C104 110 86 127 60 127C34 127 16 110 14 76C12 45 23 15 60 15Z" fill="${W}" stroke-width="3.4"/>
  <path d="M96 40C104 56 105 82 98 102C92 114 82 121 72 124C88 112 96 90 96 66Z" fill="${WS}" stroke="none"/>
  <path d="M19 80q-9 12-3 28q5-1 6-6q3 6 8 3q-1-14-11-25z" fill="${W}" stroke-width="2.6"/>
  <path d="M101 80q9 12 3 28q-5-1-6-6q-3 6-8 3q1-14 11-25z" fill="${W}" stroke-width="2.6"/>
  <path d="M27 92l6 2M25 100l6 1M93 92l-6 2M95 100l-6 1" stroke-width="2" fill="none"/>`;

/* 眉毛羽毛：從嘴巴上方往兩邊翹出去，像估小泰的招牌眉毛 */
const brow = (main: string, dark: string) => {
  const one = `<path d="M58 50C52 42 42 38 30 40C24 36 18 30 9 26C17 23 24 24 30 27C28 21 29 15 33 9C36 18 41 24 48 28C53 32 57 39 61 47Z" fill="${main}" stroke-width="2.8"/>
    <path d="M55 45C49 38 41 35 32 35M43 29C39 25 36 20 35 15" stroke="${dark}" stroke-width="2" fill="none"/>`;
  return `<g>${one}</g><g transform="translate(120 0) scale(-1 1)">${one}</g>`;
};

/* 眼睛：大白眼＋黑眼珠＋反光；眼皮平常收起來，眨眼時往下蓋 */
const eyes = (blink: boolean) => `
  <circle cx="42" cy="64" r="16" fill="${W}" stroke-width="3.2"/>
  <circle cx="78" cy="64" r="16" fill="${W}" stroke-width="3.2"/>
  <circle cx="45" cy="65.5" r="8" fill="${K}" stroke="none"/>
  <circle cx="75" cy="65.5" r="8" fill="${K}" stroke="none"/>
  <circle cx="48" cy="62.4" r="2.8" fill="${W}" stroke="none"/>
  <circle cx="77" cy="62.4" r="2.8" fill="${W}" stroke="none"/>
  ${blink ? `<g class="owl-lid"><circle cx="42" cy="64" r="16.6" fill="${W}" stroke-width="3.2"/><circle cx="78" cy="64" r="16.6" fill="${W}" stroke-width="3.2"/><path d="M31 66q11 7 22 0M67 66q11 7 22 0" stroke-width="2.6" fill="none"/></g>` : ""}`;

const beak = `<path d="M54.5 75.5Q60 73 65.5 75.5L60.5 86.5Q59.5 87.5 59 86.5Z" fill="${BEAK}" stroke-width="2.4"/>`;

const bow = (main: string, dark: string) => `
  <path d="M60 101L43 92Q38 101 43 110Z" fill="${main}" stroke-width="2.8"/>
  <path d="M60 101L77 92Q82 101 77 110Z" fill="${main}" stroke-width="2.8"/>
  <path d="M46 97q-2 4 0 8M74 97q2 4 0 8" stroke="${dark}" stroke-width="1.8" fill="none"/>
  <circle cx="60" cy="101" r="5" fill="${main}" stroke-width="2.6"/>
  <circle cx="49" cy="99" r="1.4" fill="${W}" stroke="none"/><circle cx="71" cy="103" r="1.4" fill="${W}" stroke="none"/>`;

const GLASSES = `
  <g fill="none" stroke-width="3.6">
    <circle cx="42" cy="64" r="19.5"/>
    <circle cx="78" cy="64" r="19.5"/>
    <path d="M57 58q3-3 6 0M22.5 60l-6-3M97.5 60l6-3"/>
  </g>
  <path d="M30 56q4-4 9-5M66 56q4-4 9-5" stroke="${W}" stroke-width="2.2" fill="none"/>`;

const HATS: Record<string, string> = {
  hardhat: `
    <path d="M30 30Q30 4 60 3Q90 4 90 30Z" fill="${Y}" stroke-width="3.2"/>
    <path d="M70 6Q88 12 89 29H74Z" fill="${YS}" stroke="none" opacity=".6"/>
    <path d="M60 3V29M50 5Q47 16 47 29M70 5Q73 16 73 29" stroke-width="2.2" fill="none"/>
    <path d="M22 29H98Q102 29 101 33Q100 37 96 37H24Q20 37 19 33Q18 29 22 29Z" fill="${Y}" stroke-width="3"/>`,
  detective: `
    <path d="M34 30Q32 6 60 5Q88 6 86 30Z" fill="#c08a55" stroke-width="3.2"/>
    <path d="M60 5V30" stroke-width="2" fill="none"/>
    <path d="M34 22H86V30H34Z" fill="#7a5230" stroke-width="2.6"/>
    <path d="M40 9l-6-6M80 9l6-6" stroke-width="2.4"/>
    <path d="M26 30Q60 44 94 30Q96 36 90 38Q60 48 30 38Q24 36 26 30Z" fill="#c08a55" stroke-width="3"/>
    <path d="M44 14l4 0M68 14l4 0M52 19l4 0M64 19l4 0" stroke="#8d6238" stroke-width="2.2"/>`,
  straw: `
    <ellipse cx="60" cy="29" rx="50" ry="9" fill="#f3d27a" stroke-width="3.2"/>
    <path d="M37 29Q37 5 60 5Q83 5 83 29Z" fill="#f3d27a" stroke-width="3.2"/>
    <path d="M37 20H83V28H37Z" fill="${C}" stroke-width="2.6"/>
    <path d="M18 31q8 3 14 3M88 34q8 0 14-3M47 10q-2 4-2 8M60 8v10M73 10q2 4 2 8" stroke="#c9a24a" stroke-width="2" fill="none"/>`,
  santa: `
    <path d="M30 30Q34 2 70 -6Q98 -8 104 16Q90 6 80 10L92 30Z" fill="#e2412f" stroke-width="3.2"/>
    <path d="M74 -3Q94 -5 100 10Q90 4 82 8Z" fill="#b62c1e" stroke="none" opacity=".6"/>
    <path d="M24 26H96Q101 26 101 31V33Q101 38 96 38H24Q19 38 19 33V31Q19 26 24 26Z" fill="${W}" stroke-width="3"/>
    <circle cx="104" cy="18" r="8" fill="${W}" stroke-width="3"/>`,
  grad: `
    <path d="M38 18V30Q60 38 82 30V18" fill="${K}" stroke-width="3"/>
    <path d="M60 -2L104 12L60 26L16 12Z" fill="#2c3237" stroke-width="3.2"/>
    <path d="M60 2L94 12" stroke="#4a545b" stroke-width="2.4"/>
    <path d="M60 12L96 18V34" stroke="${Y}" stroke-width="2.6" fill="none"/>
    <path d="M93 33H99L100 42H92Z" fill="${Y}" stroke-width="2"/>
    <circle cx="60" cy="12" r="3" fill="${Y}" stroke-width="1.8"/>`,
};

/* 手上的工具：都拿在右手邊（看畫面的右邊），蓋在翅膀前面 */
const TOOLS: Record<string, string> = {
  magnifier: `
    <path d="M103 98L92 114" stroke="#9a6638" stroke-width="7"/>
    <circle cx="110" cy="86" r="13" fill="${BL}" stroke-width="3.4"/>
    <path d="M103 87q0-6 6-8" stroke="${W}" stroke-width="2.6" fill="none"/>`,
  tape: `
    <path d="M110 106H132V112H110Z" fill="${Y}" stroke-width="2.4"/>
    <path d="M116 106v3M121 106v4M126 106v3" stroke-width="1.6"/>
    <rect x="92" y="88" width="24" height="24" rx="6" fill="${Y}" stroke-width="3"/>
    <circle cx="104" cy="100" r="6" fill="${W}" stroke-width="2.4"/>
    <circle cx="104" cy="100" r="1.8" fill="${K}" stroke="none"/>`,
  calc: `
    <rect x="94" y="80" width="26" height="34" rx="5" fill="#5bb549" stroke-width="3"/>
    <rect x="98.5" y="84.5" width="17" height="8" rx="1.5" fill="#e8f6d9" stroke-width="2"/>
    <g stroke-width="1.6">
      <rect x="98.5" y="96" width="5" height="4" rx="1" fill="${W}"/><rect x="104.5" y="96" width="5" height="4" rx="1" fill="${W}"/><rect x="110.5" y="96" width="5" height="4" rx="1" fill="${Y}"/>
      <rect x="98.5" y="103" width="5" height="4" rx="1" fill="${W}"/><rect x="104.5" y="103" width="5" height="4" rx="1" fill="${W}"/><rect x="110.5" y="103" width="5" height="4" rx="1" fill="${C}"/>
    </g>`,
  binoculars: `
    <path d="M90 92h14v20q-7 4-14 0z" fill="#56656e" stroke-width="3"/>
    <path d="M108 92h14v20q-7 4-14 0z" fill="#56656e" stroke-width="3"/>
    <path d="M102 98h8" stroke-width="5"/>
    <ellipse cx="97" cy="112" rx="7" ry="3" fill="${BL}" stroke-width="2.4"/>
    <ellipse cx="115" cy="112" rx="7" ry="3" fill="${BL}" stroke-width="2.4"/>
    <path d="M93 96v10" stroke="${W}" stroke-width="2" opacity=".7"/>`,
};

/* 拿東西的那隻翅膀：蓋在工具上，看起來像抓著 */
const grip = `<path d="M96 104q8-6 12 1q-3 6-10 4z" fill="${W}" stroke-width="2.4"/>`;

export type DrawOpts = { blink?: boolean; shadow?: boolean; filter?: string | null; head?: boolean };

/* 回傳 <svg> 裡面的內容（不含 <svg> 本身）。filter 預設用頁面上的 #sk 手繪濾鏡 */
export function owlInner(look: Look = DEFAULT_LOOK, o: DrawOpts = {}) {
  const col = colorOf(look.c);
  const filter = o.filter === undefined ? "url(#sk)" : o.filter;
  const tool = look.tool !== "none" && !o.head ? TOOLS[look.tool] ?? "" : "";
  return `${o.shadow ? `<ellipse cx="60" cy="133" rx="38" ry="6" fill="rgba(27,27,27,.18)"/>` : ""}
<g ${filter ? `filter="${filter}"` : ""} stroke="${K}" stroke-linejoin="round" stroke-linecap="round">
  ${o.head ? "" : feet}
  ${body}
  ${brow(col.main, col.dark)}
  ${eyes(!!o.blink)}
  ${beak}
  ${bow(col.main, col.dark)}
  ${look.glasses ? GLASSES : ""}
  ${HATS[look.hat] ?? ""}
  ${tool}${tool ? grip : ""}
</g>`;
}

/* 一張獨立的 SVG 檔（分享圖、下載用）：自己帶手繪濾鏡，不靠頁面 */
export function owlSvgFile(look: Look, px = 420) {
  const [, , w, h] = VB_FULL.split(" ").map(Number);
  const defs = `<defs><filter id="owlsk" x="-4%" y="-4%" width="108%" height="108%"><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" xChannelSelector="R" yChannelSelector="G"/></filter></defs>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VB_FULL}" width="${px}" height="${Math.round((px * h) / w)}">${defs}${owlInner(look, { filter: "url(#owlsk)", shadow: true })}</svg>`;
}
export const owlDataUrl = (look: Look, px = 420) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(owlSvgFile(look, px))}`;
