# SpottyDesk launcher:
#  1) Node backend'i baslatir (zaten calisiyorsa dokunmaz)
#  2) Telefon USB'den baglaninca adb reverse kurar, ekrani acik tutar, Chrome'u acar
#  3) Kablo cikip tekrar takilinca kopruyu otomatik yeniden kurar
$ErrorActionPreference = 'SilentlyContinue'

$ProjectDir = $PSScriptRoot
$Port = 8899
$Adb = 'C:\platform-tools\adb.exe'
$Url = "http://localhost:$Port"

Set-Location $ProjectDir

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
        # PC going to sleep: launch StandBy app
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
    # PC shutting down: launch StandBy app
    & $adb shell input keyevent 224 2>&1 | Out-Null
    & $adb shell monkey -p br.com.zetabit.ios_standby -c android.intent.category.LAUNCHER 1 2>&1 | Out-Null
} | Out-Null

# --- 1) backend ---
$portInUse = Get-NetTCPConnection -LocalPort $Port -State Listen
if (-not $portInUse) {
    Start-Process -FilePath 'node' -ArgumentList 'server.cjs' -WorkingDirectory $ProjectDir -WindowStyle Hidden `
        -RedirectStandardOutput "$ProjectDir\server.log" -RedirectStandardError "$ProjectDir\server.err.log"
    Start-Sleep -Seconds 2
}

# --- 2+3) telefon dongusu ---
& $Adb start-server | Out-Null

function Get-DeviceState {
    $lines = & $Adb devices | Select-Object -Skip 1 | Where-Object { $_ -match '\S' }
    foreach ($l in $lines) {
        $parts = $l -split '\s+'
        if ($parts.Count -ge 2) { return $parts[1] }  # device | unauthorized | offline
    }
    return 'none'
}

$script:chromeLaunched = $false
while ($true) {
    $state = Get-DeviceState
    if ($state -eq 'device') {
        # reverse her turda tazelenir: adb resetlenince sessizce dusuyor,
        # transition takibi kacirabiliyor. Komut idempotent, maliyeti yok.
        & $Adb reverse "tcp:$Port" "tcp:$Port" | Out-Null
        & $Adb shell svc power stayon usb | Out-Null
        if (-not $script:chromeLaunched) {
            # Wake up phone screen
            & $Adb shell input keyevent 224 | Out-Null
            Start-Sleep -Milliseconds 500

            # Dismiss keyguard
            & $Adb shell wm dismiss-keyguard | Out-Null
            & $Adb shell input swipe 500 1500 500 500 200 | Out-Null

            # Enter PIN if configured
            if ($PhonePin) {
                Start-Sleep -Milliseconds 500
                & $Adb shell input text $PhonePin | Out-Null
                & $Adb shell input keyevent 66 | Out-Null
            }
            Start-Sleep -Milliseconds 500

            # Chrome tam ekran modunu aktif et
            & $Adb shell settings put global policy_control immersive.full=com.android.chrome | Out-Null
            $script:chromeLaunched = $true
        }
    }
    else {
        $script:chromeLaunched = $false
    }
    Start-Sleep -Seconds 5
}
