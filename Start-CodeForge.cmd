@echo off
setlocal
cd /d "%~dp0"
node "%~dp0scripts\serve-local.mjs" --daemon --open-app
if errorlevel 1 (
  echo.
  echo [CodeForge] Start fehlgeschlagen. Bitte pruefe, ob Node.js installiert ist.
  pause
)
