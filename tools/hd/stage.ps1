# SPDX-License-Identifier: GPL-2.0-or-later
# Stage a portable, local Windows pilot from Exult.exe and a user's own game.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$BlackGate,
    [string]$SerpentIsle,
    [string]$BinDir = (Join-Path $PSScriptRoot '..\..\.hd-work\msys64\ucrt64\bin'),
    [string]$Node = 'node',
    [string]$IntroMovie,
    [string]$EndingMovie,
    [switch]$BuildSerpentIsle
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
$profileName = if ($BuildSerpentIsle) { 'Serpent-Isle' } else { 'Trinsic' }
$stage = Join-Path $root ".hd-work\$profileName"
$bin = (Resolve-Path -LiteralPath $BinDir).Path
$inspect = Join-Path $bin 'objdump.exe'
$game = (Resolve-Path -LiteralPath $BlackGate).Path
$pack = Join-Path $stage 'pack'
$data = Join-Path $stage 'data'
New-Item -ItemType Directory -Path $data -Force | Out-Null
if ($BuildSerpentIsle) {
    if (!$SerpentIsle) { throw 'Supply -SerpentIsle with -BuildSerpentIsle' }
    if ($EndingMovie) { throw '-EndingMovie applies only to The Black Gate' }
    $bgPack = Join-Path $root '.hd-work\Trinsic\pack'
    & $Node (Join-Path $PSScriptRoot 'build-si.mjs') $SerpentIsle $game $bgPack $pack
} else {
    & $Node (Join-Path $PSScriptRoot 'build.mjs') $game $pack
}
if ($LASTEXITCODE -ne 0) { throw 'Could not build HD frames' }
foreach ($name in 'exult.flx','exult_bg.flx','exult_si.flx','midisfx.flx') {
    Copy-Item -LiteralPath (Join-Path $root "data\$name") -Destination $data
}

# Bring only the runtime dependencies from the selected compiler's bin directory.
$seen = @{}
function Copy-ExultRuntime([string]$file) {
    if ($seen.ContainsKey($file)) { return }
    $seen[$file] = $true
    Copy-Item -LiteralPath $file -Destination $stage
    $dependencies = & $inspect -p $file
    if ($LASTEXITCODE -ne 0) { throw "Could not inspect $file" }
    foreach ($line in $dependencies) {
        if ($line -match 'DLL Name:\s+([A-Za-z0-9_+.-]+\.dll)$') {
            $lib = Join-Path $bin $Matches[1]
            if (Test-Path -LiteralPath $lib -PathType Leaf) { Copy-ExultRuntime $lib }
        }
    }
}
Copy-ExultRuntime (Join-Path $root 'Exult.exe')

$cfgName = $profileName.ToLowerInvariant() + '.cfg'
$cfg = Join-Path $stage $cfgName
$packKey = if ($BuildSerpentIsle) { 'hd_pack_si' } else { 'hd_pack' }
$launchGame = if ($BuildSerpentIsle) { '--si' } else { '--fov' }
if (!(Test-Path -LiteralPath $cfg)) {
    # PE32+ marks a 64-bit executable. A 32-bit build accepts at most 1024 MiB.
    $headers = & $inspect -p (Join-Path $stage 'Exult.exe')
    $packLimitMiB = if ($headers -match '\(PE32\+\)') { 8192 } else { 1024 }
    $bg = [System.Security.SecurityElement]::Escape($game.Replace('\','/'))
    $gameConfig = @"
   <forgeofvirtue>
    <path>$bg</path>
    <gamedat_path>./gamedat</gamedat_path>
    <savegame_path>./saves</savegame_path>
   </forgeofvirtue>
"@
    if ($SerpentIsle) {
        $si = [System.Security.SecurityElement]::Escape((Resolve-Path -LiteralPath $SerpentIsle).Path.Replace('\','/'))
        $siKey = 'silverseed'
        if ($BuildSerpentIsle -and (Get-Content -LiteralPath (Join-Path $pack 'identity.txt') -Raw).Trim() -eq 'SERPENT ISLE') {
            $siKey = 'serpentisle'
        }
        $siConfig = @"
   <$siKey>
    <path>$si</path>
    <gamedat_path>./si-gamedat</gamedat_path>
    <savegame_path>./si-saves</savegame_path>
   </$siKey>
"@
        $gameConfig = if ($BuildSerpentIsle) { $siConfig } else { $gameConfig + "`n" + $siConfig }
    }
    $settings = @"
<config>
 <disk>
  <data_path>./data</data_path>
  <game>
$gameConfig
  </game>
 </disk>
 <video>
  <$packKey>./pack</$packKey>
  <hd_pack_limit_mib>$packLimitMiB</hd_pack_limit_mib>
  <display>
   <width>1280</width>
   <height>800</height>
  </display>
  <game>
   <width>320</width>
   <height>200</height>
  </game>
  <scale>4</scale>
  <scale_method>point</scale_method>
  <fill_scaler>point</fill_scaler>
  <fill_mode>Fit</fill_mode>
  <fullscreen>no</fullscreen>
  <share_video_settings>yes</share_video_settings>
 </video>
 <gameplay>
  <skip_splash>yes</skip_splash>
 </gameplay>
</config>
"@
    [IO.File]::WriteAllText($cfg, $settings, [Text.UTF8Encoding]::new($false))
}

@"
@echo off
pushd "%~dp0"
start "" "Exult.exe" -p -c $cfgName $launchGame --nomenu
popd
"@ | Set-Content -LiteralPath (Join-Path $stage "Play-$profileName.cmd") -Encoding ascii
@"
@echo off
pushd "%~dp0"
start "" "Exult.exe" -p -c $cfgName $launchGame
popd
"@ | Set-Content -LiteralPath (Join-Path $stage 'Game-Menu.cmd') -Encoding ascii
& (Join-Path $PSScriptRoot 'intro\install.ps1') -Stage $stage -SerpentIsle:$BuildSerpentIsle -Movie $IntroMovie -IfConfigured:(!$IntroMovie)
if ($EndingMovie) {
    & (Join-Path $PSScriptRoot 'ending\install.ps1') -Stage $stage -Movie $EndingMovie
}
Write-Output "Staged $($seen.Count) binaries in $stage"
