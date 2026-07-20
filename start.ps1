# SpottyDesk Launcher (Wireless Ready & Multi-Device Support)
#  1) Starts Node backend (if not already running)
#  2) Finds local network IP for wireless connections
#  3) Handles Android USB/Wireless ADB automation or runs in Standalone Web Mode

Clear-Host
$ErrorActionPreference = 'SilentlyContinue'

$ProjectDir = $PSScriptRoot
$Port = 8899
$Url = "http://localhost:$Port"

Set-Location $ProjectDir

# Write a beautiful ASCII logo
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "             ____             _   _         ____          " -ForegroundColor Green
Write-Host "            / ___| _ __   ___| |_| |_ _   _|  _ \  ___    " -ForegroundColor Green
Write-Host "            \___ \| '_ \ / _ \ __| __| | | | | | |/ _ \   " -ForegroundColor Green
Write-Host "             ___) | |_) |  __/ |_| |_| |_| | |_| |  __/   " -ForegroundColor Green
Write-Host "            |____/| .__/ \___|\__|\__|\__, |____/ \___|   " -ForegroundColor Green
Write-Host "                  |_|                 |___/               " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "              Now Playing & Telemetry Dashboard           " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Green

# --- Get PC's Local IP Address for Wireless Connections ---
$LocalIp = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { 
    $_.IPAddress -notlike "127.*" -and 
    $_.IPAddress -notlike "169.254.*" -and 
    $_.InterfaceAlias -notlike "*Loopback*" 
}).IPAddress | Select-Object -First 1

if (-not $LocalIp) {
    $LocalIp = "127.0.0.1"
}

Write-Host "Local Dashboard URL:  http://localhost:$Port" -ForegroundColor Gray
Write-Host "Wi-Fi Dashboard URL:  http://$LocalIp:$Port" -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Green

# --- Load PHONE_PIN from .env ---
$PhonePin = ""
$EnvPath = Join-Path $ProjectDir ".env"
if (Test-Path $EnvPath) {
    foreach ($line in Get-Content $EnvPath) {
        if ($line -match '^\s*PHONE_PIN\s*=\s*(.*)\s*$') {
            $PhonePin = $Matches[1].Trim().Trim("'").Trim('"')
        }
    }
}

# --- 1) Start Node.js Backend Server ---
Write-Host "Checking if server is running on port $Port..." -ForegroundColor Gray
$portInUse = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if (-not $portInUse) {
    Write-Host "Starting SpottyDesk server..." -ForegroundColor Cyan
    Start-Process -FilePath 'node' -ArgumentList 'server.cjs' -WorkingDirectory $ProjectDir -WindowStyle Hidden `
        -RedirectStandardOutput "$ProjectDir\server.log" -RedirectStandardError "$ProjectDir\server.err.log"
    Start-Sleep -Seconds 2
} else {
    Write-Host "Server is already listening on port $Port." -ForegroundColor Green
}

# --- Find ADB Tool ---
$Adb = Get-Command adb -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source
if (-not $Adb) {
    $typicalPaths = @(
        'C:\platform-tools\adb.exe',
        "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe",
        "$env:USERPROFILE\platform-tools\adb.exe"
    )
    foreach ($path in $typicalPaths) {
        if (Test-Path $path) {
            $Adb = $path
            break
        }
    }
}

if (-not $Adb -or -not (Test-Path $Adb)) {
    Write-Host ""
    Write-Host "⚠️  ADB (Android Debug Bridge) not found." -ForegroundColor Yellow
    Write-Host "Running in Web Standalone Mode (No Android automation)." -ForegroundColor Cyan
    Write-Host "Connect any device (iPhone, iPad, Android, Tablet, PC) to:" -ForegroundColor Gray
    Write-Host "👉  http://$LocalIp:$Port  👈" -ForegroundColor Yellow
    Write-Host "==========================================================" -ForegroundColor Green
    Write-Host "Press Ctrl+C to stop the launcher."
    
    # Stay alive to keep logs writing or just idle
    while ($true) { Start-Sleep -Seconds 3600 }
    Exit
}

Write-Host "ADB detected at: $Adb" -ForegroundColor Gray
& $Adb start-server | Out-Null

# --- Clean up existing event subscriptions ---
Get-EventSubscriber -SourceIdentifier 'SpottyDeskPower' -ErrorAction SilentlyContinue | Unregister-Event
Get-EventSubscriber -SourceIdentifier 'SpottyDeskShutdown' -ErrorAction SilentlyContinue | Unregister-Event

# --- Register PC power events ---
[void][System.Reflection.Assembly]::LoadWithPartialName("Microsoft.Win32")
$sysev = [Microsoft.Win32.SystemEvents]

# Sleep/Resume Event
Register-ObjectEvent -InputObject $sysev -EventName "PowerModeChanged" -SourceIdentifier 'SpottyDeskPower' -MessageData @{ Adb = $Adb } -Action {
    param($sender, $e)
    $mode = $e.Mode.ToString()
    $adb = $Event.MessageData.Adb

    if ($mode -eq 'Suspend') {
        & $adb shell input keyevent 224 2>&1 | Out-Null
        & $adb shell monkey -p br.com.zetabit.ios_standby -c android.intent.category.LAUNCHER 1 2>&1 | Out-Null
        $script:chromeLaunched = $false
    }
    elseif ($mode -eq 'Resume') {
        $script:chromeLaunched = $false
    }
} | Out-Null

# Shutdown Event
Register-ObjectEvent -InputObject $sysev -EventName "SessionEnding" -SourceIdentifier 'SpottyDeskShutdown' -MessageData @{ Adb = $Adb } -Action {
    param($sender, $e)
    $adb = $Event.MessageData.Adb
    & $adb shell input keyevent 224 2>&1 | Out-Null
    & $adb shell monkey -p br.com.zetabit.ios_standby -c android.intent.category.LAUNCHER 1 2>&1 | Out-Null
} | Out-Null

function Get-ConnectedDevices {
    $lines = & $Adb devices | Select-Object -Skip 1 | Where-Object { $_ -match '\S' }
    $devices = @()
    foreach ($l in $lines) {
        $parts = $l -split '\s+'
        if ($parts.Count -ge 2 -and $parts[1] -eq 'device') {
            $devices += $parts[0]
        }
    }
    return $devices
}

# --- Prompt for Wireless ADB connection if no device is found ---
$devices = Get-ConnectedDevices
if ($devices.Count -eq 0) {
    Write-Host ""
    Write-Host "No Android devices connected." -ForegroundColor Yellow
    Write-Host "1) Plug in device via USB" -ForegroundColor Gray
    Write-Host "2) Or type device IP to connect via Wireless ADB (e.g. 192.168.1.150)" -ForegroundColor Gray
    Write-Host "3) Or press Enter to continue in Web Standalone Mode" -ForegroundColor Gray
    $ipInput = Read-Host "Select / Enter IP"
    
    if ($ipInput -match '^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}') {
        if ($ipInput -notmatch ':\d+$') {
            $ipInput = "$ipInput:5555"
        }
        Write-Host "Attempting wireless connection to $ipInput..." -ForegroundColor Cyan
        & $Adb connect $ipInput
        Start-Sleep -Seconds 2
        $devices = Get-ConnectedDevices
    }
}

if ($devices.Count -eq 0) {
    Write-Host ""
    Write-Host "No device selected. Running in Web Standalone Mode." -ForegroundColor Cyan
    Write-Host "You can open http://$LocalIp:$Port in any browser." -ForegroundColor Yellow
    Write-Host "==========================================================" -ForegroundColor Green
    while ($true) { Start-Sleep -Seconds 3600 }
    Exit
}

$device = $devices[0]
$isWireless = $device -match ':'

Write-Host "Selected device: $device (Wireless: $isWireless)" -ForegroundColor Green
Write-Host "Active connection monitoring started..." -ForegroundColor Gray
Write-Host "==========================================================" -ForegroundColor Green

$script:chromeLaunched = $false

while ($true) {
    $currentDevices = Get-ConnectedDevices
    if ($currentDevices -contains $device) {
        # Determine appropriate URL based on connection type
        # USB connection can use localhost (via adb reverse), wireless must use PC local IP
        if ($isWireless) {
            $targetUrl = "http://$LocalIp:$Port"
        } else {
            & $Adb -s $device reverse "tcp:$Port" "tcp:$Port" | Out-Null
            $targetUrl = "http://localhost:$Port"
        }

        # Keep screen awake on USB
        if (-not $isWireless) {
            & $Adb -s $device shell svc power stayon usb | Out-Null
        } else {
            & $Adb -s $device shell svc power stayon true | Out-Null
        }

        if (-not $script:chromeLaunched) {
            # Wake up device
            & $Adb -s $device shell input keyevent 224 | Out-Null
            Start-Sleep -Milliseconds 500

            # Dismiss keyguard
            & $Adb -s $device shell wm dismiss-keyguard | Out-Null
            & $Adb -s $device shell input swipe 500 1500 500 500 200 | Out-Null

            # PIN authentication
            if ($PhonePin) {
                Start-Sleep -Milliseconds 500
                & $Adb -s $device shell input text $PhonePin | Out-Null
                & $Adb -s $device shell input keyevent 66 | Out-Null
            }
            Start-Sleep -Milliseconds 500

            # Open Chrome to the target URL
            Write-Host "Launching Chrome on $device pointing to $targetUrl" -ForegroundColor Cyan
            & $Adb -s $device shell am start -n com.android.chrome/com.google.android.apps.chrome.Main -d "$targetUrl" | Out-Null
            
            # Set immersive control
            & $Adb -s $device shell settings put global policy_control immersive.full=com.android.chrome | Out-Null
            $script:chromeLaunched = $true
        }
    }
    else {
        Write-Host "Device disconnected. Re-scanning..." -ForegroundColor Yellow
        $script:chromeLaunched = $false
    }
    Start-Sleep -Seconds 5
}
