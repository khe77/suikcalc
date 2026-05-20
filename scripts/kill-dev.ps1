# Force-kill orphaned Electron/Vite processes left over after `npm run dev`.
#
# On Windows, SIGINT to the `concurrently`-spawned parent does NOT propagate
# to the Electron and Vite child processes — they survive past the npm exit
# and hold port 3000. The next `npm run dev` then fails with "Port 3000 is
# already in use" because of `strictPort: true`.
#
# Usage: npm run kill-dev
#        or directly: powershell -File scripts/kill-dev.ps1

$ErrorActionPreference = 'SilentlyContinue'

# 1. Reap any Electron processes.
$electronCount = (Get-Process electron -ErrorAction SilentlyContinue | Measure-Object).Count
if ($electronCount -gt 0) {
    Stop-Process -Name electron -Force
    Write-Host ("Killed {0} electron.exe process(es)." -f $electronCount)
}

# 2. Find any Node still bound to port 3000 (usually the Vite dev server) and reap it.
$port3000 = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if ($port3000) {
    $pids = $port3000 | Select-Object -ExpandProperty OwningProcess -Unique
    foreach ($pid in $pids) {
        Stop-Process -Id $pid -Force
        Write-Host ("Killed PID {0} (was holding port 3000)." -f $pid)
    }
}

# 3. Confirm port 3000 is released.
$still = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if ($still) {
    Write-Warning "Port 3000 still LISTENING after cleanup — investigate manually."
    exit 1
}
else {
    Write-Host 'Port 3000 is free. Safe to run: npm run dev'
}
