@echo off
chcp 65001 >nul
cd /d "%~dp0"
py -3 -c "import http.server" >nul 2>nul
if not errorlevel 1 (
  py -3 tools\serve.py
  exit /b
)
python -c "import http.server" >nul 2>nul
if not errorlevel 1 (
  python tools\serve.py
  exit /b
)
echo 开发预览需要 Python 3。直接试玩请双击 play.html。
pause
