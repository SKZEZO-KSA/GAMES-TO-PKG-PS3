@echo off
powershell -NoProfile -File "%~dp0Setup.ps1" -PopFe
exit /b %errorlevel%

