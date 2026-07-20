$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Error "Bu betigin yonetici yetkileriyle calistirilmasi gerekmektedir!"
    Exit
}

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

# Find the node executable
$NodePath = Get-Command node -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source
if (-not $NodePath) {
    $typicalPaths = @(
        "$env:ProgramFiles\nodejs\node.exe",
        "$env:ProgramFiles(x86)\nodejs\node.exe",
        "$env:APPDATA\nvm\current\node.exe"
    )
    foreach ($path in $typicalPaths) {
        if (Test-Path $path) {
            $NodePath = $path
            break
        }
    }
}

if (-not $NodePath) {
    Write-Error "Node.js bulunamadi! Lutfen Node.js'in bilgisayarinizda kurulu oldugundan emin olun."
    Exit
}

Write-Host "Bulunan Node.js Yolu: $NodePath"
Write-Host "SpottyDesk Konumu: $ScriptDir"

# Action to execute: Run node server.cjs silently
# We launch powershell window-style hidden, which spawns node window-style hidden, so no black console windows appear on login.
$ActionArg = "-NoProfile -WindowStyle Hidden -Command ""Start-Process '$NodePath' -ArgumentList 'server.cjs' -WorkingDirectory '$ScriptDir' -WindowStyle Hidden"""
$Action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument $ActionArg -WorkingDirectory $ScriptDir

# Trigger: At Logon of any user (interactive logon)
$Trigger = New-ScheduledTaskTrigger -AtLogOn

# Principal: Run with current user credentials, interactive, with highest privileges (run as administrator)
$Principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Highest

# Settings: Allow starting on batteries, do not stop if switching to batteries, allow running indefinitely
$Settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Days 365)

# Create the task object
$Task = New-ScheduledTask -Action $Action -Trigger $Trigger -Principal $Principal -Settings $settings

# Set task priority to 3 (High CPU and I/O Priority)
$Task.Settings.Priority = 3

# Register the task
Register-ScheduledTask -TaskName "SpottyDesk" -InputObject $Task -Force

Write-Host "--------------------------------------------------------"
Write-Host "SpottyDesk yüksek öncelikli başlangıç görevi başarıyla oluşturuldu!"
Write-Host "Uygulama, oturum açıldığında arka planda otomatik olarak başlayacaktır."
Write-Host "Tarayıcınızdan http://localhost:8899 adresinden erişebilirsiniz."
Write-Host "--------------------------------------------------------"
