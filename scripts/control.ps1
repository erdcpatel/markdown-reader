<#
.SYNOPSIS
PowerShell control script to start/stop/status backend and frontend on Windows
#>
param(
    [Parameter(Mandatory=$false)]
    [string]$Command
)

$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Definition)
$PidsDir = Join-Path $Root '.pids'
$LogsDir = Join-Path $Root 'logs'
If (!(Test-Path $PidsDir)) { New-Item -ItemType Directory -Path $PidsDir | Out-Null }
If (!(Test-Path $LogsDir)) { New-Item -ItemType Directory -Path $LogsDir | Out-Null }

$BackendPidFile = Join-Path $PidsDir 'backend.pid'
$FrontendPidFile = Join-Path $PidsDir 'frontend.pid'

function Start-Backend {
    if (Test-Path $BackendPidFile) {
        $pid = Get-Content $BackendPidFile
        if (Get-Process -Id $pid -ErrorAction SilentlyContinue) {
            Write-Output "Backend already running (pid $pid)."
            return
        }
    }
    Write-Output "Starting backend..."
    if (-not $env:MARKDOWN_ROOT) { $env:MARKDOWN_ROOT = $Root }
    $startInfo = "cd `"$Root\backend`"; uvicorn main:app --host 127.0.0.1 --port 8765"
    $proc = Start-Process -FilePath powershell -ArgumentList '-NoProfile','-Command',$startInfo -PassThru -WindowStyle Hidden
    $proc.Id | Out-File -FilePath $BackendPidFile -Encoding ascii
    Write-Output "Backend started (pid $($proc.Id))."
}

function Stop-Backend {
    if (!(Test-Path $BackendPidFile)) { Write-Output "Backend pidfile not found."; return }
    $pid = Get-Content $BackendPidFile
    Stop-Process -Id $pid -ErrorAction SilentlyContinue
    Remove-Item $BackendPidFile -ErrorAction SilentlyContinue
    Write-Output "Stopped backend."
}

function Status-Backend {
    if (Test-Path $BackendPidFile) {
        $pid = Get-Content $BackendPidFile
        if (Get-Process -Id $pid -ErrorAction SilentlyContinue) {
            Write-Output "Backend running (pid $pid)."
            return
        }
    }
    Write-Output "Backend not running."
}

function Start-Frontend {
    if (Test-Path $FrontendPidFile) {
        $pid = Get-Content $FrontendPidFile
        if (Get-Process -Id $pid -ErrorAction SilentlyContinue) {
            Write-Output "Frontend already running (pid $pid)."
            return
        }
    }
    Write-Output "Starting frontend..."
    $startInfo = "cd `"$Root\frontend`"; npm run dev"
    $proc = Start-Process -FilePath powershell -ArgumentList '-NoProfile','-Command',$startInfo -PassThru -WindowStyle Hidden
    $proc.Id | Out-File -FilePath $FrontendPidFile -Encoding ascii
    Write-Output "Frontend started (pid $($proc.Id))."
}

function Stop-Frontend {
    if (!(Test-Path $FrontendPidFile)) { Write-Output "Frontend pidfile not found."; return }
    $pid = Get-Content $FrontendPidFile
    Stop-Process -Id $pid -ErrorAction SilentlyContinue
    Remove-Item $FrontendPidFile -ErrorAction SilentlyContinue
    Write-Output "Stopped frontend."
}

switch ($Command) {
    'start:backend' { Start-Backend }
    'stop:backend'  { Stop-Backend }
    'status:backend'{ Status-Backend }
    'start:frontend'{ Start-Frontend }
    'stop:frontend' { Stop-Frontend }
    default { Write-Output "Usage: control.ps1 <start:backend|stop:backend|status:backend|start:frontend|stop:frontend>" }
}
