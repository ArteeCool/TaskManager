# One-time copy of your local database and uploaded images to the production server.
# Run AFTER the first successful GitHub deploy, from the project folder:
#   powershell -ExecutionPolicy Bypass -File deploy\copy-db.ps1
# Needs: local Docker running with the `db` container, and SSH key access to the server.
param(
    [string]$Server = "root@157.90.155.85",
    [string]$RemoteDir = "/opt/taskmanager"
)
$ErrorActionPreference = "Stop"

function Invoke-Step([string]$What, [scriptblock]$Cmd) {
    Write-Host "==> $What"
    & $Cmd
    if ($LASTEXITCODE -ne 0) { throw "$What failed (exit code $LASTEXITCODE)" }
}

$root = Split-Path -Parent $PSScriptRoot
$work = Join-Path $env:TEMP "taskmanager-db-copy"

Write-Host "This REPLACES the database on $Server with your local one." -ForegroundColor Yellow
if ((Read-Host "Type 'yes' to continue") -ne "yes") { Write-Host "Cancelled."; exit 1 }

if (Test-Path $work) { Remove-Item $work -Recurse -Force }
New-Item -ItemType Directory $work | Out-Null

try {
    Invoke-Step "Dumping local database" {
        docker exec db pg_dump -U postgres -d task_manager --clean --if-exists --no-owner --no-privileges -f /tmp/taskmanager.sql
    }
    Invoke-Step "Copying dump out of container" { docker cp db:/tmp/taskmanager.sql "$work\db.sql" }
    docker exec db rm -f /tmp/taskmanager.sql | Out-Null

    Invoke-Step "Packing uploaded images" { tar.exe -czf "$work\images.tgz" -C "$root\backend\images" . }

    Invoke-Step "Uploading to server" { scp "$work\db.sql" "$work\images.tgz" "${Server}:/tmp/" }

    Invoke-Step "Restoring on server" {
        ssh $Server "bash $RemoteDir/deploy/restore-db.sh /tmp/db.sql /tmp/images.tgz; rc=`$?; rm -f /tmp/db.sql /tmp/images.tgz; exit `$rc"
    }
    Write-Host "Done." -ForegroundColor Green
}
finally {
    Remove-Item $work -Recurse -Force -ErrorAction SilentlyContinue
}
