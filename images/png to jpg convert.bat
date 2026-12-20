@echo off
cd /d "%~dp0"

where magick >nul 2>&1 || (
    echo ERROR: ImageMagick "magick" was not found in PATH.
    pause
    exit /b 1
)
where exiftool >nul 2>&1 || (
    echo ERROR: "exiftool" was not found in PATH.
    pause
    exit /b 1
)

set "SNIPPET=%~dp0posts_snippet.txt"

echo [1/4] Converting PNGs to full-res JPGs...
for /r %%F in (*.png) do call :convert_png "%%F"

echo [2/4] Renaming images to "folder name - number.jpg"...
for %%I in (".") do call :process_folder "%%~fI"
for /r /d %%D in (*) do call :process_folder "%%D"

echo [3/4] Generating web-sized previews (preserving EXIF)...
for /r %%F in (*.jpg *.jpeg) do call :make_web "%%F"

echo [4/4] Writing posts.js snippets to posts_snippet.txt...
> "%SNIPPET%" echo // Auto-generated post blocks — copy what you need into js/posts.js
>> "%SNIPPET%" echo.
for %%I in (".") do call :generate_snippet "%%~fI"
for /r /d %%D in (*) do call :generate_snippet "%%D"

echo.
echo Done! Web previews updated and snippets saved to:
echo   %SNIPPET%
pause
exit /b

:convert_png
echo "%~dp1" | find /i "\web\" >nul
if not errorlevel 1 exit /b

magick "%~1" -quality 92 -define preserve-timestamp=true "%~dpn1.jpg"
if exist "%~dpn1.jpg" (
    exiftool -overwrite_original -P -tagsfromfile "%~1" -all:all -icc_profile "%~dpn1.jpg" >nul
    if not errorlevel 1 del /q "%~1"
)
exit /b

:process_folder
if /i "%~nx1"=="web" exit /b
echo "%~1\" | find /i "\web\" >nul
if not errorlevel 1 exit /b

pushd "%~1" || exit /b
for /f "delims=" %%F in ('dir /b /a-d /on *.jpg *.jpeg 2^>nul') do (
    call :rename_if_needed "%%F" "%~nx1"
)
popd
exit /b

:rename_if_needed
setlocal disabledelayedexpansion
set "FILE=%~1"
set "NAME=%~n1"
set "EXT=%~x1"
set "FOLDER=%~2"
setlocal enabledelayedexpansion

:: Skip if already named "<folder name> - <number>.jpg"
if /i "!EXT!"==".jpg" (
    for /f "delims=" %%P in ("!FOLDER! - ") do set "REST=!NAME:%%P=!"
    if /i "!NAME!"=="!FOLDER! - !REST!" (
        set "NON_DIGITS="
        for /f "delims=0123456789" %%C in ("!REST!") do set "NON_DIGITS=%%C"
        if defined REST if not defined NON_DIGITS (
            exit /b
        )
    )
)

:: Find the next unused number (001, 002, 003...)
set /a NUM=1
:find_slot
if !NUM! LSS 1000 (
    set "PAD=00!NUM!"
    set "PAD=!PAD:~-3!"
) else (
    set "PAD=!NUM!"
)
set "TARGET=!FOLDER! - !PAD!.jpg"
if exist "!TARGET!" (
    set /a NUM+=1
    goto :find_slot
)

echo   Renaming "!FILE!" -^> "!TARGET!"
ren "!FILE!" "!TARGET!"
exit /b

:make_web
setlocal
echo "%~dp1" | find /i "\web\" >nul
if not errorlevel 1 exit /b

set "WEBDIR=%~dp1web"
set "WEBFILE=%WEBDIR%\%~n1.jpg"

if exist "%WEBFILE%" exit /b
if not exist "%WEBDIR%" mkdir "%WEBDIR%"

echo   Creating web preview: "%~nx1"
magick "%~1" -auto-orient -resize "1800x1800>" -sampling-factor 4:2:0 -interlace Plane -quality 82 -define jpeg:optimize-coding=true -define preserve-timestamp=true "%WEBFILE%"
if exist "%WEBFILE%" (
    exiftool -overwrite_original -P -all= --icc_profile:all -tagsfromfile "%~1" -all:all -icc_profile --gps:all --thumbnailimage -Orientation#=1 "%WEBFILE%" >nul
)
exit /b

:generate_snippet
setlocal
if /i "%~nx1"=="web" exit /b
echo "%~1\" | find /i "\web\" >nul
if not errorlevel 1 exit /b

pushd "%~1" || exit /b
dir /b /a-d *.jpg *.jpeg >nul 2>&1
if errorlevel 1 (
    popd
    exit /b
)

set "FOLDER=%~nx1"
if /i "%FOLDER%"=="images" (
    set "PREFIX=images"
) else (
    set "PREFIX=images/%FOLDER%"
)

>> "%SNIPPET%" echo   {
>> "%SNIPPET%" echo     title: "%FOLDER%",
>> "%SNIPPET%" echo     date: "%FOLDER%",
>> "%SNIPPET%" echo     tags: ["Tag"],
>> "%SNIPPET%" echo     description: "",
>> "%SNIPPET%" echo     images: [
for /f "delims=" %%F in ('dir /b /a-d /on *.jpg *.jpeg 2^>nul') do (
    >> "%SNIPPET%" echo       {
    >> "%SNIPPET%" echo         src: "%PREFIX%/%%F",
    >> "%SNIPPET%" echo       },
)
>> "%SNIPPET%" echo     ]
>> "%SNIPPET%" echo   },
>> "%SNIPPET%" echo.

popd
exit /b