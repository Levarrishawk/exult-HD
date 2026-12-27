# SPDX-License-Identifier: GPL-2.0-or-later
# Disposable portable profiles. Never launch against the player's save paths.
[CmdletBinding()]
param([switch]$Baseline, [switch]$Reload, [switch]$Menu, [switch]$Sfx, [switch]$DefaultAudio,
      [switch]$NoCache, [switch]$RequireCache, [switch]$VerifyCache,
      [ValidateSet('bg','si','both','menu')][string]$Game = 'both',
      [string]$Stage = 'Ultima-VII-HD')
$ErrorActionPreference = 'Stop'
if ($Baseline -and $Game -eq 'menu') { throw 'The common selector belongs to the unified build.' }
if ($VerifyCache) { $RequireCache = $true }
if (($RequireCache -and $NoCache) -or ($Baseline -and ($NoCache -or $RequireCache))) { throw 'Incompatible cache options.' }
$work = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..\.hd-work')).Path
$run = Join-Path $work ("unified-test-" + [guid]::NewGuid().ToString('N').Substring(0,10))
New-Item -ItemType Directory -Path $run | Out-Null
Write-Output $run
function Invoke-ProfileTest($id, $source, $configName, $flag, $identity, $key) {
    $base = Join-Path $work $source
    $cfg = Join-Path $run "$id.cfg"
    [xml]$xml = Get-Content -Raw -LiteralPath (Join-Path $base $configName)
    foreach ($node in $xml.SelectNodes('/config/disk/game/*')) {
        $node.gamedat_path = "./gamedat-$($node.Name)"
        $node.savegame_path = "./saves-$($node.Name)"
        foreach ($movie in @($node.SelectNodes('intro_movie|endgame_movie'))) {
            [void]$node.RemoveChild($movie)
        }
    }
    foreach ($node in $xml.SelectNodes('/config/disk/data_path|/config/video/hd_pack|/config/video/hd_pack_si')) {
        $node.InnerText = (Resolve-Path -LiteralPath (Join-Path $base $node.InnerText)).Path.Replace('\','/')
    }
    $xml.config.gameplay.skip_splash = 'yes'
    if (!$DefaultAudio) {
        $audio = $xml.SelectSingleNode('/config/audio')
        if (!$audio) { $audio = $xml.DocumentElement.AppendChild($xml.CreateElement('audio')) }
        $enabled = $audio.SelectSingleNode('enabled')
        if (!$enabled) { $enabled = $audio.AppendChild($xml.CreateElement('enabled')) }
        $enabled.InnerText = 'no'
        if ($Sfx) {
            $audio.InnerXml = '<enabled>yes</enabled><effects><enabled>yes</enabled><midi>no</midi></effects><midi><enabled>no</enabled></midi>'
        }
    }
    $settings = [Xml.XmlWriterSettings]::new()
    $settings.Encoding = [Text.UTF8Encoding]::new($false)
    $settings.Indent = $true
    $settings.OmitXmlDeclaration = $true
    $writer = [Xml.XmlWriter]::Create($cfg,$settings)
    try { $xml.Save($writer) } finally { $writer.Close() }
    [IO.File]::AppendAllText($cfg,"`n")
    $argsList = @('-p','-c',"$id.cfg")
    if ($flag) { $argsList += @($flag,'--nomenu') }
    $last = if ($Reload -and $flag) { 2 } else { 1 }
    for ($i=1; $i -le $last; $i++) {
        $log = Join-Path $run "$id-$i.log"
        $watch = [Diagnostics.Stopwatch]::StartNew()
        $proc = Start-Process -FilePath (Join-Path $base 'Exult.exe') -ArgumentList $argsList -WindowStyle Hidden -WorkingDirectory $run -RedirectStandardOutput $log -RedirectStandardError "$log.err" -PassThru
        try {
            $out = ''
            while (!$proc.HasExited -and $watch.Elapsed.TotalSeconds -lt 420) {
                Start-Sleep -Milliseconds 150
                $out = '' + (Get-Content -LiteralPath $log -Raw)
                if ($out.Contains('Game resumed') -or (!$flag -and $out.Contains('launcher frames')) -or
                    (Select-String -LiteralPath "$log.err" -Pattern "Game '.*' not found")) { break }
            }
            $proc.Refresh()
            Write-Output ("$id #$i {0:N2}s, peak resident {1:N0} MiB, private {2:N0} MiB" -f $watch.Elapsed.TotalSeconds,($proc.PeakWorkingSet64/1MB),($proc.PrivateMemorySize64/1MB))
            $out -split "\r?\n" | Select-String 'Exult version|Architecture:|Built at:|^HD:|^Starting a |identity |resumed|Opening digital SFX|Audio opened' | ForEach-Object Line
            if (!$out.Contains('Build Architecture: x86_64')) { throw "Wrong build or no output in $log" }
            if (!$flag) {
                if ($out -notmatch 'HD: [1-9]\d* launcher frames' -or $out.Contains('frames loaded,')) { throw 'Launcher failed' }
                continue
            }
            $pack = if ($id -eq 'bg') { $xml.config.video.hd_pack } else { $xml.config.video.hd_pack_si }
            $count = 0
            $colored = 0
            foreach ($file in 'frames','npcs','sprites','faces') {
                $records = [IO.File]::ReadAllLines((Join-Path $pack "$file.txt")) -match '^\s*\d'
                $count += $records.Count
                $colored += ($records -match '\brgb\b').Count
            }
            if (!$out.Contains("HD: $count frames loaded, 0 skipped.") -or !$out.Contains('Game resumed') -or
                !$out.Contains("HD: $colored full-color frames") -or ([regex]::Matches($out,'frames loaded,')).Count -ne 1 -or
                !$out.Contains("found game with identity '$identity'") -or !$out.Contains("gamedat-$key") -or
                !$out.Contains("saves-$key") -or ($i -eq 2 -and !$out.Contains("Gamedat identity $identity")) -or
                (Select-String -LiteralPath "$log.err" -Pattern 'HD:|Illegal egg')) { throw "Runtime check failed in $log" }
            if (!$Baseline -and !$out.Contains('Pack limit 8192 MiB.')) { throw 'Wrong limit' }
            if ($NoCache -or $RequireCache) {
                $hits = if ($NoCache) { 0 } else { $count }
                if (!$out.Contains("HD: Artwork cache $hits/$count frames.")) { throw "Unexpected cache coverage in $log" }
            }
            if (!$Baseline -and (!$out.Contains('HD: Speech lettering loaded') -or !$out.Contains('HD: 49 game pointers loaded.'))) {
                throw "HD lettering or pointers unavailable in $log"
            }
            if ($Sfx -and ($out -notmatch "Opening digital SFX.*sqsfx$id\.flx" -or !$out.Contains('Audio opened'))) {
                throw "Wrong digital effects pack or mixer unavailable in $log"
            }
            if (!$Baseline -and $xml.config.disk.game.$key.hd_environment -eq 'yes' -and
                !$out.Contains("HD: Environment enabled for $($id.ToUpperInvariant()).")) { throw 'Environment disabled' }
            Start-Sleep -Milliseconds 500
        } finally {
            if (!$proc.HasExited) { $proc.Kill(); $proc.WaitForExit() }
            $proc.Dispose()
        }
    }
}
$video,$sound,$render = $env:SDL_VIDEO_DRIVER,$env:SDL_AUDIO_DRIVER,$env:SDL_RENDER_DRIVER
$disable,$verify = $env:EXULT_HD_NO_CACHE,$env:EXULT_HD_VERIFY_CACHE
try {
    if ($NoCache) { $env:EXULT_HD_NO_CACHE = '1' }
    if ($RequireCache) { $env:EXULT_HD_NO_CACHE = $null }
    if ($VerifyCache) { $env:EXULT_HD_VERIFY_CACHE = '1' }
    $env:SDL_VIDEO_DRIVER = 'dummy'
    $env:SDL_AUDIO_DRIVER = 'dummy'
    $env:SDL_RENDER_DRIVER = 'software'
    if (($Menu -or $Game -eq 'menu') -and !$Baseline) { Invoke-ProfileTest 'menu' $Stage 'exult.cfg' '' '' '' }
    if ($Game -in 'bg','both') {
        $bg = if ($Baseline) { 'Trinsic' } else { $Stage }
        $file = if ($Baseline) { 'trinsic.cfg' } else { 'exult.cfg' }
        Invoke-ProfileTest 'bg' $bg $file '--fov' 'FORGE' 'forgeofvirtue'
    }
    if ($Game -in 'si','both') {
        $si = if ($Baseline) { 'Serpent-Isle' } else { $Stage }
        $file = if ($Baseline) { 'serpent-isle.cfg' } else { 'exult.cfg' }
        Invoke-ProfileTest 'si' $si $file '--ss' 'SILVER SEED' 'silverseed'
    }
} finally {
    $env:EXULT_HD_NO_CACHE,$env:EXULT_HD_VERIFY_CACHE = $disable,$verify
    $env:SDL_VIDEO_DRIVER,$env:SDL_AUDIO_DRIVER,$env:SDL_RENDER_DRIVER = $video,$sound,$render
}
