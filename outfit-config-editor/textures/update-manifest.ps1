# ─────────────────────────────────────────────────────────────────────────────
# update-manifest.ps1
# Fusiona las imágenes de esta carpeta en manifest.json:
#   · añade las imágenes que aún no estén listadas (con "name" vacío para rellenar)
#   · conserva las entradas y nombres que ya hubiera
#   · no borra nada por su cuenta
# Uso:  (desde esta carpeta)   ./update-manifest.ps1
# ─────────────────────────────────────────────────────────────────────────────
$ErrorActionPreference = 'Stop'
$dir          = $PSScriptRoot
$manifestPath = Join-Path $dir 'manifest.json'
$exts         = @('.png', '.jpg', '.jpeg', '.gif', '.webp')

function Esc([string]$s) {
  if ($null -eq $s) { return '' }
  $s = $s -replace '\\', '\\'
  $s = $s -replace '"', '\"'
  $s = $s -replace "`r", ''
  $s = $s -replace "`n", '\n'
  $s = $s -replace "`t", '\t'
  return $s
}

# Cargar manifest existente (tolerante a vacío / ausente / inválido)
$existing = @()
if (Test-Path $manifestPath) {
  $raw = Get-Content -Raw -Path $manifestPath
  if ($raw) { $raw = $raw.TrimStart([char]0xFEFF) }  # drop a UTF-8 BOM if an editor saved one
  if ($raw -and $raw.Trim()) {
    try { $existing = @(ConvertFrom-Json $raw) }
    catch { Write-Warning 'manifest.json is not valid JSON; rebuilding from scratch.'; $existing = @() }
  }
}
# ConvertFrom-Json '[]' yields $null in PS 5.1, and @($null) becomes a phantom
# one-element array — drop any null / fileless entries before we use the list.
$existing = @($existing | Where-Object { $_ -and $_.file })

$seen = @{}
foreach ($e in $existing) { if ($e.file) { $seen[$e.file] = $true } }

$images = Get-ChildItem -File -Path $dir | Where-Object { $exts -contains $_.Extension.ToLower() } | Sort-Object Name

$result = New-Object System.Collections.ArrayList
foreach ($e in $existing) { [void]$result.Add($e) }

$added = 0
foreach ($img in $images) {
  if (-not $seen.ContainsKey($img.Name)) {
    [void]$result.Add([pscustomobject]@{ file = $img.Name; name = '' })
    $added++
  }
}

# Serializar como array JSON (siempre con corchetes, incluso con 0 ó 1 entradas).
# Se leen las propiedades directamente (no vía .PSObject.Properties) para que una
# entrada sobreviva aunque PowerShell la envuelva de forma rara al deserializar.
$lines = @()
foreach ($e in $result) {
  $file = [string]$e.file
  if (-not $file) { continue }
  $parts = @('"file": "' + (Esc $file) + '"')
  $uuid = [string]$e.uuid
  if ($uuid) { $parts += '"uuid": "' + (Esc $uuid) + '"' }
  $parts += '"name": "' + (Esc ([string]$e.name)) + '"'
  $lines += '  { ' + ($parts -join ', ') + ' }'
}
if ($lines.Count -eq 0) { $json = "[]`n" }
else { $json = "[`n" + ($lines -join ",`n") + "`n]`n" }

[System.IO.File]::WriteAllText($manifestPath, $json, (New-Object System.Text.UTF8Encoding($false)))
Write-Host "manifest.json updated. Total: $($result.Count) image(s). Newly added: $added."
