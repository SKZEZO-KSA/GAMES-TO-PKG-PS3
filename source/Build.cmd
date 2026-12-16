@echo off
setlocal
cd /d "%~dp0"
if exist "%~dp0.runtime\dotnet.exe" set "PATH=%~dp0.runtime;%PATH%"
dotnet --list-sdks 2>nul | findstr /B "10\." >nul
if not errorlevel 1 goto build
echo Installing the .NET 10 SDK in this folder...
powershell -NoProfile -File "%~dp0Setup.ps1" -Sdk
if errorlevel 1 exit /b 1
set "PATH=%~dp0.runtime;%PATH%"
:build
dotnet restore desktop\PS3DiscStudio.csproj --configfile NuGet.Config
if errorlevel 1 exit /b 1
dotnet publish desktop\PS3DiscStudio.csproj --no-restore -c Release -o dist-desktop
if errorlevel 1 exit /b 1
for %%F in (Start.cmd Start-Web.cmd Install-PS1-Engine.cmd Setup.ps1 LICENSE-NOTICE.md) do (
  copy /y "%~dp0%%F" "dist-desktop\%%F" >nul
  if errorlevel 1 exit /b 1
)
node Build-Web.mjs dist-desktop\GAMES-TO-PKG-PS3.html
if errorlevel 1 exit /b 1
exit /b 0

