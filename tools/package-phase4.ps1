# Đóng gói tệp nguồn và bản build theo danh sách cho phép.
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$version = (Get-Content -LiteralPath (Join-Path $root 'package.json') -Raw | ConvertFrom-Json).version
if ($version -notmatch '^0\.4\.\d+$') { throw 'Expected a Phase 04 version' }
$files = @(
    '.env.example', 'apps', 'assets', 'packages', 'tests', 'tools', 'docs', 'dist/web', 'dist/api.mjs',
    '.gitignore', '.prettierrc', 'AGENTS.md', 'README.md', 'package.json', 'package-lock.json',
    'eslint.config.js', 'playwright.config.ts', 'tsconfig.json', 'vite.config.ts', 'vitest.config.ts'
)
$required = @('dist/web/index.html','dist/api.mjs','apps/api/src/town/trade.ts','apps/web/src/Town.tsx',
    'docs/PHASE04.html','docs/REPORT_PHASE04.md','docs/screens/04-giao-thua-390.png','dist/web/sw.js','dist/web/manifest.webmanifest','apps/web/src/Spring.tsx','apps/api/src/town/spring.ts','package-lock.json')
foreach ($item in $required) {
    if (-not (Test-Path -LiteralPath (Join-Path $root $item) -PathType Leaf)) { throw "Missing $item" }
}
$directory = [IO.Directory]::CreateDirectory((Join-Path $root 'dist')).FullName
$name = "FoxMarket-Phase04"
$target = Join-Path $directory "$name.zip"
if (Test-Path -LiteralPath $target) {
    $target = Join-Path $directory ($name + '-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.zip')
}
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [IO.Compression.ZipFile]::Open($target, [IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($item in $files) {
        $source = Get-Item -Force -LiteralPath (Join-Path $root $item)
        $entries = if ($source.PSIsContainer) { Get-ChildItem -LiteralPath $source.FullName -Recurse -File -Force } else { $source }
        foreach ($file in $entries) {
            $entry = $file.FullName.Substring($root.Length + 1).Replace('\','/')
            if ($entry -match '(^|/)(\.local|\.git|node_modules|\.env(?!\.example$)[^/]*|coverage|test-results|playwright-report)(/|$)' -or
                $entry -match '\.(pem|pfx|key|db|sqlite|bson|log|zip)$' -or ($file.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
                throw "Unexpected entry $entry"
            }
            [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $file.FullName, $entry, [IO.Compression.CompressionLevel]::Optimal)
        }
    }
} finally { $archive.Dispose() }
$archive = [IO.Compression.ZipFile]::OpenRead($target)
try {
    foreach ($item in $required) {
        if ($null -eq $archive.GetEntry($item)) { throw "Missing $item in archive" }
    }
    foreach ($entry in $archive.Entries) {
        $stream = $entry.Open()
        $sha = [Security.Cryptography.SHA256]::Create()
        try {
            $hash = [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','')
            $original = Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $root $entry.FullName)
            if ($hash -ne $original.Hash) { throw "Hash mismatch $($entry.FullName)" }
        } finally { $stream.Dispose(); $sha.Dispose() }
    }
    Write-Output "$($archive.Entries.Count) entries verified"
} finally { $archive.Dispose() }
Get-FileHash -LiteralPath $target -Algorithm SHA256 | Format-List
