/* 紀錄裡的遊戲代碼 → 中文名稱（我的紀錄、後台共用；跟舊版 admin.js 一樣） */
export const GAME_NAMES: Record<string, string> = {
  quiz: "快問快答", tf: "真假快答", price: "哪間比較貴", estimate: "價格猜猜樂", comp: "找鄰居", city: "城市規劃師",
  mission: "估價師出任務", calc: "估價計算所", match: "連連看", card: "知識卡閱讀",
  quiz_done: "快問快答結算", tf_done: "真假快答結算", mission_done: "任務完成", calc_done: "計算所結算",
};
export const gameName = (g: string) => GAME_NAMES[g] || g;
