import type { NextConfig } from "next";

/* 舊網址（GitHub Pages 時代的 *.html 與 #hash）都要能用：搬家轉址、孩子的書籤、老師發的連結 */
const nextConfig: NextConfig = {
  // 左下角的 Next.js 開發指示鈕在 375px 會蓋住底部導覽的「首頁」；出錯時仍會跳出來
  devIndicators: false,
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/kids.html", destination: "/kids", permanent: true },
      { source: "/admin.html", destination: "/admin", permanent: true },
    ];
  },
  async rewrites() {
    // 沒有重建的獨立小網頁：CubeSprint（魔方練習）照原樣放在 public/
    return [{ source: "/cubesprint", destination: "/cubesprint/index.html" }];
  },
};

export default nextConfig;
