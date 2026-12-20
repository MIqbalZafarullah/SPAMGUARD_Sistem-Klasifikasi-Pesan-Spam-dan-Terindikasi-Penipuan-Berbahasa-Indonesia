@echo off
setlocal
cd /d "%~dp0"
set "NODEROOT=%ProgramFiles%\nodejs\node.exe"
if exist "%NODEROOT%" (
    "%NODEROOT%" "%~dp0scripts\spamguard-local.mjs" %*
) else (
    node.exe "%~dp0scripts\spamguard-local.mjs" %*
)
if errorlevel 1 (
    echo.
    echo Jika startup gagal, lihat .spamguard-local\startup.log.
    pause
    exit /b 1
)
exit /b 0
