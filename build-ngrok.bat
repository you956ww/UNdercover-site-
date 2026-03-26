@echo off
if "%1"=="" (
  echo Usage: build-ngrok.bat https://xxxx.ngrok-free.app
  exit /b 1
)

echo [1/2] Build du client avec SERVER_URL=%1
cd client
echo VITE_SERVER_URL=%1 > .env.local
"C:\Program Files\nodejs\node.exe" node_modules/vite/bin/vite.js build
cd ..

echo.
echo [2/2] Client buildé ! Lance maintenant le serveur :
echo   cd server ^&^& node --watch index.js
echo.
echo Partage ce lien avec tes amis : %1
