@echo off
chcp 65001 >nul
echo ===================================================
echo   CookHands AI 本機伺服器啟動中...
echo   啟動後請在瀏覽器開啟: http://localhost:8000
echo ===================================================
start "" "http://localhost:8000"
python -m http.server 8000
pause
