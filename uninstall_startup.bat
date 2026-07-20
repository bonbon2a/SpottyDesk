@echo off
title SpottyDesk Otomatik Baslangic Kaldirma
cd /d "%~dp0"

net session >nul 2>&1
if %errorLevel% == 0 (
    goto :admin
) else (
    echo ======================================================
    echo Yonetici izinleri aliniyor...
    echo ======================================================
    powershell -Command "Start-Process -FilePath '%0' -Verb RunAs"
    exit /b
)

:admin
echo ======================================================
echo SpottyDesk Otomatik Baslangic Gorevi Kaldiriliyor...
echo ======================================================
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0uninstall_startup.ps1"
echo.
echo Kapatmak icin bir tusa basin...
pause >nul
