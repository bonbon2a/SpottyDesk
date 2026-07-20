$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Error "Bu betigin yonetici yetkileriyle calistirilmasi gerekmektedir!"
    Exit
}

$taskName = "SpottyDesk"

# Check if the task exists
$task = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue

if ($task) {
    # Stop the task if it's running
    Write-Host "SpottyDesk gorevi durduruluyor..."
    Stop-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
    
    # Also kill any node processes started by SpottyDesk to clean up completely
    # (Since we know node server.cjs runs on port 8899)
    Write-Host "SpottyDesk sunucusu kapatiliyor..."
    Get-Process -Name node -ErrorAction SilentlyContinue | Where-Object {
        $cmdline = (Get-CimInstance Win32_Process -Filter "ProcessId = $($_.Id)").CommandLine
        $cmdline -like "*server.cjs*"
    } | Stop-Process -Force -ErrorAction SilentlyContinue

    # Unregister the task
    Unregister-ScheduledTask -TaskName $taskName -Confirm:$false
    Write-Host "--------------------------------------------------------"
    Write-Host "SpottyDesk başlangıç görevi başarıyla kaldırıldı!"
    Write-Host "--------------------------------------------------------"
} else {
    Write-Host "SpottyDesk adında kayıtlı bir başlangıç görevi bulunamadı."
}
