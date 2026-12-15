@echo off
setlocal
cd /d "%~dp0"
node Build-Web.mjs GAMES-TO-PKG-PS3.html
exit /b %errorlevel%
