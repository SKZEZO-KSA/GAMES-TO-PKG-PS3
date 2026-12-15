@echo off
setlocal
cd /d "%~dp0"
if not exist PS3DiscStudio.exe goto missing
dotnet --list-runtimes 2>nul | findstr /B /C:"Microsoft.WindowsDesktop.App 10." >nul
if errorlevel 1 goto checklocal
dotnet --list-runtimes 2>nul | findstr /B /C:"Microsoft.AspNetCore.App 10." >nul
if not errorlevel 1 goto launch
:checklocal
if not exist ".runtime\dotnet.exe" goto install
".runtime\dotnet.exe" --list-runtimes 2>nul | findstr /B /C:"Microsoft.WindowsDesktop.App 10." >nul
if errorlevel 1 goto install
".runtime\dotnet.exe" --list-runtimes 2>nul | findstr /B /C:"Microsoft.AspNetCore.App 10." >nul
if not errorlevel 1 goto local
:install
powershell -NoProfile -File "%~dp0Setup.ps1"
if errorlevel 1 exit /b 1
:local
".runtime\dotnet.exe" "PS3DiscStudio.dll" %*
exit /b %errorlevel%
:launch
PS3DiscStudio.exe %*
exit /b %errorlevel%
:missing
echo Extract the Windows ZIP before running this file.
exit /b 1

