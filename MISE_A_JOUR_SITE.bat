@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ==============================================
echo   Mise a jour du site catalogue PayPos
echo ==============================================
echo.
python update_site.py
echo.
pause
