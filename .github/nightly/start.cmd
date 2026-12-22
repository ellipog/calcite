@echo off
setlocal DisableDelayedExpansion
set "exe=%~dp0calcite.exe"
set "code=1"
if exist "%exe%" goto run
if not exist "%exe%.swapping" goto missing
if not exist "%exe%.kept" goto missing
if exist "%exe%.kept\" goto missing
ren "%exe%.kept" "calcite.exe"
if errorlevel 1 goto end

rem A new server asks its questions first. With arguments setup.ps1 isn't run, and with nobody at
rem the keyboard, as under a service or a panel, it asks nothing: the server starts as vanilla does.
:run
if not "%~1"=="" goto server
if not exist "%~dp0setup.ps1" goto server
findstr /r /i /c:"^ *eula *= *true" eula.txt >nul 2>&1 && goto server
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup.ps1" -FirstStart
if errorlevel 3 goto server
if errorlevel 2 goto end

:server
"%exe%" %*
set "code=%errorlevel%"
goto end

:missing
echo Cannot find "%exe%" or recover it from an interrupted update. 1>&2

rem Double-clicked, the window would close before its last lines could be read. Explorer starts this
rem as cmd /c ""...start.cmd" ". The wait ends by itself, and at once where there's no keyboard, so
rem it can't hold up for long whatever starts the server again after it stops. With arguments it
rem wasn't a double-click.
:end
if not "%~1"=="" goto done
setlocal EnableDelayedExpansion
set "line=!cmdcmdline:"=~!"
if "!line:/c ~~=!"=="!line!" goto done
rem After `update` the new program goes on in this window by itself, so wait until that ends too.
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -Command "$cmd = Get-Process -Id (Get-CimInstance Win32_Process -Filter ('ProcessId=' + $PID)).ParentProcessId; while ($p = Get-Process calcite -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $env:exe -and $_.StartTime -gt $cmd.StartTime }) { $p | Wait-Process; Start-Sleep 1 }" 2>nul
echo(
echo The server isn't running now. To start it again, open start.cmd or its shortcut.
"%SystemRoot%\System32\timeout.exe" /t 60 2>nul
:done
endlocal & exit /b %code%
