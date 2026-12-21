@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 小小估價師（本機試玩）
where node >nul 2>nul || (echo 找不到 Node.js，請先到 https://nodejs.org 安裝 LTS 版本再執行一次。& pause & exit /b 1)
if not exist node_modules (
  echo 第一次執行，正在安裝套件，大約需要一兩分鐘……
  call npm ci || call npm install
)
rem 不連正式資料庫：進度只存在這台電腦的瀏覽器裡
set "DATABASE_URI= "
echo.
echo 網站啟動中，等一下瀏覽器會自動打開 http://localhost:3000
echo 玩完把這個黑色視窗關掉就會停止。
echo.
start "" cmd /c "timeout /t 12 >nul & start http://localhost:3000"
call npm run dev
pause
