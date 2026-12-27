# SPDX-License-Identifier: GPL-2.0-or-later
# Install the victory movie without changing any launchers or unlock flags.
[CmdletBinding()]
param(
    [string]$Movie = (Join-Path $PSScriptRoot '..\..\..\.hd-work\ending\output\The Black Gate - Endgame.mp4'),
    [string]$Stage = (Join-Path $PSScriptRoot '..\..\..\.hd-work\Trinsic')
)
$ErrorActionPreference = 'Stop'
$profileRoot = (Resolve-Path -LiteralPath $Stage).Path
$source = (Resolve-Path -LiteralPath $Movie).Path
$configPath = Join-Path $profileRoot 'trinsic.cfg'
$data = Join-Path $profileRoot 'data'
$target = Join-Path $data 'bg-endgame.mp4'
$settings = [IO.File]::ReadAllText($configPath)
$cfg = [xml]$settings
if (!$cfg.config.disk.game.forgeofvirtue) { throw 'Missing Forge of Virtue profile' }
if (!(Test-Path -LiteralPath $source -PathType Leaf) -or !(Get-Item -LiteralPath $source).Length) {
    throw 'Expected a nonempty movie file'
}
$section = [regex]'(?s)<forgeofvirtue>.*?</forgeofvirtue>'
$settings = $section.Replace($settings, {
    param($match)
    $entry = '<endgame_movie>./data/bg-endgame.mp4</endgame_movie>'
    if ($match.Value -match '<endgame_movie>') {
        return $match.Value -replace '(?s)<endgame_movie>.*?</endgame_movie>', $entry
    }
    $eol = if ($match.Value.Contains([char]13)) { [Environment]::NewLine } else { [string][char]10 }
    return $match.Value.Replace('<forgeofvirtue>', '<forgeofvirtue>' + $eol + '        ' + $entry)
}, 1)
if (([xml]$settings).config.disk.game.forgeofvirtue.endgame_movie -ne './data/bg-endgame.mp4') {
    throw 'Invalid ending movie configuration'
}

# Keep the profile portable without allocating another copy on the same disk.
# Replace an older directory entry atomically. Writing through it could
# overwrite the linked master of an earlier edition.
if ($source -ne $target) {
    $expected = (Get-FileHash -LiteralPath $source).Hash
    $exists = Test-Path -LiteralPath $target -PathType Leaf
    if (!$exists -or (Get-FileHash -LiteralPath $target).Hash -ne $expected) {
        $temp = Join-Path $data ('bg-endgame-' + [guid]::NewGuid() + '.tmp')
        if ([IO.Path]::GetPathRoot($source) -eq [IO.Path]::GetPathRoot($target)) {
            New-Item -ItemType HardLink -Path $temp -Target $source | Out-Null
        } else {
            Copy-Item -LiteralPath $source -Destination $temp
        }
        if ((Get-FileHash -LiteralPath $temp).Hash -ne $expected) { throw 'Movie verification failed' }
        if ($exists) {
            [IO.File]::Replace($temp, $target, [System.Management.Automation.Language.NullString]::Value)
        } else {
            [IO.File]::Move($temp, $target)
        }
    }
}
[IO.File]::WriteAllText($configPath, $settings, [Text.UTF8Encoding]::new($false))
Write-Output "Installed $target"
