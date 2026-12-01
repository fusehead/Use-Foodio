@echo off
setlocal enabledelayedexpansion
rem Run this from the project folder (the one that contains "src" and "deleted_files.txt").
if not exist src (
  echo Run this inside the Foodio project folder, the one that contains "src".
  pause
  exit /b 1
)
if not exist deleted_files.txt (
  echo deleted_files.txt is missing from this folder.
  pause
  exit /b 1
)
set /a count=0
for /f "usebackq delims=" %%f in ("deleted_files.txt") do (
  set "p=%%f"
  set "p=!p:/=\!"
  if exist "!p!" (
    del /q "!p!"
    set /a count+=1
  )
)
rem Remove the old duplicate folders only if they are now empty
for %%d in (account admin auth legal partner rider) do (
  if exist "src\%%d" rd "src\%%d" 2>nul
)
echo.
echo Deleted !count! old file(s). The files in src\pages, src\components, src\services and the rest were not touched.
pause
