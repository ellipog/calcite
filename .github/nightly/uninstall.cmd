@echo off
setlocal DisableDelayedExpansion
if exist "%~dp0setup.ps1" goto run
echo Cannot find "%~dp0setup.ps1". 1>&2
exit /b 1

rem Out of the server's folder, which couldn't be deleted with this window in it. The last line ends
rem the script too: by then this file is gone, and there's no next line to read.
:run
cd /d "%SystemRoot%"
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup.ps1" -Uninstall -Hold & exit /b
