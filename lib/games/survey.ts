/* 現勘（今日委託）：每天一件委託，全部的人估同一間。
   線索只告訴方向（變貴／變便宜／沒關係），價錢由孩子自己決定，蓋章後才公布估小泰的答案。
   價錢都是教學用的簡化數字，不是真實行情。新增委託：在 COMMISSIONS 後面加一筆，日期會自動輪到。 */

export type Template = "apt" | "house";

export type Clue = {
  id: string;
  label: string; // 線索袋上的短名
  x: number; y: number; // 在場景（352×394）裡的位置
  d: number; // 正：變貴，負：變便宜，0：假線索（跟價錢無關）
  t: string; // 估小泰的第一句
  b: string; // 為什麼
};

/* 場景上可以開關的東西。同一個 id 在不同場景可以放不同位置 */
export const CLUES: Record<Template, Record<string, Clue>> = {
  apt: {
    mrt: { id: "mrt", label: "捷運站", x: 48, y: 246, d: 3, t: "走路 5 分鐘就到捷運！", b: "交通方便，大家都想住，價錢會往上。" },
    store: { id: "store", label: "便利商店", x: 48, y: 246, d: 1, t: "樓下就有便利商店", b: "買東西很方便，住起來加分。" },
    park: { id: "park", label: "小公園", x: 292, y: 290, d: 1, t: "對面有小公園", b: "走出門就能散步，住起來舒服，加一點。" },
    school: { id: "school", label: "國小", x: 292, y: 290, d: 1, t: "隔壁就是國小", b: "小朋友上學很近，很多家庭喜歡，加一點。" },
    leak: { id: "leak", label: "水痕", x: 194, y: 232, d: -2, t: "咦？牆壁有水痕…", b: "可能漏水，修理要花錢，所以要扣一點。" },
    roof: { id: "roof", label: "頂樓加蓋", x: 176, y: 78, d: -1, t: "頂樓多蓋了一層", b: "加蓋的部分不一定合法，估價時要小心看。" },
    door: { id: "door", label: "沒電梯", x: 176, y: 316, d: -1, t: "沒有電梯，要爬樓梯", b: "住高樓層每天爬樓梯，有些人會覺得不方便。" },
    highway: { id: "highway", label: "高架橋", x: 300, y: 120, d: -2, t: "旁邊有高架橋", b: "車子整天開過去，很吵也有灰塵，價錢會低一點。" },
    bike: { id: "bike", label: "機車", x: 244, y: 370, d: 0, t: "門口停了一台機車", b: "這是路人的車，跟房子值多少沒關係。被騙到了吧！" },
    cat: { id: "cat", label: "貓咪", x: 236, y: 52, d: 0, t: "屋頂上有一隻貓", b: "好可愛，但貓咪不會讓房子變貴喔！" },
    paint: { id: "paint", label: "外牆顏色", x: 128, y: 196, d: 0, t: "外牆是米黃色的", b: "顏色是個人喜好，不太影響估價。" },
  },
  house: {
    shop: { id: "shop", label: "一樓店面", x: 176, y: 300, d: 2, t: "一樓可以開店！", b: "能做生意的一樓比較值錢，這叫「店面」。" },
    school: { id: "school", label: "國小", x: 296, y: 280, d: 1, t: "附近有國小", b: "上學很近，很多家庭喜歡，加一點。" },
    river: { id: "river", label: "河邊", x: 60, y: 120, d: 1, t: "看得到河邊的風景", b: "景觀好、空氣好，住起來舒服。" },
    fields: { id: "fields", label: "田地", x: 300, y: 130, d: -2, t: "旁邊都是田", b: "離市區遠，買東西、上班都要開車，價錢比較低。" },
    lane: { id: "lane", label: "窄巷", x: 60, y: 330, d: -1, t: "巷子好窄", b: "車子開不進來，消防車也不好進，會扣一點。" },
    leak: { id: "leak", label: "壁癌", x: 214, y: 150, d: -1, t: "牆上有壁癌", b: "牆壁受潮要整修，要花錢，扣一點。" },
    bike: { id: "bike", label: "機車", x: 260, y: 370, d: 0, t: "門口停了一台機車", b: "這是鄰居的車，跟房子值多少沒關係！" },
    cat: { id: "cat", label: "貓咪", x: 170, y: 44, d: 0, t: "屋頂上有一隻貓", b: "好可愛，但貓咪不會讓房子變貴喔！" },
  },
};

export type Commission = {
  id: string;
  client: string; // 委託人
  title: string; // 房子的名字
  line: string; // 估小泰報委託的那句話
  meta: string; // 房子的基本資料
  template: Template;
  clues: string[];
  start: number; // 起點價（萬／坪），委託人說「附近大概」
  truth: number; // 估小泰（中泰估價師）的答案
};

export const COMMISSIONS: Commission[] = [
  { id: "c001", client: "陳奶奶", title: "巷子裡的老公寓", line: "陳奶奶想知道她家值多少", meta: "4 樓・30 年・公寓", template: "apt", clues: ["mrt", "park", "leak", "roof", "door", "bike"], start: 30, truth: 31.5 },
  { id: "c002", client: "阿美姨", title: "開早餐店的透天厝", line: "阿美姨想把一樓的早餐店整理一下", meta: "3 層樓・25 年・透天", template: "house", clues: ["shop", "school", "leak", "lane", "bike"], start: 22, truth: 23 },
  { id: "c003", client: "小林夫婦", title: "新婚的第一間房子", line: "小林夫婦剛結婚，想買這間公寓", meta: "3 樓・35 年・公寓", template: "apt", clues: ["store", "school", "door", "highway", "cat", "paint"], start: 28, truth: 26.5 },
  { id: "c004", client: "王爺爺", title: "田邊的老透天", line: "王爺爺想知道老家值多少", meta: "2 層樓・40 年・透天", template: "house", clues: ["fields", "lane", "river", "cat", "leak"], start: 15, truth: 12.5 },
  { id: "c005", client: "工程師阿哲", title: "捷運旁的公寓", line: "阿哲要搬去日本工作，想把房子租出去", meta: "5 樓・28 年・公寓", template: "apt", clues: ["mrt", "park", "door", "highway", "cat"], start: 32, truth: 33 },
  { id: "c006", client: "林老師", title: "學校旁的透天厝", line: "林老師想換一間離學校近的房子", meta: "3 層樓・18 年・透天", template: "house", clues: ["shop", "school", "river", "bike", "lane"], start: 20, truth: 22.5 },
  { id: "c007", client: "黃阿伯", title: "老街的公寓", line: "黃阿伯的公寓要分給三個小孩", meta: "4 樓・45 年・公寓", template: "apt", clues: ["store", "park", "leak", "roof", "paint"], start: 29, truth: 28 },
  { id: "c008", client: "李媽媽", title: "市場旁的老公寓", line: "李媽媽想知道市場旁的家值多少", meta: "3 樓・38 年・公寓", template: "apt", clues: ["store", "park", "leak", "door", "cat"], start: 27, truth: 26.5 },
  { id: "c009", client: "張先生", title: "河堤邊的透天厝", line: "張先生想把河堤邊的老家整理好", meta: "3 層樓・22 年・透天", template: "house", clues: ["river", "school", "lane", "bike"], start: 18, truth: 18.5 },
  { id: "c010", client: "吳阿姨", title: "高架橋旁的公寓", line: "吳阿姨想賣掉公寓，搬去和女兒住", meta: "4 樓・32 年・公寓", template: "apt", clues: ["highway", "mrt", "door", "paint", "bike"], start: 31, truth: 30.5 },
  { id: "c011", client: "陳家三兄妹", title: "爺爺留下的透天厝", line: "陳家三兄妹要一起決定爺爺的老家", meta: "2 層樓・45 年・透天", template: "house", clues: ["fields", "river", "leak", "cat"], start: 14, truth: 13 },
  { id: "c012", client: "蔡老闆", title: "大馬路旁的店面", line: "蔡老闆想在一樓開一間文具店", meta: "3 層樓・20 年・透天", template: "house", clues: ["shop", "school", "bike", "leak"], start: 24, truth: 25 },
  { id: "c013", client: "許小姐", title: "頂樓加蓋的公寓", line: "許小姐看上一間頂樓有加蓋的公寓", meta: "5 樓・30 年・公寓", template: "apt", clues: ["roof", "park", "store", "leak", "cat"], start: 30, truth: 29.5 },
  { id: "c014", client: "周爸爸", title: "國小對面的公寓", line: "周爸爸想住得離小孩的學校近一點", meta: "2 樓・26 年・公寓", template: "apt", clues: ["school", "mrt", "door", "paint"], start: 31, truth: 32.5 },
  { id: "c015", client: "鄭阿嬤", title: "巷子底的老透天", line: "鄭阿嬤想知道巷子底的老家值多少", meta: "2 層樓・50 年・透天", template: "house", clues: ["lane", "leak", "fields", "bike"], start: 16, truth: 14 },
  { id: "c016", client: "大學生小安", title: "捷運站旁的分租公寓", line: "小安和同學想一起租這間公寓", meta: "4 樓・33 年・公寓", template: "apt", clues: ["mrt", "park", "highway", "door", "bike"], start: 33, truth: 33.5 },
  { id: "c017", client: "楊伯伯", title: "看得到河的透天厝", line: "楊伯伯退休了，想把一樓租給別人開店", meta: "3 層樓・24 年・透天", template: "house", clues: ["river", "shop", "lane", "cat"], start: 19, truth: 20 },
  { id: "c018", client: "劉媽媽", title: "公園旁的公寓", line: "劉媽媽想知道每天散步的公園旁房子值多少", meta: "3 樓・36 年・公寓", template: "apt", clues: ["park", "store", "leak", "roof", "paint"], start: 29, truth: 28.5 },
  { id: "c019", client: "謝叔叔", title: "鄉下的早餐店", line: "謝叔叔在鄉下開早餐店，想重新裝潢", meta: "2 層樓・30 年・透天", template: "house", clues: ["shop", "fields", "leak", "bike"], start: 17, truth: 16.5 },
  { id: "c020", client: "何奶奶", title: "沒有電梯的五樓", line: "何奶奶膝蓋不好，想換一間有電梯的房子", meta: "5 樓・40 年・公寓", template: "apt", clues: ["door", "store", "park", "highway", "cat"], start: 28, truth: 27.5 },
  { id: "c021", client: "林家姊弟", title: "學校旁的店面透天", line: "林家姊弟想知道家裡的透天厝值多少", meta: "3 層樓・15 年・透天", template: "house", clues: ["school", "shop", "river", "lane", "bike"], start: 21, truth: 22.5 },
];

/* 今天是第幾件：從 2026-12-01 起算，每天換一件，用完從頭輪。用台灣時間算日期 */
export function todayKey(d = new Date()) {
  const tw = new Date(d.getTime() + (8 * 60 + d.getTimezoneOffset()) * 60000);
  return `${tw.getFullYear()}-${String(tw.getMonth() + 1).padStart(2, "0")}-${String(tw.getDate()).padStart(2, "0")}`;
}
export function commissionFor(key = todayKey()) {
  const days = Math.floor((Date.parse(key + "T00:00:00Z") - Date.parse("2026-12-01T00:00:00Z")) / 86400000);
  const i = ((days % COMMISSIONS.length) + COMMISSIONS.length) % COMMISSIONS.length;
  return COMMISSIONS[i];
}
export const cluesOf = (c: Commission) => c.clues.map((id) => CLUES[c.template][id]).filter(Boolean);

/* 差多少 → XP、星星與「準度」。準度＝100% 減掉誤差佔真實價格的比例，是真的算出來的，
   不顯示「贏過幾 % 的人」——還沒有全體玩家的資料，不能編一個排名給孩子看。 */
export function scoreOf(diff: number, truth: number) {
  const xp = diff <= 0.5 ? 40 : diff <= 1 ? 30 : diff <= 2 ? 20 : 10;
  const acc = Math.max(0, Math.min(100, Math.round(100 - (diff / truth) * 100)));
  /* 星星跟著準度：90% 以上 3 顆、80% 以上 2 顆、其他 1 顆（結果頁和分享圖都用這個） */
  const stars = acc >= 90 ? 3 : acc >= 80 ? 2 : 1;
  return { xp, acc, stars };
}
export const fmt = (n: number) => (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, "");
