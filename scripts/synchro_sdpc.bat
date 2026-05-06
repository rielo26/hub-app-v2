@echo off
setlocal

cd /d "%~dp0" || (
  echo Erreur : impossible de se placer dans le dossier du script.
  echo.
  pause
  exit /b 1
)

if not exist "%~dp0synchro_sdpc.ps1" (
  echo Erreur : synchro_sdpc.ps1 est introuvable dans ce dossier.
  echo.
  pause
  exit /b 1
)

powershell.exe -NoProfile -Command "Invoke-Expression (Get-Content '%~dp0synchro_sdpc.ps1' -Raw)"
set "EXIT_CODE=%ERRORLEVEL%"

if not "%EXIT_CODE%"=="0" (
  echo.
  echo Erreur : synchro_sdpc.ps1 a echoue. Code=%EXIT_CODE%
  echo.
  pause
  exit /b %EXIT_CODE%
)

exit /b 0
