/* 語音檔名：句子的 UTF-8 位元組做 32 位元 FNV-1a，8 位小寫十六進位（跟舊版 public/kids.js 的 vh() 完全一樣，
   錄音室 kids-record.html 也用同一個算法存檔，所以一個字都不能改）。這個檔不 import 任何東西，檢查腳本會直接載入它。 */
export function vh(t: string): string {
  const b = new TextEncoder().encode(t);
  let h = 0x811c9dc5;
  for (const x of b) { h ^= x; h = Math.imul(h, 0x01000193) >>> 0; }
  return ("0000000" + h.toString(16)).slice(-8);
}
