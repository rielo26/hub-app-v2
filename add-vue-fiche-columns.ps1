$GRIST_BASE_URL = "http://localhost:47478"
$GRIST_DOC_ID   = "nceSTA66Ku4mkG327FrE4e"
$GRIST_API_KEY  = "6f840e4b3417558acaf43121d86494b0ac7ffd3d"
$TABLE_ID       = "VUE_FICHE_Produit"

$headers = @{
    Authorization  = "Bearer $GRIST_API_KEY"
    "Content-Type" = "application/json"
}

# 1. Colonnes existantes
$existingResp = Invoke-RestMethod `
    -Uri "$GRIST_BASE_URL/api/docs/$GRIST_DOC_ID/tables/$TABLE_ID/columns" `
    -Headers $headers `
    -Method GET

$existingIds = $existingResp.columns | ForEach-Object { $_.id }
Write-Host "Colonnes existantes : $($existingIds -join ', ')"

# 2. Colonnes à ajouter
$toAdd = @(
    @{ id = "Enjeux_projet";                 label = "Enjeux projet" },
    @{ id = "Acteurs_projet";                label = "Acteurs projet" },
    @{ id = "Equipe_metier";                 label = "Equipe metier" },
    @{ id = "Product_manager";               label = "Product manager" },
    @{ id = "Acteurs_metier_SI_applicatif";  label = "Acteurs metier SI applicatif" },
    @{ id = "Product_owner";                 label = "Product owner" },
    @{ id = "Designer";                      label = "Designer" },
    @{ id = "Architecte_SI";                 label = "Architecte SI" },
    @{ id = "Developpeur";                   label = "Developpeur" },
    @{ id = "Production";                    label = "Production" }
)

$missing = $toAdd | Where-Object { $existingIds -notcontains $_.id }

if ($missing.Count -eq 0) {
    Write-Host "Toutes les colonnes sont deja presentes."
    exit 0
}

Write-Host "Colonnes a ajouter : $($missing.id -join ', ')"

# 3. Ajout via l'API Grist
$body = @{
    columns = @($missing | ForEach-Object {
        @{
            id     = $_.id
            fields = @{ label = $_.label; type = "Text" }
        }
    })
} | ConvertTo-Json -Depth 5

$result = Invoke-RestMethod `
    -Uri "$GRIST_BASE_URL/api/docs/$GRIST_DOC_ID/tables/$TABLE_ID/columns" `
    -Headers $headers `
    -Method POST `
    -Body $body

Write-Host "Colonnes ajoutees : $($result.columns -join ', ')"
