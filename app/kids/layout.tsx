import type { Metadata, Viewport } from "next";
import "./kids.css";

/* 幼兒園版：不用主網站的上方列與分頁列，整個畫面都是遊樂園 */
export const metadata: Metadata = {
  title: "幼兒園版",
  description: "給幼兒園小朋友的房子圖像遊戲：不用識字，跟著估小泰的聲音蓋房子、比大小、數一數、翻翻卡、找找哪裡壞掉，收集估小泰貼紙。",
};
export const viewport: Viewport = { themeColor: "#8fd0f4" };

export default function KidsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
