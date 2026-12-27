# SPDX-License-Identifier: GPL-2.0-or-later
# Cache only the official Serpent Isle MT-32 effects add-on.
$ErrorActionPreference = 'Stop'
$dir = Join-Path $PSScriptRoot '..\..\.hd-work\unified-sfx'
New-Item -ItemType Directory -Path $dir -Force | Out-Null
$archive = Join-Path $dir 'sqsfxsi.zip'
if (!(Test-Path -LiteralPath $archive)) {
    $uri = 'https://downloads.sourceforge.net/project/exult/SI-data/Sound%20Packs/sqsfxsi.zip'
    $temp = Join-Path $dir ([guid]::NewGuid().ToString() + '.zip')
    Invoke-WebRequest -Uri $uri -UserAgent 'curl/8.10.1' -OutFile $temp -TimeoutSec 90
    if ((Get-FileHash -LiteralPath $temp).Hash -ne 'B1486A70E3D65816937B7BAAE597AE2CE9DB97BC0F85F2DD2BD850F97353DDDF') {
        throw "Unexpected download from SourceForge. Inspect $temp"
    }
    Move-Item -LiteralPath $temp -Destination $archive
}
$hash = (Get-FileHash -LiteralPath $archive).Hash
if ($hash -ne 'B1486A70E3D65816937B7BAAE597AE2CE9DB97BC0F85F2DD2BD850F97353DDDF') { throw "Unexpected archive at $archive" }
$zip = [IO.Compression.ZipFile]::OpenRead($archive)
try {
    foreach ($name in 'sqsfxsi.flx','readme_roland.txt') {
        $file = Join-Path $dir $name
        if (!(Test-Path -LiteralPath $file)) {
            [IO.Compression.ZipFileExtensions]::ExtractToFile($zip.GetEntry($name),$file)
        }
    }
} finally { $zip.Dispose() }
Write-Output "Cached Simon Quinn's Serpent Isle v1.1 sound effects in $dir"
