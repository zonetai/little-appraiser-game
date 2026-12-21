/* 估小泰的表情圖（gxt-*）與貼圖（stk-*）。新版只在關鍵時刻出現：首頁、答題回饋、結算、慶祝。 */
export const MASCOT = "估小泰";

export const STK: Record<string, [string, string]> = {
  jiayou: ["加油", "stk-jiayou.png"], zaoan: ["早安", "stk-zaoan.png"], wanan: ["晚安", "stk-wanan.png"],
  zhuanye: ["交給專業的來", "stk-zhuanye.png"], lima: ["立馬處理", "stk-lima.png"], shengri: ["生日快樂", "stk-shengri.png"],
  deadline: ["Deadline", "stk-deadline.png"], tiekou: ["鐵口直斷", "stk-tiekou.png"], ganxie: ["謝謝你", "stk-tai-ganxie.png"],
  ok: ["歐虧 OK", "stk-ok.png"], qingzhu: ["慶祝一下", "stk-qingzhu.png"], jingda: ["精打細算", "stk-jingda.png"],
  newyear: ["新年快樂", "stk-newyear.png"], newyear2: ["新年快樂", "stk-newyear2.png"], tongxiao: ["通宵趕報告", "stk-tongxiao.png"],
  xiankan: ["現勘中", "stk-xiankan.png"], qiazhi: ["掐指一算", "stk-qiazhi.png"], duck: ["真的 duck 不必", "stk-duck.png"],
  jingzhun: ["泰精準", "stk-tai-jingzhun.png"], bengkui: ["泰崩潰", "stk-tai-bengkui.png"], xmas: ["耶誕節快樂", "stk-xmas.png"],
  xinkule: ["辛苦了", "stk-xinkule.png"],
};

/* 貼紙簿：第 i 枚徽章貼的是 STK_ORDER[i] 這張貼圖（徽章比貼圖多時，後面接表情圖）。
   「選我的小泰」也照這個對應：拿到那枚徽章，就能選那張貼圖當自己的小泰 */
export const STK_ORDER = ["zhuanye", "jingda", "qiazhi", "tiekou", "xiankan", "jingzhun", "lima", "ok", "qingzhu", "jiayou", "ganxie", "xinkule", "tongxiao", "deadline", "duck", "bengkui", "zaoan", "wanan"];

/* 表情：key → [表情名稱, 估小泰的一句話] */
export const GXT: Record<string, [string, string]> = {
  happy: ["開心", "答對了，泰開心！"], sparkle: ["眼睛發亮", "哇，這個案例太棒了！"], wink: ["眨眼", "這題我有把握。"],
  moved: ["感動", "你進步好多，我好感動。"], shy: ["害羞", "被稱讚了，不好意思啦。"], smirk: ["有把握", "讓我算給你看。"],
  smug: ["得意", "估得準，心情就好。"], ok: ["沒問題", "交給我，沒問題！"], normal: ["認真", "現勘出發，眼睛睜大！"],
  surprised: ["驚訝", "咦？這間怎麼這麼便宜？"], shocked: ["嚇一跳", "什麼！屋頂在漏水？"], blank: ["愣住", "……我再看一次題目。"],
  sweat: ["尷尬", "啊，剛剛算錯一格。"], worried: ["擔心", "資料不夠，不能亂估。"], cry: ["哭哭", "報告明天就要交了…"],
  skeptical: ["懷疑", "這個成交價怪怪的喔。"], deadpan: ["無言", "沒去現場就要我估價？"], annoyed: ["不耐煩", "不可以叫我把價格估高。"],
  pout: ["生悶氣", "哼，不要催，我要算仔細。"], angry: ["生氣", "亂報價格，不行！"], sleepy: ["想睡", "昨天趕報告，好睏…"],
};

export const faceSrc = (k: string) => `/assets/gxt-${GXT[k] ? k : "normal"}.png`;
export const stkSrc = (k: string) => `/assets/${(STK[k] ?? STK.jiayou)[1]}`;

/* 答對／答錯固定用幾個表情，不再隨機換貼圖，畫面比較穩 */
export const OK_FACES = ["happy", "wink", "smirk", "ok"];
export const NG_FACES = ["worried", "sweat", "blank", "surprised"];
export const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export function seasonStk(d = new Date()) {
  const m = d.getMonth() + 1, day = d.getDate(), h = d.getHours();
  if (m === 12 && day >= 10 && day <= 26) return "xmas";
  if ((m === 1 && day >= 15) || (m === 2 && day <= 20)) return "newyear";
  if (h >= 21 || h < 5) return "wanan";
  return "zaoan";
}
