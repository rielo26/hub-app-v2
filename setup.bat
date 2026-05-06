@echo off
chcp 65001 >nul
title HUB App v2

set "HUB_ROOT=%~dp0"
powershell -NoProfile -Command "& ([scriptblock]::Create([System.IO.File]::ReadAllText($env:HUB_ROOT + 'setup.ps1')))"

if %ERRORLEVEL% neq 0 (
    echo.
    echo Une erreur est survenue.
    pause
)
