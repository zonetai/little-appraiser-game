import type { Metadata, Viewport } from "next";
import { Baloo_2, Bpmf_Huninn, Chiron_GoRound_TC, Huninn, Noto_Sans_TC } from "next/font/google";
import "./globals.css";

const noto = Noto_Sans_TC({ weight: ["400", "500", "700"], subsets: ["latin"], display: "swap", preload: false, variable: "--font-noto" });
/* 字體（2026-12 改版）：標題用昭源圓體粗體，內文用 jf open 粉圓，給孩子讀的句子用注音粉圓（自帶注音），數字用 Baloo 2 */
const huninn = Huninn({ weight: "400", subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-huninn" });
const goround = Chiron_GoRound_TC({ weight: ["700", "800", "900"], subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-goround" });
const bpmf = Bpmf_Huninn({ weight: "400", subsets: ["latin"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-bpmf" });
const baloo = Baloo_2({ weight: ["600", "700", "800"], subsets: ["latin"], display: "swap", variable: "--font-baloo" });

export const metadata: Metadata = {
  metadataBase: new URL("https://little-appraiser.zonetai.com"),
  title: { default: "小小估價師大冒險｜不動產知識遊戲", template: "%s｜小小估價師大冒險" },
  description: "跟著貓頭鷹估價師估小泰，用知識卡、小遊戲和真實任務，看懂房子、土地和我們的城市。中泰不動產估價師聯合事務所製作。",
  icons: { icon: "/assets/favicon.png", apple: "/assets/gxt-head.png" },
  openGraph: { title: "小小估價師大冒險", description: "跟著估小泰，看懂房子、土地和我們的城市。", images: ["/assets/gxt-head.png"], locale: "zh_TW", type: "website" },
};

export const viewport: Viewport = { themeColor: "#d9f0fb", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant-TW" className={`${noto.variable} ${huninn.variable} ${goround.variable} ${bpmf.variable} ${baloo.variable}`}>
      <head>
        {/* 搬家交接：從舊網址帶過來的進度，要在任何程式讀取 localStorage 之前寫好，所以用同步載入 */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/move.js?v=3" />
      </head>
      <body>{children}</body>
    </html>
  );
}
