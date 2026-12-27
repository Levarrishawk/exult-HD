# SPDX-License-Identifier: GPL-2.0-or-later
# Install or refresh a local introduction in an existing portable profile.
[CmdletBinding()]
param(
    [string]$Movie,
    [string]$Stage,
    [switch]$SerpentIsle,
    [switch]$IfConfigured
)
$ErrorActionPreference = 'Stop'
$work = Join-Path $PSScriptRoot '..\..\..\.hd-work'
if ($SerpentIsle) {
    $profileName = 'Serpent-Isle'
    $filename = 'si-intro.mp4'
    $gameFlag = '--(?:si|ss)\b'
    $defaultMovie = 'si-intro\output\Serpent Isle - Introduction.mp4'
} else {
    $profileName = 'Trinsic'
    $filename = 'bg-intro.mp4'
    $gameFlag = '--fov\b'
    $defaultMovie = 'intro\output\Britannia\The Black Gate.mp4'
}
if (!$Stage) { $Stage = Join-Path $work $profileName }
$profileRoot = (Resolve-Path -LiteralPath $Stage).Path
$configPath = Join-Path $profileRoot ($profileName.ToLowerInvariant() + '.cfg')
$launcher = Join-Path $profileRoot 'Game-Menu.cmd'
$target = Join-Path $profileRoot "data\$filename"
$relative = "./data/$filename"
$settings = [IO.File]::ReadAllText($configPath)
$command = [IO.File]::ReadAllText($launcher)
$games = ([xml]$settings).config.disk.game
$key = 'forgeofvirtue'
if ($SerpentIsle) {
    $key = if ($games.serpentisle -and $command -notmatch '--ss\b') { 'serpentisle' } else { 'silverseed' }
}
# Restaging recreates Game-Menu.cmd. Only re-enable a previously installed film.
if ($IfConfigured) {
    if ($games.$key.intro_movie -ne $relative -or !(Test-Path -LiteralPath $target -PathType Leaf)) { return }
    $Movie = $target
}
if (!$games.$key) { throw "Missing $key profile" }
if ($command -notmatch $gameFlag) { throw "Unexpected game in $launcher" }
if (!$Movie) { $Movie = Join-Path $work $defaultMovie }
$source = (Resolve-Path -LiteralPath $Movie).Path
if ($source -ne $target) {
    $stem = [IO.Path]::GetFileNameWithoutExtension($filename)
    $temp = Join-Path $profileRoot ("data\$stem-" + [guid]::NewGuid() + '.tmp')
    try {
        Copy-Item -LiteralPath $source -Destination $temp
        if ((Get-FileHash -LiteralPath $temp).Hash -ne (Get-FileHash -LiteralPath $source).Hash) {
            throw 'Movie copy failed verification'
        }
        Move-Item -LiteralPath $temp -Destination $target -Force
    } finally {
        if (Test-Path -LiteralPath $temp -PathType Leaf) { Remove-Item -LiteralPath $temp }
    }
}
# Limit the substitution to the selected game. Leave other games, saves and
# the user's Skip Splash preference (used by quick start) alone.
if ($games.$key.intro_movie -ne $relative) {
    $section = [regex]"(?s)<$key>.*?</$key>"
    $settings = $section.Replace($settings, {
        param($match)
        $entry = "<intro_movie>$relative</intro_movie>"
        if ($match.Value -match '<intro_movie>') {
            return $match.Value -replace '(?s)<intro_movie>.*?</intro_movie>', $entry
        }
        $eol = if ($match.Value.Contains([char]13)) { [Environment]::NewLine } else { [string][char]10 }
        return $match.Value.Replace("<$key>", "<$key>" + $eol + '        ' + $entry)
    }, 1)
    if (([xml]$settings).config.disk.game.$key.intro_movie -ne $relative) {
        throw 'Invalid movie configuration'
    }
    [IO.File]::WriteAllText($configPath, $settings, [Text.UTF8Encoding]::new($false))
}
if ($command -notmatch '--show-intro\b') {
    [IO.File]::WriteAllText($launcher, ($command -replace $gameFlag,'$0 --show-intro'), [Text.Encoding]::ASCII)
}
Write-Output "Installed $target"
