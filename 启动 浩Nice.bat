@echo off
cd /d "%~dp0"
set "ELECTRON_RUN_AS_NODE="
set "NEW_EXE=release\HaoNice-1.3.0-win32-x64\HaoNice.exe"
set "OLD_EXE=release\HaoNice-1.2.1-win32-x64\HaoNice.exe"
if not exist "%NEW_EXE%" goto fallback
set "RUNNING="
tasklist /FI "IMAGENAME eq HaoNice.exe" 2>NUL | find /I "HaoNice.exe" >NUL
if not errorlevel 1 set "RUNNING=1"
tasklist /FI "IMAGENAME eq MarkNice.exe" 2>NUL | find /I "MarkNice.exe" >NUL
if not errorlevel 1 set "RUNNING=1"
if defined RUNNING (
  echo.
  echo HaoNice is already running.
  echo Please close the open HaoNice / MarkNice window first ^(click X^),
  echo then press any key to launch HaoNice v1.3.0.
  echo.
  pause >nul
)
start "" "%NEW_EXE%"
exit /b 0
:fallback
if exist "%OLD_EXE%" (
  start "" "%OLD_EXE%"
) else (
  echo.
  echo HaoNice.exe was not found. Please run "npm run desktop:build" first.
  echo.
  pause
)
