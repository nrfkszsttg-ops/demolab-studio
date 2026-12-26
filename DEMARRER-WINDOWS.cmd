@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 goto python
py -3 server.py
goto done
:python
where python >nul 2>nul
if errorlevel 1 goto missing
python server.py
goto done
:missing
echo Python 3 est requis. Installez-le depuis python.org puis relancez ce fichier.
:done
pause
