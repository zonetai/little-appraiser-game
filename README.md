# 小小估價師大冒險｜不動產知識庫遊戲

給國小中高年級學生的不動產知識庫遊戲網站，以**不動產估價師**的專業視角設計。

🌐 線上遊玩：https://little-appraiser.zonetai.com （舊網址 `zonetai.github.io/little-appraiser-game/` 會自動轉過來，見下方「搬家」）

## 內容
- 📚 9 個主題、122 張知識卡（認識不動產、房子為什麼有價錢、估價師的工作、城市與社會議題、買房租房與錢、土地環境與未來、真實工作現場、估價計算教室、世界的房子）
- 🪜 三個階層：初階 → 中階 → 進階（集滿前一階徽章解鎖），等級至 18,000 XP
- 🎮 9 個遊戲：估價師出任務（15 個情境）、估價計算所（中階以上）、快問快答（練習／挑戰）、哪間比較貴、價格猜猜樂、城市規劃師、真假快答、找鄰居（比較法）、名詞連連看
- 🏅 11 級估小泰成長稱號（小泰蛋 → 傳奇小泰）、33 枚徽章、三張估小泰認證（小小估價師／精打細算師／泰精準大師）、可列印證書
- 🧸 幼兒園版 `/kids`：不用識字、估小泰語音引導的圖像遊戲與貼紙簿
- ☁️ 暱稱＋密碼帳號，跨裝置同步進度與逐題答題紀錄（中泰的對外資料庫）
- 👩‍🏫 給老師與家長、🔐 管理後台 `/admin`

## 技術與檔案

Next.js 16（App Router）＋ React 19 ＋ TypeScript ＋ Tailwind CSS 4，圖示用 Phosphor Icons。這一版的 Next.js 和舊版差很多，改程式前先看 `node_modules/next/dist/docs/`。

| 位置 | 用途 |
|---|---|
| `app/(main)/` | 主遊戲（學齡版）：首頁、知識庫 `/learn`、遊樂場 `/play` 與 9 個遊戲 `/play/<遊戲>`、徽章 `/badges`、我的 `/me`（答題紀錄、證書）、給老師與家長 `/teacher`、關於本站 `/about` |
| `app/kids/` | 幼兒園版 |
| `app/admin/` | 管理後台：帳號總覽、每日活躍、各遊戲與各主題正確率、錯題排行、單一帳號紀錄、重設密碼、CSV 匯出 |
| `app/api/rpc/[fn]/route.ts` | 伺服器函式 `/api/rpc/<函式名>`，實作在 `lib/server/` |
| `lib/content/data.js` | 全部內容：知識卡、題庫、是非題、配對、任務、關卡、徽章、等級。**改內容只要改這個檔** |
| `lib/game/` | 進度存檔與 XP／徽章（`store.ts`）、雲端帳號與同步（`cloud.ts`）、音效、遊戲清單 |
| `lib/ui/` | 圖示對照（內容裡的 emoji → Phosphor 圖示）、顏色、估小泰表情與貼圖、星星特效 |
| `components/` | 外框、估小泰、通知與慶祝、各遊戲共用元件 |
| `lib/server/` | `kid.mjs` 孩子帳號與紀錄、`admin.mjs` 後台、`cubesprint.mjs` 魔方同步、`handoff.mjs` 搬家交接、`rpc.mjs` 分派與錯誤碼 |
| `db/migrations/` | 資料表。新增一個編號較大的 `.sql`，Vercel 建置時自動套用；已經上線的檔案不要改 |
| `public/` | 圖片與語音、`move.js`（搬家交接）、沒有重建的 CubeSprint 與錄音室 `kids-record.html` |
| 根目錄的 `index.html`、`kids.html`、`admin.html`、`kids-record.html`、`cubesprint/` | 只給舊網址（GitHub Pages）轉址用，見「搬家」 |

存檔沿用舊版的 localStorage key（`kid-appraiser-v2`、`kid-appraiser-log`、`kid-appraiser-token`、`kid-appraiser-kinder`），舊版的 `#quiz` 這類網址會自動轉到新頁面。幼兒園版的語音檔名是句子內容的雜湊，**改句子要重新錄音**，不然會沒有聲音。

## 部署與資料庫

- 部署在 Vercel（`vercel.json`：函式區域東京 `hnd1`，和資料庫同一區）。推上 `main` 就自動發布：先套用 `db/migrations/`，再 `next build`。資料表更新失敗就不發布，網站維持上一版
- 資料庫在中控的對外資料庫 `zonetai_public`，schema `little_appraiser`（中控平台代號 `little-appraiser`）。連線用 Vercel Production 的 `DATABASE_URI`、`DATABASE_SCHEMA`，由中控產生（`portal_provision_database`），不要手寫
- 瀏覽器碰不到資料庫，只能呼叫 `/api/rpc/<函式名>`；函式名稱與參數沿用舊 Supabase 版的 `kid_*`、`cs_*`
- 只存暱稱、密碼雜湊（bcrypt）、遊戲進度、逐題答題紀錄；登入 token 只存雜湊，網路位址只存雜湊用來限制次數
- 後台第一次設定：`node --env-file=.env.local scripts/admin-setup-code.mjs` 產生一次性設定碼，寫在「後台設定碼-只能用一次.local.txt」（不進 git）

本機測試：`npm install` 後先 `npm run db:local`，再 `npm run dev`，開 http://localhost:3310 （或直接雙擊 `試玩.bat`，兩步都會做）。型別檢查 `npm run typecheck`，正式建置 `npm run build`。

本機資料庫：`npm run db:local` 用電腦上已裝的 PostgreSQL 程式，在專案的 `.local-db/` 另開一個只給這個專案用的資料庫（127.0.0.1:5440，不裝系統服務、不碰其他資料庫），第一次會建資料表，連線字串寫進 `.env.development.local`（不進 git）。`npm run db:seed` 放約 30 個「測試○○」假帳號和作答紀錄（只肯對 localhost 執行），`npm run db:local:stop` 停止。本機後台帳號用 `scripts/admin-setup-code.mjs` 的設定碼建立，帳密存在 `本機後台帳號.local.txt`（不進 git）。保險：`next dev` 時只要 `DATABASE_URI` 不是 localhost／127.0.0.1 就當成沒有資料庫，除非另外設 `ALLOW_REMOTE_DB=1`，所以開發時不會寫到正式資料庫。

## 搬家（2026-12）

網站從 GitHub Pages 搬到 Vercel，資料庫從獨立的 Supabase 專案搬到中控的對外資料庫。
- 舊網址每一頁載入 `move.js` 後立刻停止，把這台裝置 localStorage 裡 `kid-appraiser*`、`cubesprint*` 的資料交給新網址換一次性代碼，再轉到新網址的同一頁；新網址在其他程式執行前把資料寫回去。這台裝置在新網址已經有同一類資料時不覆蓋。交接失敗（網路不穩、新網址正在部署）時不轉走：自動重試幾次，還是不行就停在舊網址讓孩子按「再試一次」，因為訪客的登入 token 只在這台裝置上，不帶過去就找不回帳號
- 錄音室 `kids-record.html` 的錄音存在舊網址的瀏覽器資料庫，帶不走：舊網址只顯示搬家提示，不自動轉址
- GitHub Pages 繼續從 `main` 根目錄發布（`.nojekyll`，檔案原樣提供），只是每一頁都會轉走，所以要一直開著。新版改成 Next.js 後，根目錄只留下 `index.html`、`kids.html`、`admin.html`、`cubesprint/index.html` 這幾個轉址頁（載入 `public/move.js`），以及把舊網址的錄音室轉到 `public/kids-record.html` 的 `kids-record.html`；這些檔案不要刪
- 舊資料在 Supabase 的 Zonetai_Dev_DB／kids-island（`vbqglkkkvsnuobbbysfk`）。`scripts/import-supabase.mjs` 把帳號（含密碼雜湊）、進度、答題紀錄、登入狀態、後台帳號、CubeSprint 同步資料搬到新庫：舊庫只讀，新庫一個交易寫完，可以重跑（已搬過的不會重複，新庫比較新的不會被蓋掉）。孩子不用重新登入、不用重設密碼，同步碼照樣能用
  - 連線字串：舊庫 Connect → Session pooler，寫成 `SUPABASE_DB_URL=…` 放在 `.env.supabase`（不進 git）
  - 試跑：`node --env-file=.env.local --env-file=.env.supabase scripts/import-supabase.mjs --dry`；拿掉 `--dry` 才真的寫入
  - 上線那天：合併到 `main` 之前跑一次，GitHub Pages 轉址生效後再跑一次，補上中間舊網址新寫入的資料

## 原創與授權
- 文字、題目、遊戲設計與程式碼均為原創，由執業不動產估價師規劃並與 AI（Anthropic Claude）協作製作，製作歷程見本倉庫的 commit 紀錄。
- 程式碼：[MIT License](LICENSE)
- 教材文字內容：[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hant)
- 吉祥物「估小泰」及貼圖圖像（`public/assets/`）：專有設計素材，保留所有權利，不適用上述授權
- 遊戲中的價格、折舊率、調整幅度等皆為教學用簡化數字，非真實行情，不可作為估價或投資依據。
