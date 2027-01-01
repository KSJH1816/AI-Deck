param(
  [switch]$BundleNode
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$pkg = Get-Content 'package.json' -Raw | ConvertFrom-Json
$ver = $pkg.version
$dist = Join-Path $root 'dist'
$stage = Join-Path $dist ("AI-Deck-v$ver-win-x64")

Write-Host "Building AI Deck v$ver release package..."
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory -Path $stage -Force | Out-Null

# 1. Compile native Windows helpers
$csc = Join-Path $env:windir 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
& $csc /nologo /platform:x64 /reference:System.Security.dll /reference:System.Management.dll /reference:System.Drawing.dll /reference:System.Windows.Forms.dll DeckAction.cs
if ($LASTEXITCODE -ne 0) { throw "DeckAction.cs build failed" }
& $csc /nologo /target:winexe /platform:x64 /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /out:AI-Deck-Tray.exe TrayHost.cs
if ($LASTEXITCODE -ne 0) { throw "TrayHost.cs build failed" }

# 2. Copy runtime files (strictly excluding dev files, personal captures, tests)
$files = @(
  'AI-Deck.cmd','AI-Deck-Tray.exe','DeckAction.exe',
  'server.js','usage.js','sysmon.js','pairing.js','shortcuts.js','brand-icons.js',
  'agy-tier.js','claude-statusline.js','claude-notify.js',
  'index.html','ui.js','ui.css','manifest.json','icon.svg',
  'package.json','package-lock.json','README.md','README.ko.md','LICENSE','SECURITY.md','THIRD_PARTY_NOTICES.md'
)
foreach ($f in $files) {
  Copy-Item (Join-Path $root $f) (Join-Path $stage $f) -Force
}
Copy-Item (Join-Path $root 'providers') (Join-Path $stage 'providers') -Recurse -Force

# 3. Install production-only node_modules in stage
Push-Location $stage
npm.cmd ci --omit=dev --omit=optional
if ($LASTEXITCODE -ne 0) { Pop-Location; throw "npm ci failed" }
Pop-Location

# 4. Optionally bundle portable node.exe so users do NOT need Node.js installed
if ($BundleNode) {
  $nodePath = (Get-Command node).Source
  $rtDir = Join-Path $stage 'runtime'
  New-Item -ItemType Directory -Path $rtDir -Force | Out-Null
  Copy-Item $nodePath (Join-Path $rtDir 'node.exe') -Force
  $nodeLic = Join-Path (Split-Path -Parent $nodePath) 'LICENSE'
  if (Test-Path $nodeLic) { Copy-Item $nodeLic (Join-Path $rtDir 'NODE-LICENSE.txt') -Force }
  Write-Host "Bundled portable runtime\node.exe from $nodePath"
}

# 5. Zip portable release (use Windows built-in tar.exe for 10x faster compression)
$zipName = if ($BundleNode) { "AI-Deck-v$ver-win-x64-standalone.zip" } else { "AI-Deck-v$ver-win-x64-portable.zip" }
$zipPath = Join-Path $dist $zipName
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
$tar = Get-Command tar.exe -ErrorAction SilentlyContinue
if ($tar) {
  Push-Location $stage
  & $tar.Source -a -c -f $zipPath *
  $tarCode = $LASTEXITCODE
  Pop-Location
  if ($tarCode -ne 0) { throw "tar.exe zip failed" }
} else {
  Compress-Archive -Path "$stage\*" -DestinationPath $zipPath -CompressionLevel Optimal
}
Write-Host "Created: $zipPath"
