@echo off
setlocal EnableExtensions
cd /d "%~dp0"
set "ROOT=%~dp0"
title GEM Explorer - Launcher

where node.exe >nul 2>&1 || (echo ERROR: Node.js is not available in PATH. & goto :fail)
where npm.cmd >nul 2>&1 || (echo ERROR: npm.cmd is not available in PATH. & goto :fail)
if not exist "%ROOT%backend\package.json" (echo ERROR: Put this file in the GEM-Explorer-Integration root folder. & goto :fail)
if not exist "%ROOT%aya-ai\backend\package.json" (echo ERROR: Aya backend is missing. & goto :fail)
if not exist "%ROOT%aya-ai\ai_service\.venv\Scripts\python.exe" (echo ERROR: Python virtual environment is missing. & goto :fail)
if not exist "%ROOT%backend\node_modules\" (echo ERROR: Install main backend dependencies first. & goto :fail)
if not exist "%ROOT%aya-ai\backend\node_modules\" (echo ERROR: Install Aya backend dependencies first. & goto :fail)
if not exist "%ROOT%backend\.env" (echo ERROR: Main backend .env is missing. & goto :fail)
if not exist "%ROOT%aya-ai\backend\.env" (echo ERROR: Aya backend .env is missing. & goto :fail)
if not exist "%ROOT%aya-ai\ai_service\.env" (echo ERROR: Python .env is missing. & goto :fail)

powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; try { $p=@([System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners() | Where-Object { $_.Port -in 3000,3001,8001 } | Select-Object -ExpandProperty Port -Unique); if($p.Count -gt 0){Write-Host ('Ports already in use: '+($p -join ', ')); exit 2}; exit 0 } catch { Write-Host 'Could not check ports.'; exit 3 }"
if errorlevel 1 (
  echo Stop the previous GEM servers in their terminals with Ctrl+C before starting again.
  echo No processes were stopped by this launcher.
  goto :fail
)

start "GEM - Python AI 8001" /D "%ROOT%aya-ai\ai_service" cmd.exe /k .venv\Scripts\python.exe -m uvicorn app.main:app --port 8001
start "GEM - Aya Backend 3001" /D "%ROOT%aya-ai\backend" cmd.exe /k npm.cmd start
start "GEM - Main Backend 3000" /D "%ROOT%backend" cmd.exe /k npm.cmd run dev

echo.
echo Three server windows launched. Keep them open.
echo Main:    http://localhost:3000/api/db-health
echo Booking: http://localhost:3001/api/health
echo AI:      http://localhost:8001/health

powershell.exe -NoProfile -Command "$urls=@('http://localhost:3000/api/db-health','http://localhost:3001/api/health','http://localhost:8001/health'); for($i=0;$i -lt 45;$i++){ $ok=$true; foreach($u in $urls){try{$r=Invoke-RestMethod -Uri $u -TimeoutSec 2 -ErrorAction Stop; if(($u -like '*db-health' -and $r.status -ne 'connected') -or ($u -like '*3001*' -and $r.status -ne 'running') -or ($u -like '*8001*' -and ($r.status -ne 'ok' -or $r.guide_configured -ne $true -or $r.planner_configured -ne $true -or $r.ai_provider -ne 'gemini'))){$ok=$false}}catch{$ok=$false}}; if($ok){exit 0}; Start-Sleep -Seconds 1 }; exit 1"
if errorlevel 1 (
  echo Startup checks did not all pass. Inspect the three server windows.
  goto :fail
)
echo Startup checks passed. Opening GEM Explorer.
start "" "http://localhost:3000/"
exit /b 0

:fail
echo.
pause
exit /b 1
