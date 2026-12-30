@echo off
setlocal
cd /d "%~dp0"
echo Starting the Alevado editor on this computer.
echo Keep this window open while using the editor.
echo Local website   http://127.0.0.1:48761/
echo.
node "editor\server.cjs"
if errorlevel 1 pause
endlocal
