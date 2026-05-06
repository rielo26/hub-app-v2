# ==============================================================================
# SCRIPT CENTRALISATEUR v28 - SYNC SDPC + RAPPROCHEMENT CATALOGUE
# ==============================================================================

$Config = @{
    ApiKey      = "0d78aa2305d17fd2e74745a6fbfc6c50a2194990"
    Server      = "https://grist.numerique.gouv.fr/api"
    SrcDoc      = "vjbmAgqvttQH"
    SrcTable    = "Produits_SDPC"
    LocalApiKey = "6f840e4b3417558acaf43121d86494b0ac7ffd3d"
    LocalServer = "http://localhost:47478/api"
    TgtDoc      = "nceSTA66Ku4mkG327FrE4e"
}

$Headers = @{
    "Authorization" = "Bearer $($Config.LocalApiKey)"
    "Content-Type"  = "application/json"
}

$ScriptVersion = "2026-04-23-synchro-v44-idempotent-sdpc-sync-fixed"

function Normalize-Key {
    param([string]$Value)
    if ([string]::IsNullOrWhiteSpace($Value)) { return "" }
    $normalized = $Value -replace [char]0xA0, ' '
    $normalized = $normalized -replace "[^ -~]", ""
    $normalized = $normalized -replace "[`']", "'"
    $normalized = $normalized -replace '\s+', ' '
    return $normalized.Trim().ToUpper()
}

function Transliterate-Accents {
    param([string]$Value)
    $decomposed = $Value.Normalize([System.Text.NormalizationForm]::FormKD)
    $sb = [System.Text.StringBuilder]::new()
    foreach ($c in $decomposed.ToCharArray()) {
        if ([int]$c -lt 128) { [void]$sb.Append($c) }
    }
    return $sb.ToString()
}

function Normalize-HeaderKey {
    param([string]$Value)
    if ([string]::IsNullOrWhiteSpace($Value)) { return "" }
    return (((Transliterate-Accents $Value) -replace '[^A-Za-z0-9]', '').Trim().ToUpper())
}

function Get-RowField {
    param(
        $Row,
        [string[]]$Aliases
    )
    if (-not $Row) { return $null }

    $propertyMap = @{}
    foreach ($prop in $Row.PSObject.Properties) {
        $propertyMap[(Normalize-HeaderKey $prop.Name)] = $prop.Name
    }

    foreach ($alias in $Aliases) {
        $normalized = Normalize-HeaderKey $alias
        if ($propertyMap.ContainsKey($normalized)) {
            return [string]$Row.($propertyMap[$normalized])
        }
    }

    return $null
}

function Get-Records {
    param([string]$TableId)
    $url = "$($Config.LocalServer)/docs/$($Config.TgtDoc)/tables/$TableId/records"
    return ((Invoke-WebRequest -UseBasicParsing -Uri $url -Headers $Headers).Content | ConvertFrom-Json).records
}

$ChunkSize = 20

function Send-RecordChunks {
    param(
        [string]$TableId,
        [array]$Records,
        [string]$Method
    )
    if (-not $Records -or -not $Records.Count) { return }
    $url = "$($Config.LocalServer)/docs/$($Config.TgtDoc)/tables/$TableId/records"
    for ($i = 0; $i -lt $Records.Count; $i += $ChunkSize) {
        $end = [Math]::Min($i + $ChunkSize - 1, $Records.Count - 1)
        $chunk = $Records[$i..$end]
        $json = @{ records = @($chunk) } | ConvertTo-Json -Depth 10 -Compress
        try {
            Invoke-WebRequest -UseBasicParsing -Uri $url -Headers $Headers -Method $Method -Body ([System.Text.Encoding]::UTF8.GetBytes($json)) | Out-Null
        } catch {
            $errText = Get-WebErrorText $_
            Write-Host "  [ERREUR chunk $i-$end $Method $TableId] : $errText" -ForegroundColor Red
            $r0 = $chunk[0]
            Write-Host "  Record id=$($r0.id) champs : $(($r0.fields | ConvertTo-Json -Depth 3 -Compress))" -ForegroundColor Yellow
            throw $_
        }
    }
}

function Patch-Records {
    param(
        [string]$TableId,
        [array]$Records
    )
    if (-not $Records -or -not $Records.Count) { return }
    $groups = @{}
    foreach ($record in $Records) {
        $fieldNames = @($record.fields.Keys | Sort-Object)
        $signature = $fieldNames -join "|"
        if (-not $groups.ContainsKey($signature)) {
            $groups[$signature] = @()
        }
        $groups[$signature] += $record
    }
    foreach ($signature in $groups.Keys) {
        Send-RecordChunks -TableId $TableId -Records $groups[$signature] -Method "Patch"
    }
}

function Create-Records {
    param(
        [string]$TableId,
        [array]$Records
    )
    if (-not $Records -or -not $Records.Count) { return }
    Send-RecordChunks -TableId $TableId -Records $Records -Method "Post"
}

function Delete-Records {
    param(
        [string]$TableId,
        [array]$Ids,
        [int]$ChunkSize = 100
    )
    if (-not $Ids -or -not $Ids.Count) { return }
    $items = @($Ids | Where-Object { $null -ne $_ } | Sort-Object -Unique)
    if (-not $items -or -not $items.Count) { return }

    $url = "$($Config.LocalServer)/docs/$($Config.TgtDoc)/tables/$TableId/data/delete"
    for ($i = 0; $i -lt $items.Count; $i += $ChunkSize) {
        $end = [Math]::Min($i + $ChunkSize - 1, $items.Count - 1)
        $chunk = @($items[$i..$end])
        $json = ConvertTo-Json -InputObject $chunk -Depth 10 -Compress
        try {
            Invoke-WebRequest -UseBasicParsing -Uri $url -Headers $Headers -Method Post -Body ([System.Text.Encoding]::UTF8.GetBytes($json)) | Out-Null
        } catch {
            Write-Host "  [ERREUR delete $TableId] : $(Get-WebErrorText $_)" -ForegroundColor Red
            throw $_
        }
    }
}

function Get-ColumnMap {
    param([string]$TableId)
    $url = "$($Config.LocalServer)/docs/$($Config.TgtDoc)/tables/$TableId/columns"
    $cols = ((Invoke-WebRequest -UseBasicParsing -Uri $url -Headers $Headers).Content | ConvertFrom-Json).columns
    $map = @{}
    foreach ($col in $cols) {
        $map[[string]$col.id] = $col
    }
    return $map
}

function Format-ColumnIdList {
    param([hashtable]$ColumnMap)
    if (-not $ColumnMap -or -not $ColumnMap.Count) { return "(aucune)" }
    return (($ColumnMap.Keys | Sort-Object) -join ", ")
}

function Format-ColumnDetails {
    param([hashtable]$ColumnMap)
    if (-not $ColumnMap -or -not $ColumnMap.Count) { return "(aucune)" }
    return (($ColumnMap.Keys | Sort-Object | ForEach-Object {
        $column = $ColumnMap[$_]
        $fields = $column.fields
        $type = ""
        $isFormula = ""
        $label = ""
        if ($fields) {
            $type = [string]$fields.type
            $isFormula = [string]$fields.isFormula
            $label = [string]$fields.label
        }
        ("{0}:type={1}:isFormula={2}:label={3}" -f $_, $type, $isFormula, $label)
    }) -join ", ")
}

function Ensure-Column {
    param(
        [string]$TableId,
        [string]$ColumnId,
        [string]$Type = "Text"
    )
    $cols = Get-ColumnMap -TableId $TableId
    if ($cols.ContainsKey($ColumnId)) {
        if ($cols[$ColumnId].fields.isFormula -eq $true) {
            Remove-Column -TableId $TableId -ColumnId $ColumnId
        } else {
            return $true
        }
    }

    $url = "$($Config.LocalServer)/docs/$($Config.TgtDoc)/tables/$TableId/columns"
    $payload = @{
        columns = @(
            @{
                id = $ColumnId
                fields = @{
                    label     = $ColumnId
                    type      = $Type
                    isFormula = $false
                    formula   = ""
                }
            }
        )
    } | ConvertTo-Json -Depth 10 -Compress
    Invoke-WebRequest -UseBasicParsing -Uri $url -Headers $Headers -Method Post -Body ([System.Text.Encoding]::UTF8.GetBytes($payload)) | Out-Null
    $colsAfter = Get-ColumnMap -TableId $TableId
    if (-not $colsAfter.ContainsKey($ColumnId)) {
        $actualIds = ($colsAfter.Keys | Sort-Object) -join ", "
        throw "Ensure-Column: Grist n'a pas cree la colonne '$ColumnId' dans '$TableId'. ColIds reels : $actualIds"
    }
    return $true
}

function Get-TableIds {
    $url = "$($Config.LocalServer)/docs/$($Config.TgtDoc)/tables"
    $tables = ((Invoke-WebRequest -UseBasicParsing -Uri $url -Headers $Headers).Content | ConvertFrom-Json).tables
    return $tables | ForEach-Object { $_.id }
}

function Rename-Table {
    param([string]$OldId, [string]$NewId)
    $applyUrl = "$($Config.LocalServer)/docs/$($Config.TgtDoc)/apply"
    $payload = ConvertTo-Json -Depth 10 -Compress -InputObject @(
        ,@("RenameTable", $OldId, $NewId)
    )
    Invoke-WebRequest -UseBasicParsing -Uri $applyUrl -Headers $Headers -Method Post -Body ([System.Text.Encoding]::UTF8.GetBytes($payload)) | Out-Null
}

function Rename-Column {
    param([string]$TableId, [string]$OldColId, [string]$NewColId)
    if ($OldColId -eq $NewColId) { return $true }

    $colMap = Get-ColumnMap -TableId $TableId
    if (-not $colMap.ContainsKey($OldColId)) { return $true }
    if ($colMap.ContainsKey($NewColId)) { return $false }

    $applyUrl = "$($Config.LocalServer)/docs/$($Config.TgtDoc)/apply"
    $payload = ConvertTo-Json -Depth 10 -Compress -InputObject @(
        ,@("RenameColumn", $TableId, $OldColId, $NewColId)
    )
    try {
        Invoke-WebRequest -UseBasicParsing -Uri $applyUrl -Headers $Headers -Method Post -Body ([System.Text.Encoding]::UTF8.GetBytes($payload)) | Out-Null
    } catch {
        Write-Host "    [WARN] RenameColumn a echoue : $(Get-WebErrorText $_)" -ForegroundColor Yellow
        return $false
    }

    $after = Get-ColumnMap -TableId $TableId
    return ($after.ContainsKey($NewColId) -and -not $after.ContainsKey($OldColId))
}

function Ensure-Table {
    param(
        [string]$TableId,
        [string]$Label = ""
    )
    $url = "$($Config.LocalServer)/docs/$($Config.TgtDoc)/tables"
    try {
        $tables = ((Invoke-WebRequest -UseBasicParsing -Uri $url -Headers $Headers).Content | ConvertFrom-Json).tables
        $exists = $tables | Where-Object { $_.id -eq $TableId }
        if ($exists) { return $true }
    } catch { }

    # Grist n'accepte pas de colonnes vides via POST /tables; on utilise /apply.
    $applyUrl = "$($Config.LocalServer)/docs/$($Config.TgtDoc)/apply"
    $payload = ConvertTo-Json -Depth 10 -Compress -InputObject @(
        ,@("AddTable", $TableId, @())
    )
    try {
        Invoke-WebRequest -UseBasicParsing -Uri $applyUrl -Headers $Headers -Method Post -Body ([System.Text.Encoding]::UTF8.GetBytes($payload)) | Out-Null
        Write-Host "  -> Table $TableId creee." -ForegroundColor Green
    } catch {
        Write-Host "  [WARN] Table $TableId : $(Get-WebErrorText $_)" -ForegroundColor Yellow
    }
    return $true
}

function Sanitize-ColumnId {
    param([string]$Header)
    if ([string]::IsNullOrWhiteSpace($Header)) { return "col_unknown" }
    $s = (Transliterate-Accents $Header) -replace '[^A-Za-z0-9]', '_'
    $s = $s -replace '_+', '_'
    $s = $s.Trim('_')
    if ($s -match '^[0-9]') { $s = "col_$s" }
    if ([string]::IsNullOrWhiteSpace($s)) { return "col_unknown" }
    return $s
}

function Get-BrutHeaderRenameRules {
    param([hashtable]$CsvColMap)
    $rules = @()
    $seen = @{}
    foreach ($newColId in $CsvColMap.Keys) {
        $originalHeader = $CsvColMap[$newColId]
        $legacyId = $originalHeader -replace '[^A-Za-z0-9]', '_' -replace '_+', '_'
        $legacyId = $legacyId.Trim('_')
        if ($legacyId -match '^[0-9]') { $legacyId = "col_$legacyId" }
        if ([string]::IsNullOrWhiteSpace($legacyId)) { $legacyId = "col_unknown" }
        if ($legacyId -ne $newColId) {
            $key = "$legacyId->$newColId"
            if (-not $seen.ContainsKey($key)) {
                $seen[$key] = $true
                $rules += @{ Old = $legacyId; New = $newColId; Reason = "accent dans '$originalHeader'" }
            }
        }
    }
    return $rules
}

function Remove-Column {
    param([string]$TableId, [string]$ColumnId)
    $url = "$($Config.LocalServer)/docs/$($Config.TgtDoc)/tables/$TableId/columns/$ColumnId"
    Invoke-WebRequest -UseBasicParsing -Uri $url -Headers $Headers -Method Delete | Out-Null
}

function Copy-LegacyColumnValues {
    param(
        [string]$TableId,
        [string]$OldColId,
        [string]$NewColId
    )

    $records = Get-Records -TableId $TableId
    $updates = @()
    $copiedCount = 0
    $sameCount = 0
    $conflictCount = 0
    $emptyCount = 0

    foreach ($record in $records) {
        $fieldNames = @($record.fields.PSObject.Properties.Name)
        if ($fieldNames -notcontains $OldColId) { continue }

        $oldValue = $record.fields.$OldColId
        if ([string]::IsNullOrWhiteSpace([string]$oldValue)) {
            $emptyCount++
            continue
        }

        $hasNewValue = $fieldNames -contains $NewColId
        $newValue = $null
        if ($hasNewValue) { $newValue = $record.fields.$NewColId }

        if ([string]::IsNullOrWhiteSpace([string]$newValue)) {
            $fields = @{}
            $fields[$NewColId] = $oldValue
            $updates += @{ id = $record.id; fields = $fields }
            $copiedCount++
        } elseif ([string]$newValue -eq [string]$oldValue) {
            $sameCount++
        } else {
            $conflictCount++
        }
    }

    if ($updates.Count -gt 0) {
        Patch-Records -TableId $TableId -Records $updates
    }

    Write-Host "    Valeurs $OldColId -> $NewColId : copies=$copiedCount identiques=$sameCount conflits=$conflictCount vides=$emptyCount" -ForegroundColor DarkGray
    return @{
        Copied = $copiedCount
        Same = $sameCount
        Conflicts = $conflictCount
        Empty = $emptyCount
    }
}

function Repair-LegacyBrutColumns {
    param(
        [string]$TableId,
        [array]$Rules
    )

    Write-Host "  -> Verification colonnes existantes avant migration : $(Format-ColumnIdList (Get-ColumnMap -TableId $TableId))" -ForegroundColor DarkGray
    foreach ($rule in $Rules) {
        $oldColId = [string]$rule.Old
        $newColId = [string]$rule.New
        $colMap = Get-ColumnMap -TableId $TableId
        $oldExists = $colMap.ContainsKey($oldColId)
        $newExists = $colMap.ContainsKey($newColId)

        Write-Host "    Regle $oldColId -> $newColId : oldExists=$oldExists newExists=$newExists ($($rule.Reason))" -ForegroundColor DarkGray
        if (-not $oldExists) {
            continue
        }

        if (-not $newExists) {
            $renamed = Rename-Column -TableId $TableId -OldColId $oldColId -NewColId $newColId
            $colMap = Get-ColumnMap -TableId $TableId
            if ($renamed -and $colMap.ContainsKey($newColId) -and -not $colMap.ContainsKey($oldColId)) {
                continue
            }

            Write-Host "    Rename impossible ou non confirme; creation de $newColId puis copie des valeurs." -ForegroundColor Yellow
            Ensure-Column -TableId $TableId -ColumnId $newColId | Out-Null
        }

        $copyResult = Copy-LegacyColumnValues -TableId $TableId -OldColId $oldColId -NewColId $newColId
        if ([int]$copyResult.Conflicts -gt 0) {
            Write-Host "    [WARN] Ancienne colonne conservee : $TableId.$oldColId contient des valeurs differentes de $newColId." -ForegroundColor Yellow
            continue
        }

        try {
            Remove-Column -TableId $TableId -ColumnId $oldColId
            $afterDelete = Get-ColumnMap -TableId $TableId
            if ($afterDelete.ContainsKey($oldColId)) {
                Write-Host "    [WARN] Suppression non confirmee pour $TableId.$oldColId." -ForegroundColor Yellow
            } else {
                Write-Host "    Ancienne colonne supprimee : $TableId.$oldColId" -ForegroundColor Green
            }
        } catch {
            Write-Host "    [WARN] Suppression de $TableId.$oldColId impossible : $(Get-WebErrorText $_)" -ForegroundColor Yellow
        }
    }
    Write-Host "  -> Verification colonnes existantes apres migration : $(Format-ColumnIdList (Get-ColumnMap -TableId $TableId))" -ForegroundColor DarkGray
}

function Join-Sources {
    param(
        [string]$CurrentSource,
        [string]$NewSource
    )
    $items = @()
    foreach ($value in @($CurrentSource, $NewSource)) {
        if ([string]::IsNullOrWhiteSpace($value)) { continue }
        $parts = $value -split "\+"
        foreach ($part in $parts) {
            $trimmed = $part.Trim()
            if ($trimmed -and $trimmed -notin $items) {
                $items += $trimmed
            }
        }
    }
    return ($items -join "+")
}

function ConvertFrom-SourceFieldsJson {
    param([string]$Value)
    $map = @{}
    if ([string]::IsNullOrWhiteSpace($Value)) { return $map }

    try {
        $parsed = $Value | ConvertFrom-Json
        if (-not $parsed) { return $map }
        foreach ($prop in $parsed.PSObject.Properties) {
            $map[[string]$prop.Name] = [string]$prop.Value
        }
    } catch {
        return @{}
    }

    return $map
}

function ConvertTo-SourceFieldsJson {
    param([hashtable]$Map)
    if (-not $Map) { $Map = @{} }

    $ordered = [ordered]@{}
    foreach ($key in ($Map.Keys | Sort-Object)) {
        $ordered[$key] = $Map[$key]
    }
    return ($ordered | ConvertTo-Json -Depth 5 -Compress)
}

function Get-WebErrorText {
    param($ErrorRecord)

    $message = $ErrorRecord.Exception.Message

    # PowerShell 7+: response body available via ErrorDetails
    if ($ErrorRecord.ErrorDetails -and $ErrorRecord.ErrorDetails.Message) {
        return "$message | $($ErrorRecord.ErrorDetails.Message)"
    }

    $response = $ErrorRecord.Exception.Response
    if (-not $response) { return $message }

    try {
        $stream = $response.GetResponseStream()
        if (-not $stream) { return $message }
        $reader = New-Object System.IO.StreamReader($stream)
        $body = $reader.ReadToEnd()
        if ([string]::IsNullOrWhiteSpace($body)) { return $message }
        return "$message | $body"
    }
    catch {
        return $message
    }
}

try {
    Write-Host "--- DEBUT DE SYNCHRONISATION SDPC ---" -ForegroundColor Cyan
    Write-Host "Version : $ScriptVersion" -ForegroundColor DarkGray

    Write-Host "[0] Migration des noms de tables SDPSN -> SDPC..."
    $existingTables = Get-TableIds
    $renames = @(
        @{ Old = "SDPSN_Produits";      New = "SDPC_Produits" }
        @{ Old = "SDPSN_Produits_Brut"; New = "SDPC_Produits_Brut" }
    )
    foreach ($r in $renames) {
        if (($existingTables -contains $r.Old) -and ($existingTables -notcontains $r.New)) {
            Rename-Table -OldId $r.Old -NewId $r.New
            Write-Host "  -> $($r.Old) renommee en $($r.New)" -ForegroundColor Green
        } elseif ($existingTables -contains $r.New) {
            Write-Host "  -> $($r.New) existe deja, rien a faire." -ForegroundColor Gray
        } else {
            Write-Host "  -> $($r.Old) introuvable, sera creee si necessaire." -ForegroundColor Gray
        }
    }

    # Migration colonne ref_sdpsn -> ref_sdpc dans HUB_Catalogue_Produits
    try {
        Rename-Column -TableId "HUB_Catalogue_Produits" -OldColId "ref_sdpsn" -NewColId "ref_sdpc"
        Write-Host "  -> Colonne ref_sdpsn renommee en ref_sdpc (HUB_Catalogue_Produits)" -ForegroundColor Green
    } catch {
        Write-Host "  -> ref_sdpc deja a jour ou ref_sdpsn absente." -ForegroundColor Gray
    }

    # Nettoyage source : remplacer "SDPSN" par "SDPC" dans HUB_Catalogue_Produits
    Write-Host "  -> Nettoyage des valeurs source SDPSN -> SDPC..."
    $catalogueRaw = Get-Records -TableId "HUB_Catalogue_Produits"
    $sourceCleanups = @()
    foreach ($record in $catalogueRaw) {
        $src = [string]$record.fields.source
        if ($src -match "SDPSN") {
            $newSrc = $src -replace "SDPSN\+SDPC", "SDPC" -replace "SDPC\+SDPSN", "SDPC" -replace "SDPSN", "SDPC"
            if ($newSrc -ne $src) {
                $sourceCleanups += @{ id = $record.id; fields = @{ source = $newSrc } }
            }
        }
    }
    if ($sourceCleanups.Count -gt 0) {
        Send-RecordChunks -TableId "HUB_Catalogue_Produits" -Records $sourceCleanups -Method "Patch"
        Write-Host "  -> $($sourceCleanups.Count) valeurs source corrigees." -ForegroundColor Green
    } else {
        Write-Host "  -> Source deja propre." -ForegroundColor Gray
    }

    Write-Host "[0b] Initialisation de FIELD_MAPPING..."
    Ensure-Table -TableId "FIELD_MAPPING" | Out-Null
    Ensure-Column -TableId "FIELD_MAPPING" -ColumnId "source"        | Out-Null
    Ensure-Column -TableId "FIELD_MAPPING" -ColumnId "champ_source"  | Out-Null
    Ensure-Column -TableId "FIELD_MAPPING" -ColumnId "champ_hub"     | Out-Null

    $existingMappings = Get-Records -TableId "FIELD_MAPPING"
    $initialMappings = @(
        @{ source="SDPC"; champ_source="Produit";                                   champ_hub="Nom_projet" },
        @{ source="SDPC"; champ_source="Description";                               champ_hub="Contexte_projet" },
        @{ source="SDPC"; champ_source="Indicateurs_d_impact_et_enjeux_du_produit"; champ_hub="Enjeux_projet" },
        @{ source="SDPC"; champ_source="Equipe";                                    champ_hub="Equipe_metier" },
        @{ source="SDPC"; champ_source="Product_Manager_Chef_de_projet";            champ_hub="Product_manager" },
        @{ source="SDPC"; champ_source="Statut_actuel";                             champ_hub="statut" }
    )

    $existingKeys = @{}
    foreach ($r in $existingMappings) {
        $k = "$($r.fields.source)|$($r.fields.champ_source)"
        $existingKeys[$k] = $true
    }

    $mappingCreates = @()
    foreach ($m in $initialMappings) {
        $k = "$($m.source)|$($m.champ_source)"
        if (-not $existingKeys.ContainsKey($k)) {
            $mappingCreates += @{ fields = @{ source=$m.source; champ_source=$m.champ_source; champ_hub=$m.champ_hub } }
        }
    }
    if ($mappingCreates.Count -gt 0) {
        Create-Records -TableId "FIELD_MAPPING" -Records $mappingCreates
        Write-Host "  -> $($mappingCreates.Count) mapping(s) ajoute(s)." -ForegroundColor Green
    } else {
        Write-Host "  -> FIELD_MAPPING deja initialise." -ForegroundColor Gray
    }

    $fieldMappingRecords = Get-Records -TableId "FIELD_MAPPING"
    $sdpcFieldMapping = @{}
    foreach ($r in $fieldMappingRecords) {
        if (([string]$r.fields.source).Trim() -eq "SDPC") {
            $sdpcFieldMapping[([string]$r.fields.champ_source).Trim()] = ([string]$r.fields.champ_hub).Trim()
        }
    }
    Write-Host "  -> $($sdpcFieldMapping.Count) mapping(s) SDPC charges depuis FIELD_MAPPING." -ForegroundColor DarkGray

    Write-Host "[1] Telechargement du referentiel SDPC Cloud..."
    $CsvUrl = "$($Config.Server)/docs/$($Config.SrcDoc)/download/csv?tableId=$($Config.SrcTable)"
    $tmpCsv = [System.IO.Path]::GetTempFileName() + ".csv"
    try {
        Invoke-WebRequest -UseBasicParsing -Uri $CsvUrl -Headers @{ "Authorization" = "Bearer $($Config.ApiKey)" } -OutFile $tmpCsv
        $CsvData = Get-Content -Path $tmpCsv -Encoding UTF8 -Raw | ConvertFrom-Csv
    } finally {
        Remove-Item $tmpCsv -Force -ErrorAction SilentlyContinue
    }
    if ($CsvData.Count -gt 0) {
        $csvHeaders = $CsvData[0].PSObject.Properties.Name -join ", "
        Write-Host "  -> Colonnes CSV detectees : $csvHeaders" -ForegroundColor DarkGray
    }

    Write-Host "[1b] Synchronisation des donnees brutes -> SDPC_Produits_Brut..."
    Ensure-Table -TableId "SDPC_Produits_Brut" -Label "SDPC Produits (brut)" | Out-Null

    # Construire la map colonne CSV -> ID Grist sanitise
    $csvColMap = @{}  # colId -> nom d'entete CSV original
    $colIdSeen = @{}
    if ($CsvData.Count -gt 0) {
        foreach ($prop in $CsvData[0].PSObject.Properties) {
            $colId = Sanitize-ColumnId $prop.Name
            if (-not $colIdSeen.ContainsKey($colId)) {
                $csvColMap[$colId] = $prop.Name
                $colIdSeen[$colId] = $true
            }
        }
    }
    $brutHeaderRenameRules = Get-BrutHeaderRenameRules -CsvColMap $csvColMap
    Write-Host "  -> $($brutHeaderRenameRules.Count) regle(s) de migration detectee(s) depuis les entetes CSV." -ForegroundColor DarkGray
    foreach ($rule in $brutHeaderRenameRules) {
        Write-Host "    $($rule.Old) -> $($rule.New) ($($rule.Reason))" -ForegroundColor DarkGray
    }
    $csvColHeaderStr = ($csvColMap.Keys | ForEach-Object { "$_ <- '$($csvColMap[$_])'" }) -join ", "
    Write-Host "  -> Colonnes brutes mapees : $csvColHeaderStr" -ForegroundColor DarkGray

    Write-Host "  -> Migration des colIds corrompus vers colIds corrects..." -ForegroundColor DarkGray
    Repair-LegacyBrutColumns -TableId "SDPC_Produits_Brut" -Rules $brutHeaderRenameRules

    # Creer les colonnes manquantes dans la table brute
    Ensure-Column -TableId "SDPC_Produits_Brut" -ColumnId "sync_date" -Type "Text" | Out-Null
    foreach ($colId in $csvColMap.Keys) {
        Ensure-Column -TableId "SDPC_Produits_Brut" -ColumnId $colId | Out-Null
    }

    # Trouver l'ID de colonne correspondant au nom produit
    $brutProduitColId = $null
    foreach ($alias in @("Produit", "Nom produit", "Nom_Produit")) {
        $candidateId = Sanitize-ColumnId $alias
        if ($csvColMap.ContainsKey($candidateId)) {
            $brutProduitColId = $candidateId
            break
        }
    }
    if (-not $brutProduitColId) {
        Write-Host "  [WARN] Impossible de detecter la colonne nom produit dans le CSV brut." -ForegroundColor Yellow
    } else {
        Write-Host "  -> Colonne cle produit (brut) : $brutProduitColId" -ForegroundColor DarkGray
    }

    $validSdpcFieldMapping = @{}
    $mappedHubFields = @{}
    foreach ($mapping in $sdpcFieldMapping.GetEnumerator()) {
        $champSource = [string]$mapping.Key
        $champHub = [string]$mapping.Value
        if (-not $csvColMap.ContainsKey($champSource)) {
            Write-Host "  [WARN] Mapping SDPC ignore : champ_source '$champSource' absent du CSV." -ForegroundColor Yellow
            continue
        }
        if ($mappedHubFields.ContainsKey($champHub)) {
            Write-Host "  [WARN] Mapping SDPC ignore : champ_hub '$champHub' deja alimente par '$($mappedHubFields[$champHub])'." -ForegroundColor Yellow
            continue
        }
        $validSdpcFieldMapping[$champSource] = $champHub
        $mappedHubFields[$champHub] = $champSource
    }
    $sdpcFieldMapping = $validSdpcFieldMapping
    Write-Host "  -> $($sdpcFieldMapping.Count) mapping(s) SDPC valides apres verification CSV." -ForegroundColor DarkGray

    # Charger les enregistrements bruts existants
    $LocalBrut = Get-Records -TableId "SDPC_Produits_Brut"
    $LocalBrutByName = @{}
    foreach ($record in $LocalBrut) {
        $name = $null
        if ($brutProduitColId -and $record.fields.PSObject.Properties.Name -contains $brutProduitColId) {
            $name = [string]$record.fields.$brutProduitColId
        }
        $key = Normalize-Key $name
        if ($key) { $LocalBrutByName[$key] = $record }
    }

    $brutUpdates = @()
    $brutCreates = @()
    $syncDate = (Get-Date -Format "yyyy-MM-dd HH:mm:ss")

    foreach ($row in $CsvData) {
        # Determiner la cle produit
        $productNameRaw = Get-RowField -Row $row -Aliases @("Produit", "Nom produit", "Nom_Produit")
        $key = Normalize-Key $productNameRaw
        if (-not $key) { continue }

        # Construire les champs bruts : toutes les colonnes CSV
        $fields = @{ sync_date = $syncDate }
        foreach ($colId in $csvColMap.Keys) {
            $originalHeader = $csvColMap[$colId]
            $fields[$colId] = [string]$row.$originalHeader
        }

        if ($LocalBrutByName.ContainsKey($key)) {
            $brutUpdates += @{ id = $LocalBrutByName[$key].id; fields = $fields }
        } else {
            $brutCreates += @{ fields = $fields }
        }
    }

    Patch-Records -TableId "SDPC_Produits_Brut" -Records $brutUpdates
    Create-Records -TableId "SDPC_Produits_Brut" -Records $brutCreates
    Write-Host "  -> $($brutUpdates.Count) enregistrement(s) brut(s) mis a jour, $($brutCreates.Count) cree(s)." -ForegroundColor Green
    if ($brutCreates.Count -gt 0) {
        $sampleBrutCreates = $brutCreates | Select-Object -First 10 | ForEach-Object {
            if ($brutProduitColId) { [string]$_.fields.$brutProduitColId } else { "(inconnu)" }
        }
        Write-Host "    Exemples crees : $($sampleBrutCreates -join ' | ')" -ForegroundColor DarkGray
    }

    Write-Host "[2] Synchronisation de la table locale SDPC_Produits (noms CSV originaux)..."
    Ensure-Table -TableId "SDPC_Produits" | Out-Null

    foreach ($champSource in $sdpcFieldMapping.Keys) {
        Ensure-Column -TableId "SDPC_Produits" -ColumnId $champSource | Out-Null
    }

    $LocalSdpc = Get-Records -TableId "SDPC_Produits"
    $LocalSdpcByName = @{}
    $cleSourceCol = ($sdpcFieldMapping.GetEnumerator() | Where-Object { $_.Value -eq "Nom_projet" } | Select-Object -First 1).Key
    if ([string]::IsNullOrWhiteSpace($cleSourceCol)) {
        throw "FIELD_MAPPING SDPC invalide : aucun champ_source ne mappe vers Nom_projet."
    }

    foreach ($record in $LocalSdpc) {
        $key = Normalize-Key $record.fields.$cleSourceCol
        if ($key) { $LocalSdpcByName[$key] = $record }
    }

    $sdpcUpdates = @()
    $sdpcCreates = @()
    $csvSdpcKeySet = @{}

    foreach ($row in $CsvData) {
        $fields = @{}
        foreach ($champSource in $sdpcFieldMapping.Keys) {
            $rawValue = $null
            foreach ($prop in $row.PSObject.Properties) {
                if ((Sanitize-ColumnId $prop.Name) -eq $champSource) {
                    $rawValue = [string]$prop.Value
                    break
                }
            }
            $fields[$champSource] = if ($rawValue) { $rawValue } else { "" }
        }

        $key = Normalize-Key $fields[$cleSourceCol]
        if (-not $key) { continue }
        $csvSdpcKeySet[$key] = $true

        if ($LocalSdpcByName.ContainsKey($key)) {
            $sdpcUpdates += @{ id = $LocalSdpcByName[$key].id; fields = $fields }
        } else {
            $sdpcCreates += @{ fields = $fields }
        }
    }

    Patch-Records  -TableId "SDPC_Produits" -Records $sdpcUpdates
    Create-Records -TableId "SDPC_Produits" -Records $sdpcCreates

    $sdpcOrphanIds = @($LocalSdpc | Where-Object {
        $k = Normalize-Key $_.fields.$cleSourceCol
        (-not $k) -or (-not $csvSdpcKeySet.ContainsKey($k))
    } | ForEach-Object { [int]$_.id })
    if ($sdpcOrphanIds.Count -gt 0) {
        Delete-Records -TableId "SDPC_Produits" -Ids $sdpcOrphanIds
    }

    $expectedSdpcCols = @($sdpcFieldMapping.Keys)
    $systemCols = @("manualSort")
    $currentSdpcCols = Get-ColumnMap -TableId "SDPC_Produits"
    foreach ($col in ($currentSdpcCols.Keys | Where-Object { ($_ -notin $expectedSdpcCols) -and ($_ -notin $systemCols) })) {
        try { Remove-Column -TableId "SDPC_Produits" -ColumnId $col } catch {}
    }

    Write-Host "  -> SDPC_Produits : $($sdpcUpdates.Count) mis a jour, $($sdpcCreates.Count) crees." -ForegroundColor Green

    Write-Host "[3] Chargement du catalogue et des sources produit..."
    $cols = Get-ColumnMap -TableId "HUB_Catalogue_Produits"
    foreach ($legacyCol in @(
        "ref_sdpsn",
        "ref_hub_tech",
        "BesoinCriticite",
        "BesoinDICT_C",
        "BesoinDICT_D",
        "BesoinDICT_I",
        "BesoinDICT_T",
        "RGPD",
        "Donneessensible",
        "gristHelper_Display",
        "Produit_Nom_Unique"
    )) {
        if ($cols.ContainsKey($legacyCol)) {
            Remove-Column -TableId "HUB_Catalogue_Produits" -ColumnId $legacyCol
            Write-Host "  -> Colonne legacy supprimee : HUB_Catalogue_Produits.$legacyCol" -ForegroundColor Green
        }
    }

    Ensure-Column -TableId "HUB_Catalogue_Produits" -ColumnId "ref_sdpc" -Type "Text" | Out-Null # TODO: reclasser ref_sdpc en Ref:SDPC_Produits lors du rebuild
    Ensure-Column -TableId "HUB_Catalogue_Produits" -ColumnId "Nom_projet" | Out-Null
    Ensure-Column -TableId "HUB_Catalogue_Produits" -ColumnId "Contexte_projet" | Out-Null
    Ensure-Column -TableId "HUB_Catalogue_Produits" -ColumnId "Enjeux_projet" | Out-Null
    Ensure-Column -TableId "HUB_Catalogue_Produits" -ColumnId "Acteurs_projet" | Out-Null
    Ensure-Column -TableId "HUB_Catalogue_Produits" -ColumnId "Equipe_metier" | Out-Null
    Ensure-Column -TableId "HUB_Catalogue_Produits" -ColumnId "Product_manager" | Out-Null
    Ensure-Column -TableId "HUB_Catalogue_Produits" -ColumnId "Acteurs_metier_SI_applicatif" | Out-Null
    Ensure-Column -TableId "HUB_Catalogue_Produits" -ColumnId "Product_owner" | Out-Null
    Ensure-Column -TableId "HUB_Catalogue_Produits" -ColumnId "Designer" | Out-Null
    Ensure-Column -TableId "HUB_Catalogue_Produits" -ColumnId "Architecte_SI" | Out-Null
    Ensure-Column -TableId "HUB_Catalogue_Produits" -ColumnId "Developpeur" | Out-Null
    Ensure-Column -TableId "HUB_Catalogue_Produits" -ColumnId "Production" | Out-Null
    Ensure-Column -TableId "HUB_Catalogue_Produits" -ColumnId "statut" | Out-Null
    Ensure-Column -TableId "HUB_Catalogue_Produits" -ColumnId "source" | Out-Null
    Ensure-Column -TableId "HUB_Catalogue_Produits" -ColumnId "source_fields" | Out-Null
    $diagCols = Get-ColumnMap -TableId "HUB_Catalogue_Produits"
    @("ref_sdpc","Nom_projet","Contexte_projet","Enjeux_projet","Acteurs_projet","Equipe_metier","Product_manager","Acteurs_metier_SI_applicatif","Product_owner","Designer","Architecte_SI","Developpeur","Production","statut","source","source_fields") | ForEach-Object {
        $c = $diagCols[$_]; $t = if ($c) { "$($c.fields.type)|isFormula=$($c.fields.isFormula)" } else { "ABSENT" }
        Write-Host "  [DIAG] HUB_Catalogue_Produits.$_ : $t" -ForegroundColor DarkCyan
    }

    $Catalogue = Get-Records -TableId "HUB_Catalogue_Produits"
    $LocalSdpc = Get-Records -TableId "SDPC_Produits"

    $catalogBySdpcId = @{}
    $catalogByName = @{}

    foreach ($record in $Catalogue) {
        $fields = $record.fields
        $refSdpcKey = [string]$fields.ref_sdpc
        if (-not [string]::IsNullOrWhiteSpace($refSdpcKey)) {
            $catalogBySdpcId[$refSdpcKey] = $record
        }

        $namesToIndex = @()
        if ($fields.Nom_projet) { $namesToIndex += $fields.Nom_projet }
        if ($fields.Nom_Affiche) { $namesToIndex += $fields.Nom_Affiche }
        foreach ($name in $namesToIndex) {
            $key = Normalize-Key $name
            if ($key -and -not $catalogByName.ContainsKey($key)) {
                $catalogByName[$key] = $record
            }
        }
    }

    $catalogUpdates = @()
    $catalogCreates = @()

    Write-Host "[4] Rapprochement SDPC -> Catalogue..."
    foreach ($record in $LocalSdpc) {
        $key = Normalize-Key $record.fields.$cleSourceCol
        if (-not $key) { continue }

        $target = $null
        $refSdpcKey = [string]$record.id
        if ($catalogBySdpcId.ContainsKey($refSdpcKey)) {
            $target = $catalogBySdpcId[$refSdpcKey]
        } elseif ($catalogByName.ContainsKey($key) -and $catalogByName[$key].fields) {
            $target = $catalogByName[$key]
        }

        if ($target) {
            $fieldsToUpdate = @{}
            if ([string]$target.fields.ref_sdpc -ne $refSdpcKey) { $fieldsToUpdate.ref_sdpc = $refSdpcKey }
            $mergedSource = Join-Sources -CurrentSource $target.fields.source -NewSource "SDPC"
            if ($mergedSource -and $mergedSource -ne $target.fields.source) { $fieldsToUpdate.source = $mergedSource }

            $sourceFields = ConvertFrom-SourceFieldsJson ([string]$target.fields.source_fields)
            foreach ($legacyFieldName in @("Acteurs_projet", "Acteurs_metier_SI_applicatif")) {
                if ($sourceFields.ContainsKey($legacyFieldName)) {
                    [void]$sourceFields.Remove($legacyFieldName)
                }
            }
            foreach ($fieldName in $sdpcFieldMapping.Keys) {
                $champHub = $sdpcFieldMapping[$fieldName]
                $sdpcValue = [string]$record.fields.$fieldName
                $hubValue = [string]$target.fields.$champHub

                if ($sourceFields.ContainsKey($champHub)) {
                    if ([string]$hubValue -ne [string]$sdpcValue) {
                        $fieldsToUpdate[$champHub] = $sdpcValue
                    }
                } elseif ([string]::IsNullOrWhiteSpace($hubValue)) {
                    $fieldsToUpdate[$champHub] = $sdpcValue
                    $sourceFields[$champHub] = "SDPC"
                }
            }
            $sourceFieldsJson = ConvertTo-SourceFieldsJson -Map $sourceFields
            if (($fieldsToUpdate.Count -gt 0) -or ([string]$target.fields.source_fields -ne $sourceFieldsJson)) {
                $fieldsToUpdate["source_fields"] = $sourceFieldsJson
            }
            if ($fieldsToUpdate.Count -gt 0) {
                $catalogUpdates += @{ id = $target.id; fields = $fieldsToUpdate }
            }
            continue
        }

        $hubFields = @{
            ref_sdpc = $refSdpcKey
            source = "SDPC"
        }
        $sourceFieldsMap = @{}
        foreach ($champSource in $sdpcFieldMapping.Keys) {
            $champHub = $sdpcFieldMapping[$champSource]
            $hubFields[$champHub] = [string]$record.fields.$champSource
            $sourceFieldsMap[$champHub] = "SDPC"
        }
        $hubFields["source_fields"] = ConvertTo-SourceFieldsJson -Map $sourceFieldsMap
        $catalogCreates += @{ fields = $hubFields }
    }

    if ($catalogUpdates.Count -gt 0) {
        Patch-Records -TableId "HUB_Catalogue_Produits" -Records $catalogUpdates
        Write-Host "  -> $($catalogUpdates.Count) fiche(s) catalogue mises a jour :" -ForegroundColor Green
        $catalogUpdates | Select-Object -First 10 | ForEach-Object {
            $rec = $_
            Write-Host "    id=$($rec.id) Nom_projet=$([string]$rec.fields.Nom_projet)" -ForegroundColor DarkGray
        }
        if ($catalogUpdates.Count -gt 10) {
            Write-Host "    ... (et $($catalogUpdates.Count - 10) autres)" -ForegroundColor DarkGray
        }
    } else {
        Write-Host "  -> Aucune fiche catalogue existante a corriger." -ForegroundColor Gray
    }

    if ($catalogCreates.Count -gt 0) {
        Create-Records -TableId "HUB_Catalogue_Produits" -Records $catalogCreates
        Write-Host "  -> $($catalogCreates.Count) nouvelle(s) fiche(s) catalogue creee(s) :" -ForegroundColor Green
        $catalogCreates | Select-Object -First 10 | ForEach-Object {
            $rec = $_
            Write-Host "    id=(nouveau) Nom_projet=$([string]$rec.fields.Nom_projet)" -ForegroundColor DarkGray
        }
        if ($catalogCreates.Count -gt 10) {
            Write-Host "    ... (et $($catalogCreates.Count - 10) autres)" -ForegroundColor DarkGray
        }
    } else {
        Write-Host "  -> Le catalogue ne necessite aucune creation." -ForegroundColor Gray
    }

    $Catalogue = Get-Records -TableId "HUB_Catalogue_Produits"

    Write-Host "[5] Alimentation de VUE_FICHE_Produit depuis HUB + SDPC..."
    Ensure-Table -TableId "VUE_FICHE_Produit" | Out-Null
    $legacyVueCols = @(
        "Nom_Affiche",
        "Statut",
        "Description",
        "Chef_de_produit",
        "Parent_SDPSN",
        "Apps_Liees",
        "Equipements_Lies",
        "Nb_Instances",
        "Nb_Equipements",
        "Nb_Liens_Entrants",
        "Nb_Liens_Sortants",
        "Cycle_Detecte",
        "sdpsn_id",
        "hub_tech_id"
    )
    $currentVueCols = Get-ColumnMap -TableId "VUE_FICHE_Produit"
    foreach ($legacyCol in $legacyVueCols) {
        if (@($currentVueCols.Keys) -ccontains $legacyCol) {
            try {
                Remove-Column -TableId "VUE_FICHE_Produit" -ColumnId $legacyCol
                Write-Host "  -> Colonne legacy supprimee : VUE_FICHE_Produit.$legacyCol" -ForegroundColor Green
            } catch {
                Write-Host "  [WARN] Impossible de supprimer VUE_FICHE_Produit.$legacyCol : $(Get-WebErrorText $_)" -ForegroundColor Yellow
            }
        }
    }

    Ensure-Column -TableId "VUE_FICHE_Produit" -ColumnId "Cle_Source"      | Out-Null
    Ensure-Column -TableId "VUE_FICHE_Produit" -ColumnId "source"           | Out-Null
    Ensure-Column -TableId "VUE_FICHE_Produit" -ColumnId "Produit"          -Type "Int" | Out-Null
    foreach ($champHub in @($sdpcFieldMapping.Values | Select-Object -Unique)) {
        Ensure-Column -TableId "VUE_FICHE_Produit" -ColumnId $champHub | Out-Null
    }

    $expectedVueCols = @("Cle_Source","source","Produit") + @($sdpcFieldMapping.Values | Select-Object -Unique)
    $systemCols = @("manualSort")
    $currentVueCols = Get-ColumnMap -TableId "VUE_FICHE_Produit"
    foreach ($col in ($currentVueCols.Keys | Where-Object { ($_ -cnotin $expectedVueCols) -and ($_ -cnotin $systemCols) })) {
        try {
            Remove-Column -TableId "VUE_FICHE_Produit" -ColumnId $col
            Write-Host "  -> Colonne supprimee : VUE_FICHE_Produit.$col" -ForegroundColor Green
        } catch {
            Write-Host "  [WARN] Impossible de supprimer VUE_FICHE_Produit.$col : $(Get-WebErrorText $_)" -ForegroundColor Yellow
        }
    }

    $sdpcById = @{}
    foreach ($record in $LocalSdpc) {
        $sdpcById[[string]$record.id] = $record
    }

    $LocalVue = Get-Records -TableId "VUE_FICHE_Produit"
    $vueByCleSource = @{}
    foreach ($record in $LocalVue) {
        $cle = [string]$record.fields.Cle_Source
        if ($cle) { $vueByCleSource[$cle] = $record }
    }

    $vueUpdates = @()
    $vueCreates = @()
    $vueKeepIds = @{}

    foreach ($hubRecord in $Catalogue) {
        $refSdpc = [string]$hubRecord.fields.ref_sdpc
        if ([string]::IsNullOrWhiteSpace($refSdpc)) { continue }

        $sdpcRecord = $sdpcById[$refSdpc]
        if (-not $sdpcRecord) { continue }

        $cleSource = "sdpc:$refSdpc"
        $fields = @{
            Cle_Source = $cleSource
            source     = "SDPC"
            Produit    = [int]$hubRecord.id
        }
        foreach ($champSource in $sdpcFieldMapping.Keys) {
            $champHub = $sdpcFieldMapping[$champSource]
            $fields[$champHub] = [string]$sdpcRecord.fields.$champSource
        }

        if ($vueByCleSource.ContainsKey($cleSource)) {
            $existing = $vueByCleSource[$cleSource]
            $vueKeepIds[[string]$existing.id] = $true
            $vueUpdates += @{ id = $existing.id; fields = $fields }
        } else {
            $vueCreates += @{ fields = $fields }
        }
    }

    $vueOrphanIds = @($LocalVue | Where-Object { -not $vueKeepIds.ContainsKey([string]$_.id) } | ForEach-Object { [int]$_.id })
    if ($vueOrphanIds.Count -gt 0) {
        Delete-Records -TableId "VUE_FICHE_Produit" -Ids $vueOrphanIds
        Write-Host "  -> $($vueOrphanIds.Count) ligne(s) orpheline(s) supprimee(s) dans VUE_FICHE_Produit." -ForegroundColor Green
    }

    Patch-Records  -TableId "VUE_FICHE_Produit" -Records $vueUpdates
    Create-Records -TableId "VUE_FICHE_Produit" -Records $vueCreates
    Write-Host "  -> VUE_FICHE_Produit : $($vueUpdates.Count) mis a jour, $($vueCreates.Count) crees." -ForegroundColor Green

    Write-Host "[6] Initialisation du mapping des statuts..."
    Ensure-Table -TableId "STATUT_MAPPING" | Out-Null
    Ensure-Column -TableId "STATUT_MAPPING" -ColumnId "statut_source" -Type "Text" | Out-Null
    Ensure-Column -TableId "STATUT_MAPPING" -ColumnId "statut_hub_suggere" -Type "Text" | Out-Null

    $existingStatusMappings = Get-Records -TableId "STATUT_MAPPING"
    $mappingBySourceStatus = @{}
    foreach ($record in $existingStatusMappings) {
        $sourceStatus = [string]$record.fields.statut_source
        if (-not [string]::IsNullOrWhiteSpace($sourceStatus)) {
            $mappingBySourceStatus[$sourceStatus] = $true
        }
    }

    $distinctSourceStatuses = @{}
    $statutSourceCol = ($sdpcFieldMapping.GetEnumerator() | Where-Object { $_.Value -eq "statut" } | Select-Object -First 1).Key
    foreach ($record in $LocalSdpc) {
        $sourceStatus = if ($statutSourceCol) { [string]$record.fields.$statutSourceCol } else { "" }
        if (-not [string]::IsNullOrWhiteSpace($sourceStatus)) {
            $distinctSourceStatuses[$sourceStatus.Trim()] = $true
        }
    }

    $mappingCreates = @()
    foreach ($sourceStatus in ($distinctSourceStatuses.Keys | Sort-Object)) {
        if (-not $mappingBySourceStatus.ContainsKey($sourceStatus)) {
            $mappingCreates += @{
                fields = @{
                    statut_source = $sourceStatus
                }
            }
        }
    }

    Create-Records -TableId "STATUT_MAPPING" -Records $mappingCreates
    Write-Host "  -> STATUT_MAPPING : $($mappingCreates.Count) statut(s) source ajoute(s)." -ForegroundColor Green

    Write-Host "--- FIN DE SYNCHRONISATION ---" -ForegroundColor Cyan
}
catch {
    Write-Host "ERREUR : $(Get-WebErrorText $_)" -ForegroundColor Red
}

Pause
