/* 幼兒園版：估小泰說的每一句話、遊戲資料表（照舊版 public/kids.js 逐字搬過來）。
   預錄語音是用「句子的雜湊」找檔案（lib/kids/hash.ts），所以這裡的句子一個字、一個標點都不能改，
   改了就會找不到 mp3、退回瀏覽器語音。新增句子要先用錄音室（/kids-record.html）錄好。
   檢查：node scripts/kids-vox-check.mjs（比對舊版的句子、雜湊和 mp3 檔）。
   這個檔不 import 任何東西，檢查腳本會直接載入它。 */

export const ZH = ["零", "一", "兩", "三", "四", "五", "六", "七", "八", "九", "十"]; // 數量：兩個
export const ZHC = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"]; // 數數：一、二、三

export const T = {
  welcome: "嗨！我是估小泰！我們一起來玩房子的遊戲。選一個你想玩的吧！",
  homeAgain: "想玩什麼呢？選一個吧！",
  starsHave: "看！這些都是你得到的星星！", starsNone: "玩遊戲就可以拿到星星喔！",
  soundOn: "聲音打開了！",
  bookHave: "這是你的貼紙簿！按一下貼紙，聽估小泰說話。", bookNone: "玩遊戲就可以拿到估小泰貼紙喔！", bookLocked: "這張還沒拿到，去玩遊戲就可以拿到喔！",
  star3: "太厲害了！三顆星星！", star2: "好棒！兩顆星星！", star1: "完成了！你得到一顆星星！",
  gift: "按一下禮物，打開看看！", allDone: "所有貼紙都收集完了，你是最棒的小小估價師！",
  memQ: "翻開卡片，找出兩張一樣的！",
  fixQ0: "哪裡壞掉了？找找看！", fixQ1: "這間房子呢？哪裡壞掉了？", found: "找到了！",
  owlQ: "估小泰是估價師，他要去哪裡上班呢？", owlA: "答對了！估價師要去看房子，幫房子估價！",
  bigQ: "哪一間房子比較大？", smallQ: "哪一間房子比較小？", tallQ: "哪一棟房子比較高？", winQ: "哪一間房子的窗戶比較多？",
  bigA: "答對了！這間比較大！", bigA2: "大房子通常比較貴喔！", smallA: "答對了！這間比較小！",
  winCountQ: "數一數，這間房子有幾扇窗戶？",
  countNo: "不對喔，我們再數一次。", same: "一樣！找到了！", take: "拿走！", gotSticker: "你得到一張新貼紙！",
  yardFull: "院子滿了，最多放三個喔！", appraise: "估小泰來估價囉！房子越大，越值錢喔！",
} as const;
export const PRAISE = ["答對了！", "好棒！", "你好厲害！", "沒錯，就是這個！", "太棒了！"];
export const TRYAGAIN = ["再試試看！", "不是這個喔，再看一看。", "差一點點，再找找看！"];

export type Job = { p: string; job: string; b: string; place: string };
export const tTall = (n: number) => `答對了！這棟比較高，有${ZH[n]}層樓！`;
export const tWin = (n: number) => `答對了！這間有${ZH[n]}扇窗戶！`;
export const tCountQ = (u: string, nm: string) => `數一數，有幾${u}${nm}？`;
export const tCountA = (n: number) => `答對了，就是${ZHC[n]}！`;
export const tJobQ = (j: Job) => `${j.job}要去哪裡上班呢？`;
export const tJobA = (j: Job) => `答對了！${j.job}在${j.place}上班！`;
export const tPlace = (p: string) => `這是${p}喔！`;
export const tNotBroken = (n: string) => `這是${n}，沒有壞掉喔。`;
export const tPick = (n: string) => `${n}！`;
export const tWorth = (n: number) => `你的房子值${ZH[n]}個金幣！`;

/* 估小泰貼紙：[表情 key（assets/gxt-key.png）, 名稱, 估小泰說的話] */
export type Sticker = readonly [string, string, string];
export const STICKERS: readonly Sticker[] = [
  ["happy", "開心", "我好開心！"], ["sparkle", "眼睛發亮", "哇！好漂亮的房子！"], ["wink", "眨眼", "嘿嘿，我知道答案喔！"],
  ["moved", "感動", "你好棒，我好感動！"], ["shy", "害羞", "被你稱讚，好害羞喔！"], ["smirk", "有把握", "這題交給我！"],
  ["smug", "得意", "我是厲害的估小泰！"], ["ok", "沒問題", "沒問題！"], ["normal", "認真", "我要認真看房子！"],
  ["surprised", "驚訝", "咦？這是什麼？"], ["shocked", "嚇一跳", "哇！嚇我一跳！"], ["blank", "愣住", "嗯，我想一想。"],
  ["sweat", "尷尬", "哎呀，弄錯了！"], ["worried", "擔心", "下雨了，屋頂會不會漏水？"], ["cry", "哭哭", "嗚嗚，房子壞掉了！"],
  ["skeptical", "懷疑", "真的嗎？我再看一看。"], ["deadpan", "無言", "好吧，我知道了。"], ["annoyed", "不耐煩", "不要一直催我啦！"],
  ["pout", "生悶氣", "哼！我要生氣三秒鐘！"], ["angry", "生氣", "不可以亂丟垃圾！"], ["sleepy", "想睡", "好睏喔，晚安！"],
];

/* 遊戲：名稱只給大人看（孩子看圖），intro 是第一題前估小泰說的開場白。顏色是首頁房子入口的牆（c）與屋頂（r） */
export type GameId = "build" | "big" | "count" | "who" | "memory" | "fix";
export const GAMES: readonly { id: GameId; name: string; intro: string; c: string; r: string }[] = [
  { id: "build", name: "蓋房子", intro: "", c: "#ffe49b", r: "#f5a524" },
  { id: "big", name: "比大小", intro: "我們來比一比！", c: "#c9e6fb", r: "#3f9ee0" },
  { id: "count", name: "數一數", intro: "我們來數一數！", c: "#e4dafc", r: "#8f6fd8" },
  { id: "who", name: "去哪裡上班", intro: "猜猜看！", c: "#cdeed5", r: "#43ad62" },
  { id: "memory", name: "翻翻卡", intro: "", c: "#ffd8cf", r: "#f2735a" },
  { id: "fix", name: "找找哪裡壞掉", intro: "估小泰要去看房子！", c: "#c8ece8", r: "#13858c" },
];

/* 房子的牆與屋頂：顏色可以調，但名稱是估小泰會念出來的（「黃色！」），顏色要跟名稱一致 */
export const WALLS: readonly (readonly [string, string])[] = [["#ffe59a", "黃色"], ["#ffc6da", "粉紅色"], ["#c6efc0", "綠色"], ["#b8e2fb", "藍色"], ["#e2d3ff", "紫色"], ["#ffffff", "白色"]];
export const ROOFS: readonly (readonly [string, string])[] = [["#e9524a", "紅色"], ["#3f8fd8", "藍色"], ["#2fa37a", "綠色"], ["#a0623c", "咖啡色"], ["#f98a3a", "橘色"], ["#8f6fd8", "紫色"]];

/* 數一數：[圖, 量詞, 名稱] */
export const CNT: readonly (readonly [string, string, string])[] = [["🌳", "棵", "樹"], ["🚗", "台", "車子"], ["🏠", "間", "房子"], ["🐱", "隻", "貓咪"], ["🌷", "朵", "花"], ["🏢", "棟", "大樓"], ["🐦", "隻", "小鳥"]];

/* 去哪裡上班：每棟建築都有用途（p 人物、b 建築招牌） */
export const JOBS: readonly Job[] = [
  { p: "🧑‍⚕️", job: "醫生", b: "🏥", place: "醫院" }, { p: "🧑‍🏫", job: "老師", b: "🏫", place: "學校" },
  { p: "🧑‍🚒", job: "消防員", b: "🚒", place: "消防局" }, { p: "👮", job: "警察", b: "🚓", place: "警察局" },
  { p: "🧑‍🍳", job: "廚師", b: "🍜", place: "餐廳" }, { p: "🧑‍🌾", job: "農夫", b: "🌾", place: "農田" },
  { p: "🧑‍✈️", job: "機長", b: "✈️", place: "機場" }, { p: "👷", job: "工人", b: "🏗️", place: "工地" },
  { p: "🧑‍🔬", job: "科學家", b: "🔬", place: "實驗室" }, { p: "🧑‍🎨", job: "畫家", b: "🎨", place: "畫室" },
];
export const OWL_HOUSE = "🏘️";

/* 找找哪裡壞掉：e 是圖（"crack" 是畫出來的裂縫），z 可以出現的位置（R 屋頂、W 牆、G 地上），t 找到時估小泰說的話 */
export const CRACK = "crack";
export const PROBS: readonly { e: string; n: string; z: string; t: string }[] = [
  { e: "💧", n: "漏水", z: "R", t: "屋頂在漏水，要請人來修理！" },
  { e: "🕸️", n: "蜘蛛網", z: "W", t: "好多蜘蛛網，房子要打掃了！" },
  { e: "🍄", n: "發霉", z: "W", t: "牆壁太潮濕，都長出香菇來了！" },
  { e: "🐜", n: "白蟻", z: "WG", t: "白蟻會把木頭咬壞，要趕快處理！" },
  { e: "🗑️", n: "垃圾", z: "G", t: "垃圾亂丟，要清乾淨！" },
  { e: CRACK, n: "裂縫", z: "W", t: "牆壁裂開了，估價師一定要記下來！" },
];
export const NICE: readonly (readonly [string, string, string])[] = [["🐦", "小鳥", "R"], ["🐱", "貓咪", "RG"], ["🌼", "小花", "G"], ["🪴", "盆栽", "G"], ["🦋", "蝴蝶", "RW"], ["🎈", "氣球", "RW"], ["🐶", "小狗", "G"], ["🏮", "燈籠", "W"], ["🧸", "小熊", "W"]];
export const SPOTS: Record<"R" | "W" | "G", readonly (readonly [number, number])[]> = {
  R: [[50, 13], [37, 22], [63, 22]], W: [[22, 58], [78, 58], [27, 77], [73, 77], [50, 52]], G: [[8, 93], [28, 94], [72, 94], [92, 93]],
};

/* 翻翻卡 */
export const MEM: readonly (readonly [string, string])[] = [["🏠", "房子"], ["🏫", "學校"], ["🏥", "醫院"], ["🌳", "公園"], ["🏪", "商店"], ["🚉", "車站"], ["🏢", "大樓"], ["🏗️", "工地"], ["⛲", "噴水池"], ["🏰", "城堡"], ["🚗", "車子"], ["🌉", "橋"]];
export const MEMC = ["#ffe49b", "#c9e6fb", "#ffd8e4", "#cdeed5", "#e4dafc", "#ffdcc2"];

/* 蓋房子 */
export const YARD: readonly (readonly [string, string])[] = [["🌳", "大樹"], ["🌷", "花"], ["🐶", "小狗"], ["🐱", "貓咪"], ["🚗", "車子"], ["⛲", "噴水池"], ["🐔", "小雞"], ["🌻", "向日葵"]];
export type WinStyle = "sq" | "round" | "arch";
export const WSTYLE: readonly (readonly [WinStyle, string])[] = [["sq", "方形窗戶"], ["round", "圓形窗戶"], ["arch", "有花的窗戶"]];
export type BuildStepKey = "wall" | "roof" | "floors" | "ws" | "yard" | "app";
export const BSTEPS: readonly { k: BuildStepKey; t: string }[] = [
  { k: "wall", t: "我們來蓋房子！先選牆壁的顏色。" },
  { k: "roof", t: "選一個屋頂的顏色。" },
  { k: "floors", t: "要蓋幾層樓呢？" },
  { k: "ws", t: "選一種你喜歡的窗戶。" },
  { k: "yard", t: "在院子裡放東西，最多可以放三個喔！" },
  { k: "app", t: "房子蓋好了！按一下估小泰，請他幫你估價！" },
];
export const floorName = (f: number) => `${ZH[f]}層樓`;

/* ---------- 估小泰會說的每一句話（跟舊版 phraseGroups() 一樣的分組與順序，錄音室與檢查腳本用） ---------- */
type Item = string | { t: string; img?: string } | Item[];
export type PhraseGroup = { g: string; tip: string; list: { t: string; img?: string }[] };
export function phraseGroups(): PhraseGroup[] {
  const G = (g: string, tip: string, list: Item[]): PhraseGroup => ({
    g, tip,
    list: (list.flat(Infinity as 1) as (string | { t: string; img?: string })[]).filter(Boolean).map((x) => (typeof x === "string" ? { t: x } : x)),
  });
  const n1to10 = ZHC.slice(1);
  return [
    G("開場與選單", "親切、有精神，像在跟小朋友打招呼", [T.welcome, T.homeAgain, T.starsHave, T.starsNone, T.soundOn, T.bookHave, T.bookNone, T.bookLocked]),
    G("稱讚與鼓勵", "答對時很開心；答錯時溫柔、不責備", [PRAISE, TRYAGAIN, T.countNo]),
    G("完成與禮物", "興奮、驚喜", [T.star3, T.star2, T.star1, T.gift, T.gotSticker, T.allDone]),
    G("遊戲開場", "活潑，像要開始玩遊戲", GAMES.map((g) => g.intro)),
    G("比大小", "問題要問得好奇；答對時開心", [T.bigQ, T.smallQ, T.tallQ, T.winQ, T.bigA, T.bigA2, T.smallA, [2, 3, 4].map(tTall), [3, 4, 6].map(tWin)]),
    G("數一數", "數字一個一個、清楚地念，像陪小朋友數東西", [T.winCountQ, CNT.map((c) => tCountQ(c[1], c[2])), n1to10, n1to10.map((_, i) => tCountA(i + 1))]),
    G("去哪裡上班", "像在講故事，帶一點好奇", [T.owlQ, T.owlA, JOBS.map((j) => [tJobQ(j), tJobA(j), tPlace(j.place)])]),
    G("找找哪裡壞掉", "「找到了」要有發現的驚喜感", [T.fixQ0, T.fixQ1, T.found, PROBS.map((p) => p.t), NICE.map((d) => tNotBroken(d[1]))]),
    G("翻翻卡", "翻卡時念出名稱，短短的、清楚", [T.memQ, T.same, MEM.map((m) => m[1])]),
    G("蓋房子", "選東西時開心地念出來；估價時數金幣要有節奏", [BSTEPS.map((s) => s.t), WALLS.map((w) => tPick(w[1])), ROOFS.map((r) => tPick(r[1])), [1, 2, 3].map((f) => tPick(floorName(f))), WSTYLE.map((w) => tPick(w[1])), YARD.map((y) => y[1]), T.take, T.yardFull, T.appraise, n1to10.map((_, i) => tWorth(i + 1))]),
    G("估小泰貼紙", "照著貼紙上估小泰的表情演出來", STICKERS.map((s) => ({ t: s[2], img: "assets/gxt-" + s[0] + ".png" }))),
  ];
}
/* 不重複的每一句話 */
export function allPhrases(): string[] {
  const L = new Set<string>();
  phraseGroups().forEach((g) => g.list.forEach((x) => L.add(x.t)));
  return [...L];
}
