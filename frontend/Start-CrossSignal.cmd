@echo off
setlocal
title CrossSignal AI
pushd "%~dp0"
if errorlevel 1 goto extract
if not exist "launch.mjs" goto extract
if not exist "dist\index.html" goto extract
where node.exe >nul 2>&1
if errorlevel 1 goto missing
echo Starting CrossSignal...
node.exe launch.mjs --open
echo.
echo The server has stopped. Any errors appear above.
pause
exit /b
:missing
echo Node.js was not found. Open CrossSignal-Noir.html for the offline version.
pause
exit /b 1
:extract
echo Missing project files. Extract the complete ZIP before starting this app.
pause
exit /b 1
