@echo off
setlocal
cd /d "%~dp0"
echo.
echo ============================================
echo        SAHAYA AI - v4.4.1 startup
echo ============================================
echo Project folder: %CD%

REM Stop an older SAHAYA/Uvicorn server still occupying port 8000.
REM This prevents the browser from silently continuing to use an older project copy.
for /f "tokens=5" %%P in ('netstat -ano ^| findstr LISTENING ^| findstr ":8000"') do (
  echo Stopping process %%P currently listening on port 8000...
  taskkill /F /PID %%P >nul 2>&1
)

if not exist .venv python -m venv .venv
call .venv\Scripts\activate
python -m pip install --upgrade pip
pip install -r requirements.txt

echo.
echo Starting SAHAYA AI from: %CD%
echo Database default: %CD%\sahaya.db
echo If SAHAYA_DB is set, the application will use that configured database instead.
echo Open http://127.0.0.1:8000
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
pause
