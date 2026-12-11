@echo off
setlocal
cd /d "%~dp0"
node "%~dp0scripts\serve-local.mjs" --stop
timeout /t 2 >nul
