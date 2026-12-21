/* 小鎮的節日裝飾：在日期區間內，廣場（今日委託左前方）會多一個裝飾。
   要加新的節日：在 SEASONS 加一筆（from／to 是「月, 日」，可以跨年），
   再到 components/town/TownMap.tsx 的 DECOR 加上同一個 id 的畫法就好。
   農曆節日（春節、中秋）每年日期不同，請用 dates 直接寫出那一年的區間。 */
export type Season = {
  id: string;
  name: string;
  /* 每年固定日期：[月, 日]，含頭含尾 */
  from?: [number, number];
  to?: [number, number];
  /* 每年日期不同的節日：寫 "YYYY-MM-DD" 的區間 */
  dates?: [string, string][];
  fact: string;
};

export const SEASONS: Season[] = [
  { id: "xmas", name: "聖誕節", from: [12, 15], to: [1, 1], fact: "聖誕快樂！節日的裝飾很漂亮，不過房子的價錢不會因為它改變喔。" },
  // 例：{ id: "lantern", name: "元宵節", dates: [["2027-02-17", "2027-02-23"]], fact: "…" },
];

const md = (d: Date) => (d.getMonth() + 1) * 100 + d.getDate();
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function inSeason(s: Season, d = new Date()) {
  if (s.dates) { const k = ymd(d); return s.dates.some(([a, b]) => k >= a && k <= b); }
  if (!s.from || !s.to) return false;
  const now = md(d), a = s.from[0] * 100 + s.from[1], b = s.to[0] * 100 + s.to[1];
  return a <= b ? now >= a && now <= b : now >= a || now <= b; // 跨年（12/15～1/1）
}
export const activeSeason = (d = new Date()) => SEASONS.find((s) => inSeason(s, d)) ?? null;
