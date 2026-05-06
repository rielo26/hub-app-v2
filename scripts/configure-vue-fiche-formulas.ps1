# Configure les colonnes formules de VUE_FICHE_Produit via l'API Grist.
# Usage : .\scripts\configure-vue-fiche-formulas.ps1
# Prerequis : GRIST_BASE_URL, GRIST_DOC_ID, GRIST_API_KEY dans l'environnement ou .env

param(
  [string]$BaseUrl = $env:GRIST_BASE_URL,
  [string]$DocId = $env:GRIST_DOC_ID,
  [string]$ApiKey = $env:GRIST_API_KEY
)

if (-not $BaseUrl -or -not $DocId -or -not $ApiKey) {
  # Essayer de lire .env
  $envFile = Join-Path $PSScriptRoot ".." "apps" "backend" ".env"
  if (Test-Path $envFile) {
    foreach ($line in Get-Content $envFile) {
      if ($line -match '^([^#=]+)=(.*)$') {
        $k = $Matches[1].Trim()
        $v = $Matches[2].Trim()
        if (-not $BaseUrl -and $k -eq "GRIST_BASE_URL") { $BaseUrl = $v }
        if (-not $DocId -and $k -eq "GRIST_DOC_ID") { $DocId = $v }
        if (-not $ApiKey -and $k -eq "GRIST_API_KEY") { $ApiKey = $v }
      }
    }
  }
}

if (-not $BaseUrl -or -not $DocId -or -not $ApiKey) {
  Write-Error "GRIST_BASE_URL, GRIST_DOC_ID et GRIST_API_KEY sont requis."
  exit 1
}

$BaseUrl = $BaseUrl.TrimEnd("/")
$tableId = "VUE_FICHE_Produit"
$headers = @{ Authorization = "Bearer $ApiKey"; "Content-Type" = "application/json" }
$colsUrl = "$BaseUrl/api/docs/$DocId/tables/$tableId/columns"

# Colonnes formules a configurer : id -> formule Grist
$formulas = [ordered]@{
  Nom_projet                   = '$Produit.Nom_projet'
  Contexte_projet              = '$Produit.Contexte_projet'
  Enjeux_projet                = '$Produit.Enjeux_projet'
  Acteurs_projet               = '$Produit.Acteurs_projet'
  Equipe_metier                = '$Produit.Equipe_metier'
  Product_manager              = '$Produit.Product_manager'
  Acteurs_metier_SI_applicatif = '$Produit.Acteurs_metier_SI_applicatif'
  Product_owner                = '$Produit.Product_owner'
  Designer                     = '$Produit.Designer'
  Architecte_SI                = '$Produit.Architecte_SI'
  Developpeur                  = '$Produit.Developpeur'
  Production                   = '$Produit.Production'
  statut                       = '$Produit.statut'
  source_fields                = '$Produit.source_fields'
}

Write-Host "Recuperation des colonnes existantes de $tableId..."
$existing = (Invoke-RestMethod -Uri $colsUrl -Headers $headers).columns | ForEach-Object { $_.id }

$toCreate = @()
$toPatch = @()

foreach ($id in $formulas.Keys) {
  $col = @{
    id = $id
    fields = @{ formula = $formulas[$id]; isFormula = $true; type = "Text" }
  }
  if ($existing -contains $id) { $toPatch += $col }
  else { $toCreate += $col }
}

if ($toCreate.Count -gt 0) {
  Write-Host "Creation de $($toCreate.Count) colonnes formules..."
  $body = @{ columns = $toCreate } | ConvertTo-Json -Depth 6
  Invoke-RestMethod -Method Post -Uri $colsUrl -Headers $headers -Body $body | Out-Null
  $toCreate | ForEach-Object { Write-Host "  + $($_.id)" }
}

if ($toPatch.Count -gt 0) {
  Write-Host "Mise a jour de $($toPatch.Count) colonnes existantes en formules..."
  $body = @{ columns = $toPatch } | ConvertTo-Json -Depth 6
  Invoke-RestMethod -Method Patch -Uri $colsUrl -Headers $headers -Body $body | Out-Null
  $toPatch | ForEach-Object { Write-Host "  ~ $($_.id)" }
}

Write-Host ""
Write-Host "Verification - lecture de 3 enregistrements VUE_FICHE..."
$records = (Invoke-RestMethod -Uri "$BaseUrl/api/docs/$DocId/tables/$tableId/records" -Headers $headers).records
$sample = $records | Select-Object -First 3
foreach ($r in $sample) {
  Write-Host "  id=$($r.id) Produit=$($r.fields.Produit) Nom_projet=$($r.fields.Nom_projet) Product_owner=$($r.fields.Product_owner)"
}

Write-Host ""
Write-Host "Termine. Si Nom_projet et Product_owner sont vides, verifier que le champ Produit (reference) est renseigne pour ces lignes."
