@echo off
setlocal DisableDelayedExpansion
set "exe=%~dp0calcite.exe"
if exist "%exe%" goto run
if not exist "%exe%.swapping" goto missing
if not exist "%exe%.kept" goto missing
if exist "%exe%.kept\" goto missing
ren "%exe%.kept" "calcite.exe"
if errorlevel 1 exit /b 1

:run
"%exe%" %*
exit /b %errorlevel%

:missing
echo Cannot find "%exe%" or recover it from an interrupted update. 1>&2
exit /b 1
