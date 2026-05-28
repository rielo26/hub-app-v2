#Requires -Version 5.1
$ErrorActionPreference = "Stop"

# Chemin racine — via env var (bat) ou PSScriptRoot (execution directe)
$root = if ($env:HUB_ROOT) { $env:HUB_ROOT.TrimEnd('\') } else { $PSScriptRoot }
Set-Location $root

Write-Host ""
Write-Host "=== HUB App v2 — Setup ===" -ForegroundColor Cyan
Write-Host ""

# --- Node.js ---
$nodeDir = "$root\.node"
$nodePaths = @(
    "$env:ProgramFiles\nodejs",
    "${env:ProgramFiles(x86)}\nodejs",
    "$env:LOCALAPPDATA\Programs\nodejs",
    "$env:APPDATA\nvm\current",
    $nodeDir
)
foreach ($p in $nodePaths) {
    if (Test-Path "$p\node.exe") {
        $env:PATH = "$p;$env:PATH"
        break
    }
}
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    $bundledZip = "$root\_bootstrap\node-win-x64.zip"
    if (-not (Test-Path $bundledZip)) {
        Write-Host "ERREUR : Node.js absent et _bootstrap\node-win-x64.zip introuvable." -ForegroundColor Red
        Read-Host "Appuie sur Entree pour quitter"
        exit 1
    }
    Write-Host "Node.js absent — extraction depuis _bootstrap\node-win-x64.zip..." -ForegroundColor Yellow
    $tmpDir = "$env:TEMP\node-portable-extract"
    if (Test-Path $tmpDir) { Remove-Item $tmpDir -Recurse -Force }
    Expand-Archive -Path $bundledZip -DestinationPath $tmpDir -Force
    $extracted = Get-ChildItem $tmpDir -Directory | Select-Object -First 1
    if (Test-Path $nodeDir) { Remove-Item $nodeDir -Recurse -Force }
    Move-Item $extracted.FullName $nodeDir
    Remove-Item $tmpDir -Recurse -Force
    $env:PATH = "$nodeDir;$env:PATH"
    Write-Host "Node.js portable pret dans .node\" -ForegroundColor Green
}
Write-Host "Node.js $(node --version) pret" -ForegroundColor Green

# --- pnpm ---
if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
    Write-Host "Activation de pnpm via corepack..." -ForegroundColor Yellow
    try {
        corepack enable 2>&1 | Out-Null
    } catch {
        Write-Host "corepack echoue, installation via npm..." -ForegroundColor Yellow
        npm install -g pnpm --quiet
    }
}
Write-Host "pnpm $(pnpm --version) pret" -ForegroundColor Green

# --- .env backend ---
$envFile = [System.IO.Path]::Combine($root, "apps", "backend", ".env")
if (-not (Test-Path $envFile)) {
    Write-Host ""
    Write-Host "--- Configuration Grist ---" -ForegroundColor Cyan

    $gristKey = Read-Host "GRIST_API_KEY"

    $gristUrl = Read-Host "GRIST_BASE_URL [Entree = https://grist.data.atlas-sandbox.public-cloud.social.gouv.fr]"
    if ([string]::IsNullOrWhiteSpace($gristUrl)) { $gristUrl = "https://grist.data.atlas-sandbox.public-cloud.social.gouv.fr" }

    $gristDoc = Read-Host "GRIST_DOC_ID  [Entree = w34iqynTgVPmEo6orBruxW]"
    if ([string]::IsNullOrWhiteSpace($gristDoc)) { $gristDoc = "w34iqynTgVPmEo6orBruxW" }

    @"
NODE_ENV=development
PORT=3001
GRIST_BASE_URL=$gristUrl
GRIST_DOC_ID=$gristDoc
GRIST_API_KEY=$gristKey
SESSION_SECRET=dev-session-secret-at-least-32-chars!!
"@ | Set-Content $envFile -Encoding UTF8

    Write-Host ".env cree : $envFile" -ForegroundColor Green
} else {
    Write-Host ".env existant : $envFile" -ForegroundColor Green
}

# --- Charger les vars du .env dans l'environnement (tsx ne charge pas .env auto) ---
Get-Content $envFile | Where-Object { $_ -match '^\s*[^#\s].+=' } | ForEach-Object {
    $parts = $_ -split '=', 2
    $key   = $parts[0].Trim()
    $value = $parts[1].Trim()
    [System.Environment]::SetEnvironmentVariable($key, $value, 'Process')
}
Write-Host "Variables Grist chargees" -ForegroundColor Green

# --- Install ---
Write-Host ""
Write-Host "Installation des dependances..." -ForegroundColor Yellow
pnpm install

# --- Launch ---
Write-Host ""
Write-Host "Demarrage..." -ForegroundColor Cyan
Write-Host "  Frontend : http://localhost:5173" -ForegroundColor Green
Write-Host "  Backend  : http://localhost:3001" -ForegroundColor Green
Write-Host ""
Write-Host "Ctrl+C pour arreter." -ForegroundColor Gray
Write-Host ""

Start-Process "http://localhost:5173"
pnpm dev
