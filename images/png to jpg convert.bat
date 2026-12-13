@echo off
cd /d "%~dp0"

for /r %%F in (*.png) do (
    magick "%%F" -quality 92 -define preserve-timestamp=true "%%~dpnF.jpg"
    if exist "%%~dpnF.jpg" (
        exiftool -tagsfromfile "%%F" -overwrite_original -P "%%~dpnF.jpg"
        del /q "%%F"
    )
)

echo.
echo Done! All PNGs in this folder and its subfolders were converted and cleaned up.
pause