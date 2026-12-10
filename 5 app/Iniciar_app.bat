@echo off
title CreceSano
cd /d "%~dp0"
set PY=..\venv_ia1\Scripts\python.exe
if not exist "%PY%" set PY=python

echo.
echo  CreceSano se esta iniciando...
echo  Se abrira solo en el navegador: http://localhost:8000
echo  Para cerrar la aplicacion, cierra esta ventana.
echo.

start "" /min cmd /c "timeout /t 5 >nul & start http://localhost:8000"
"%PY%" -m uvicorn servidor.main:app --port 8000
pause
