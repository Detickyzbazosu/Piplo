@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Install Node.js 24 LTS first. See README.md.
 pause
 exit /b 1
)
if not exist "node_modules\tsx\package.json" (
 call npm ci
 if errorlevel 1 goto failed
)
if not exist "dist\index.html" (
 call npm run build
 if errorlevel 1 goto failed
)
echo Keep this window open while using Piplo. Press Ctrl+C to stop.
node --import tsx scripts/local.mjs
if errorlevel 1 goto failed
exit /b 0
:failed
echo See the preceding message and README.md. A running server may already be using the local port.
pause
exit /b 1
