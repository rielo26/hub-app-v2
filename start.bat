@echo off
setlocal
set "HUB_ROOT=%~dp0"
if "%HUB_ROOT:~-1%"=="\" set "HUB_ROOT=%HUB_ROOT:~0,-1%"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%HUB_ROOT%\start.ps1"
endlocal
