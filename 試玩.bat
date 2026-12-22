@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 小小估價師（本機試玩）
where node >nul 2>nul || (echo 找不到 Node.js，請先到 https://nodejs.org 安裝 LTS 版本再執行一次。& pause & exit /b 1)
if not exist node_modules (
  echo 第一次執行，正在安裝套件，大約需要一兩分鐘……
  call npm ci || call npm install
)
rem 有裝 PostgreSQL 就開本機資料庫（專案的 .local-db，只連 127.0.0.1），可以在 http://localhost:3310/admin 看後台；
rem 沒有就不連任何資料庫：進度只存在這台電腦的瀏覽器裡。無論如何都不會連到正式資料庫。
call node scripts/local-db.mjs || set "DATABASE_URI= "
echo.
echo 網站啟動中，等一下瀏覽器會自動打開 http://localhost:3310
echo 玩完把這個黑色視窗關掉就會停止（本機資料庫會繼續在背景，要停可以執行 npm run db:local:stop）。
echo.
start "" cmd /c "timeout /t 12 >nul & start http://localhost:3310"
call npm run dev
pause
