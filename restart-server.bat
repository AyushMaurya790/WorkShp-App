@echo off
echo Stopping any running Node.js servers...
taskkill /F /IM node.exe 2>nul
timeout /t 2 /nobreak >nul

echo Starting the server...
cd /d "c:\Users\ADMIN\Downloads\Pandit backend 11\Pandit Ji Backend"
node server.js
