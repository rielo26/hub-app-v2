#Requires -Version 5.1
$ErrorActionPreference = "Stop"

$root = if ($env:HUB_ROOT) { $env:HUB_ROOT.TrimEnd('\') } else { $PSScriptRoot }
Set-Location $root

Write-Host ""
Write-Host "=== HUB App v2 — Start ===" -ForegroundColor Cyan
Write-Host ""

# --- Node.js sur le PATH ---
$nodePaths = @(
    "$root\.node",
    "$env:ProgramFiles\nodejs",
    "${env:ProgramFiles(x86)}\nodejs",
    "$env:LOCALAPPDATA\Programs\nodejs",
    "$env:APPDATA\nvm\current"
)
foreach ($p in $nodePaths) {
    if (Test-Path "$p\node.exe") {
        $env:PATH = "$p;$env:PATH"
        break
    }
}
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "ERREUR : Node.js introuvable. Lance setup.bat / setup.ps1 d'abord." -ForegroundColor Red
    Read-Host "Appuie sur Entree pour quitter"
    exit 1
}

# --- pnpm ---
if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
    try { corepack enable 2>&1 | Out-Null } catch { }
}
if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
    Write-Host "ERREUR : pnpm introuvable. Lance setup.bat / setup.ps1 d'abord." -ForegroundColor Red
    Read-Host "Appuie sur Entree pour quitter"
    exit 1
}

Write-Host "Node $(node --version) / pnpm $(pnpm --version)" -ForegroundColor Green

# --- .env backend ---
$envFile = [System.IO.Path]::Combine($root, "apps", "backend", ".env")
if (-not (Test-Path $envFile)) {
    Write-Host "ERREUR : $envFile manquant. Lance setup.bat / setup.ps1 d'abord." -ForegroundColor Red
    Read-Host "Appuie sur Entree pour quitter"
    exit 1
}
Get-Content $envFile | Where-Object { $_ -match '^\s*[^#\s].+=' } | ForEach-Object {
    $parts = $_ -split '=', 2
    [System.Environment]::SetEnvironmentVariable($parts[0].Trim(), $parts[1].Trim(), 'Process')
}
Write-Host ".env charge" -ForegroundColor Green

# --- Verif node_modules ---
if (-not (Test-Path "$root\node_modules")) {
    Write-Host "node_modules absent — installation..." -ForegroundColor Yellow
    pnpm install
}

# --- Launch ---
Write-Host ""
Write-Host "Demarrage des serveurs..." -ForegroundColor Cyan
Write-Host "  Frontend : http://localhost:5173" -ForegroundColor Green
Write-Host "  Backend  : http://localhost:3001" -ForegroundColor Green
Write-Host ""
Write-Host "Ctrl+C pour arreter." -ForegroundColor Gray
Write-Host ""

Start-Process "http://localhost:5173"
pnpm dev
