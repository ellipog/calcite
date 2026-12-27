# Installs a Calcite server on Windows:
#
#     irm https://calcitemc.com/install.ps1 | iex
#     irm https://calcitemc.com/install-stable.ps1 | iex
#
# The first gets the newest nightly from github.com/ellipog/calcite, or with -Release the newest
# stable release. The second gets the newest stable release, or with -Nightly the newest nightly.
# Both are this file, with another $defaultChannel (site/src/lib/install.ts).
#
# It checks the download's SHA-256, unpacks it into %USERPROFILE%\calcite, asks a few questions (the
# build, the server's name, who may join, Minecraft's EULA), puts a shortcut on the desktop and
# starts the server. No administrator rights are needed.
#
# Run the first again to update the program. A server on a stable release gets the next one, and
# one on a nightly the newest nightly. The world, the settings, the player lists and the plugins
# are never replaced.
#
# The same file is setup.ps1 in the Windows archives, where start.cmd runs it with -FirstStart to
# ask the questions before a new server's first start, and uninstall.cmd runs it with
# -Uninstall -Hold, which keeps the window open at the end.
#
# With options:
#
#     & ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Release
#     & ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Dir D:\server -Set max-players=8
#
# This form works on every PC. Windows doesn't run a downloaded .ps1 file until that's allowed.
#
#   -Dir DIR         The folder to install in
#   -Nightly         The newest nightly, which is what a new server gets from install.ps1
#   -Release         The newest stable release, which is what install-stable.ps1 gets
#   -Build TAG       One build, such as nightly-2026-12-21 or 1.0.0, in place of the newest
#   -Cpu KIND        auto, standard or legacy (for x86-64 processors without AVX2)
#   -Set KEY=VALUE   server.properties settings for a new server, with commas between
#   -CalciteSet KEY=VALUE  The same for calcite.properties
#   -Op NAME         Players who may join and use every command, with commas between
#   -Allow NAME      Players who may join; turns the whitelist on
#   -AcceptEula      You agree to Minecraft's EULA (https://aka.ms/MinecraftEULA)
#   -Yes             Ask nothing. Minecraft's EULA still needs -AcceptEula
#   -NoShortcut      Make no shortcuts
#   -NoStart         Don't start the server at the end
#   -Uninstall       Remove the program and the shortcuts from -Dir. It asks before it deletes a
#                    world, and with -Yes keeps it
param(
    [string]$Dir,
    [string]$Build,
    [switch]$Release,
    [switch]$Nightly,
    [ValidateSet('auto', 'standard', 'legacy')][string]$Cpu = 'auto',
    [string[]]$Set = @(),
    [string[]]$CalciteSet = @(),
    [string[]]$Op = @(),
    [string[]]$Allow = @(),
    [switch]$AcceptEula,
    [switch]$Yes,
    [switch]$NoShortcut,
    [switch]$NoStart,
    [switch]$Uninstall,
    [switch]$FirstStart,
    [switch]$Hold
)

# Through iex this runs in the window's own scope, so everything below is in a block of its own
# and leaves no settings or functions behind.
& {
    $ErrorActionPreference = 'Stop'
    # Invoke-WebRequest is many times slower while it draws its progress bar.
    $ProgressPreference = 'SilentlyContinue'
    # Windows PowerShell 5.1 may not offer TLS 1.2 by itself, which GitHub requires.
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

    # What to install when no option says. The site serves this as release in install-stable.ps1.
    $defaultChannel = ''
    if ($defaultChannel -eq 'release' -and -not $Nightly) { $Release = $true }

    $repo = 'https://github.com/ellipog/calcite'
    # Where the release list and the downloads come from. Set these for a mirror or a test.
    $releases = if ($env:CALCITE_RELEASES) { $env:CALCITE_RELEASES } else { 'https://calcitemc.com/api/releases.json' }
    $downloads = if ($env:CALCITE_DOWNLOADS) { $env:CALCITE_DOWNLOADS } else { "$repo/releases/download" }
    $latest = if ($env:CALCITE_LATEST) { $env:CALCITE_LATEST } else { "$repo/releases/latest/download/nightly.json" }
    $profiles = if ($env:CALCITE_PROFILES) { $env:CALCITE_PROFILES } else { 'https://api.mojang.com/users/profiles/minecraft' }
    $eulaLink = 'https://aka.ms/MinecraftEULA'
    $docs = 'https://calcitemc.com/docs'
    # What an install puts in the server's folder. Only these are ever replaced or removed. The last
    # has the tag of the build that's installed, which the server keeps up to date.
    $program = 'calcite.exe', 'calcite.pdb', 'wasmtime.dll', 'start.cmd', 'uninstall.cmd', 'setup.ps1', 'LICENSE', 'NOTICE', 'README.txt', 'THIRD_PARTY.txt', '.calcite-build'
    $tagPattern = '\A((nightly|\d{1,4}(\.\d{1,4}){1,2})-\d{4}-\d{2}-\d{2}(\.\d+)?|nightly-\d{1,4}(\.\d{1,4}){1,2}|v\d{1,4}(\.\d{1,4}){2})\z'
    # What `update` leaves beside the program.
    $updates = 'calcite.prev.exe', 'calcite.new.exe', 'calcite.exe.kept', 'calcite.exe.swapping', 'calcite.exe.update-undone',
        'wasmtime.dll.prev', 'wasmtime.dll.new', 'wasmtime.dll.kept', 'wasmtime.dll.prev-none', 'calcite.pdb.prev', 'calcite.pdb.new',
        'calcite.prev.exe.old', 'calcite.prev.exe.old2', 'calcite.exe.kept.old', 'calcite.exe.kept.old2',
        'wasmtime.dll.prev.old', 'wasmtime.dll.prev.old2', 'wasmtime.dll.kept.old', 'wasmtime.dll.kept.old2'
    $utf8 = New-Object Text.UTF8Encoding $false
    # With -File, PowerShell passes a list with commas as one word.
    $Set = @($Set -split ',(?=[a-z0-9.-]+=)')
    $CalciteSet = @($CalciteSet -split ',(?=[a-z0-9.-]+=)')
    $Op = @($Op -split '[,\s]+' | Where-Object { $_ })
    $Allow = @($Allow -split '[,\s]+' | Where-Object { $_ })
    # start.cmd reads this status as "don't start the server".
    $declined = 2

    function Write-Title($text) { Write-Host ''; Write-Host $text -ForegroundColor White }
    function Write-Done($text) { Write-Host '+ ' -ForegroundColor Green -NoNewline; Write-Host $text }

    # Asks, and gives the answer, or $default when it's empty. $hint says what to type, where that
    # isn't plain.
    function Read-Answer($question, $default, $hint) {
        Write-Host ''
        Write-Host $question
        if (-not $hint) { $hint = "Type it, or press Enter for $default" }
        $answer = Read-Host "  $hint"
        # The input ended, so no more answers are coming.
        if ($null -eq $answer) { throw 'the window closed before an answer.' }
        $answer = ($answer -replace '[\x00-\x1f\x7f]', '').Trim()
        if ($answer) { return $answer }
        return $default
    }

    function Read-YesNo($question, [bool]$default) {
        while ($true) {
            $word = if ($default) { 'yes' } else { 'no' }
            switch -Regex (Read-Answer $question $word "Type yes or no, or press Enter for $word") {
                '^(y|yes)$' { return $true }
                '^(n|no)$' { return $false }
            }
        }
    }

    function Read-Choice($question, $default, $choices) {
        while ($true) {
            $answer = Read-Answer "$question ($($choices -join ', '))" $default
            if ($choices -contains $answer) { return $answer.ToLowerInvariant() }
            Write-Host "Please type one of: $($choices -join ', ')"
        }
    }

    function Read-Number($question, $default, $least, $most) {
        while ($true) {
            $answer = Read-Answer $question "$default"
            if ($answer -match '^\d{1,5}$' -and [int]$answer -ge $least -and [int]$answer -le $most) { return $answer }
            Write-Host "Please type a number from $least to $most."
        }
    }

    # Whether something on this PC listens on a TCP port.
    function Test-Taken([int]$port) {
        return [bool]([Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners() | Where-Object { $_.Port -eq $port })
    }

    # The first port from $port on that nothing listens on.
    function Get-FreePort([int]$port) {
        while ($port -lt 65535 -and (Test-Taken $port)) { $port++ }
        return $port
    }

    function Read-Port([int]$free) {
        if ($free -ne 25565) {
            Write-Host ''
            Write-Host "Port 25565, Minecraft's usual one, is already in use on this PC, perhaps by another server."
        }
        while ($true) {
            $port = Read-Number 'Which port should players join on?' $free 1 65535
            if (-not (Test-Taken $port)) { return $port }
            Write-Host "Port $port is already in use too."
        }
    }

    function Test-Player($name) { return $name -match '\A[A-Za-z0-9_]{1,16}\z' }

    function Read-Players($question, $hint) {
        while ($true) {
            $names = @((Read-Answer $question '' $hint) -split '[,;\s]+' | Where-Object { $_ })
            $bad = @($names | Where-Object { -not (Test-Player $_) })
            if (-not $bad) { return , $names }
            Write-Host "`"$($bad[0])`" isn't a Minecraft name. Names have letters, digits and _, up to 16."
        }
    }

    # A value as a properties file reads it. Characters outside ASCII are written as \uXXXX.
    function Format-Value([string]$value) {
        $out = New-Object Text.StringBuilder
        foreach ($c in $value.ToCharArray()) {
            if ($c -eq '\') { [void]$out.Append('\\') }
            elseif ($c -eq ' ' -and $out.Length -eq 0) { [void]$out.Append('\ ') }
            elseif ([int]$c -gt 126) { [void]$out.AppendFormat('\u{0:X4}', [int]$c) }
            elseif ([int]$c -ge 32) { [void]$out.Append($c) }
        }
        return $out.ToString()
    }

    # KEY=VALUE options as an ordered table.
    function ConvertFrom-Setting($option, $given) {
        $table = [ordered]@{}
        foreach ($s in $given) {
            if ($s -notmatch '\A([a-z0-9.-]+)=([^\r\n]*)\z') { throw "$option takes KEY=VALUE, not `"$s`"." }
            $table[$Matches[1]] = $Matches[2]
        }
        return $table
    }

    function Save-Text($path, $lines) { [IO.File]::WriteAllText($path, (($lines -join "`n") + "`n"), $utf8) }

    # A Minecraft account by name, from Mojang, or nothing.
    function Get-Account($name) {
        try { $found = Invoke-RestMethod -UseBasicParsing -TimeoutSec 15 "$profiles/$name" } catch { return $null }
        if ("$($found.id)" -notmatch '\A[0-9a-f]{32}\z' -or -not (Test-Player "$($found.name)")) { return $null }
        return [pscustomobject]@{ Uuid = ([guid]$found.id).ToString(); Name = $found.name }
    }

    # Asks for the first settings and writes them and the player lists, each only where there's
    # no such file yet. $stable says that the server is a stable release.
    function New-Setting($folder, [bool]$ask, [bool]$stable) {
        $file = Join-Path $folder 'server.properties'
        if (Test-Path -LiteralPath $file) { return }
        $settings = ConvertFrom-Setting '-Set' $Set
        $calcite = ConvertFrom-Setting '-CalciteSet' $CalciteSet
        $put = { param($key, $value) if (-not $settings.Contains($key)) { $settings[$key] = $value } }
        $admins = @($Op)
        $allowed = @($Allow)
        foreach ($name in $admins + $allowed) { if (-not (Test-Player $name)) { throw "`"$name`" isn't a Minecraft name." } }
        $free = Get-FreePort 25565
        if ($ask) {
            Write-Title 'Your server'
            Write-Host 'Everything here can be changed later.'
            & $put 'motd' (Read-Answer 'What should it be called in the server list?' 'A Minecraft Server')
            if (-not $admins) { $admins = Read-Players "What's your Minecraft name? It makes you the admin" 'Type it, or press Enter to skip' }
            if (-not $allowed) {
                if (Read-YesNo 'Let only people you list join? If not, anyone who can reach the server can' $true) {
                    & $put 'white-list' 'true'
                    while ($true) {
                        $allowed = Read-Players 'Who else may join?' 'Type their Minecraft names with commas between, or press Enter for nobody yet'
                        if ($allowed.Count + $admins.Count -gt 0) { break }
                        Write-Host 'Nobody could join yet. You can add people later with: whitelist add NAME'
                        if (Read-YesNo 'Go on with an empty list?' $false) { break }
                    }
                } else { & $put 'white-list' 'false' }
            }
            if (-not $calcite.Contains('auto-update') -and -not (Test-Path -LiteralPath (Join-Path $folder 'calcite.properties')) -and
                (Read-YesNo "Put new builds for the same Minecraft version in by themselves, while nobody is online?$(if (-not $stable) { ' Nightly builds can have bugs' })" $false)) {
                $calcite['auto-update'] = 'apply'
                $calcite['auto-update-when'] = 'empty'
            }
            if (Read-YesNo 'Change more settings (game mode, difficulty, world, players, port)?' $false) {
                & $put 'gamemode' (Read-Choice 'Game mode' 'survival' ('survival', 'creative', 'adventure', 'spectator'))
                & $put 'difficulty' (Read-Choice 'Difficulty' 'easy' ('peaceful', 'easy', 'normal', 'hard'))
                & $put 'max-players' (Read-Number 'Most players at once' 20 1 1000)
                & $put 'level-type' ('minecraft:' + (Read-Choice 'World type' 'normal' ('normal', 'flat', 'large_biomes', 'amplified')))
                & $put 'level-seed' (Read-Answer 'World seed' '' 'Type one, or press Enter for a random one')
                & $put 'view-distance' (Read-Number 'View distance in chunks' 10 2 32)
                if (-not $settings.Contains('server-port')) { & $put 'server-port' (Read-Port $free) }
            } elseif ($free -ne 25565 -and -not $settings.Contains('server-port')) { & $put 'server-port' (Read-Port $free) }
        } elseif ($free -ne 25565 -and -not $settings.Contains('server-port')) {
            & $put 'server-port' "$free"
            Write-Done "Port 25565 is already in use on this PC, so this server gets $free"
        }
        # The bar with the server's speed and players, at the bottom of its window.
        if (-not $calcite.Contains('console-dashboard')) { $calcite['console-dashboard'] = 'bottom' }
        if ($allowed) { & $put 'white-list' 'true' }
        $white = @()
        $operators = @()
        $seen = @()
        foreach ($name in $admins + $allowed) {
            if ($seen -contains $name) { continue }
            $seen += $name
            $isAdmin = $admins -contains $name
            $account = Get-Account $name
            if (-not $account) {
                $command = if ($isAdmin) { "op $name   and: whitelist add $name" } else { "whitelist add $name" }
                Write-Host "Couldn't look up $name. Once the server runs, type: $command"
                continue
            }
            $entry = "`"uuid`": `"$($account.Uuid)`", `"name`": `"$($account.Name)`""
            $white += "  { $entry }"
            if ($isAdmin) { $operators += "  { $entry, `"level`": 4, `"bypassesPlayerLimit`": false }" }
        }
        Save-Text $file (@('#Minecraft server properties', '#Calcite adds the other settings, at their defaults, on its first start') + @($settings.Keys | ForEach-Object { "$_=$(Format-Value $settings[$_])" }))
        foreach ($list in @(, @('whitelist.json', $white)) + @(, @('ops.json', $operators))) {
            $path = Join-Path $folder $list[0]
            if ($list[1] -and -not (Test-Path -LiteralPath $path)) { Save-Text $path @('[', ($list[1] -join ",`n"), ']') }
        }
        $path = Join-Path $folder 'calcite.properties'
        if ($calcite.Count -and -not (Test-Path -LiteralPath $path)) { Save-Text $path @($calcite.Keys | ForEach-Object { "$_=$(Format-Value $calcite[$_])" }) }
        Write-Done 'Wrote the settings to server.properties'
    }

    function Test-Eula($folder) {
        $path = Join-Path $folder 'eula.txt'
        return (Test-Path -LiteralPath $path) -and [bool](Select-String -LiteralPath $path -Pattern '^\s*eula\s*[=:]\s*true\s*$' -Quiet)
    }

    # Whether Minecraft's EULA is agreed to, asking where it isn't yet.
    function Confirm-Eula($folder, [bool]$ask) {
        if (Test-Eula $folder) { return $true }
        $agreed = [bool]$AcceptEula
        if (-not $agreed -and $ask) {
            Write-Title "Minecraft's EULA"
            Write-Host "To run a Minecraft server you have to agree to Mojang's EULA: $eulaLink"
            $agreed = Read-YesNo 'Have you read it, and do you agree?' $false
        }
        if ($agreed) { Save-Text (Join-Path $folder 'eula.txt') @("#You agreed to the Minecraft EULA ($eulaLink) when you set up Calcite.", 'eula=true') }
        return $agreed
    }

    function Get-Port($folder) {
        $line = Select-String -LiteralPath (Join-Path $folder 'server.properties') -Pattern '^server-port=(\d+)' -ErrorAction SilentlyContinue | Select-Object -Last 1
        if ($line) { return [int]$line.Matches[0].Groups[1].Value }
        return 25565
    }

    function Show-Join($folder, $minecraft) {
        $port = Get-Port $folder
        $suffix = if ($port -eq 25565) { '' } else { ":$port" }
        # The address of the network card that has the way out, not a virtual one's.
        $lan = $null
        # A server-ip is an address someone picked, so there's none to guess.
        $bound = Select-String -LiteralPath (Join-Path $folder 'server.properties') -Pattern '^server-ip=.' -Quiet -ErrorAction SilentlyContinue
        if (-not $bound) { try {
            $probe = New-Object Net.Sockets.UdpClient
            $probe.Connect('192.0.2.1', 9)
            $lan = $probe.Client.LocalEndPoint.Address.ToString()
            $probe.Close()
        } catch { } }
        Write-Title 'Join it'
        $game = if ($minecraft) { "Minecraft: Java Edition $minecraft" } else { 'Minecraft: Java Edition' }
        Write-Host "In $game, open Multiplayer, Add Server, and give it:"
        Write-Host "  On this PC               localhost$suffix"
        if ($lan) { Write-Host "  On the same network      $lan$suffix" }
        Write-Host "  From anywhere else       $docs/friends says how"
        Write-Host 'If Windows asks about its firewall, allow private networks so others at home can join.'
        Write-Title 'Stop it'
        Write-Host 'Type stop in its window and press Enter. That saves the world too.'
        if (Test-Path -LiteralPath (Join-Path $folder 'uninstall.cmd')) { Write-Host 'To remove it for good, open uninstall.cmd in its folder.' }
        Write-Title 'Need help?'
        Write-Host '  Type help in the server''s window for its commands'
        Write-Host "  The guide        $docs/start"
        Write-Host "  The console      $docs/console"
        Write-Host '  Ask people       https://calcitemc.com/discord'
        Write-Host ''
    }

    function Show-Stopped($folder, $why) {
        Write-Host ''
        Write-Host "=== The server is installed, but it isn't running ===" -ForegroundColor Red
        Write-Host "Why:     $why"
        Write-Host "Folder:  $folder"
        Write-Host "Then:    open $(Join-Path $folder 'start.cmd')"
        Write-Host 'Help:    https://calcitemc.com/discord'
    }

    # Opens start.cmd in a window of its own and waits until the server says it's ready. Gives
    # nothing then, and why it isn't running otherwise.
    function Start-Server($folder) {
        $port = Get-Port $folder
        if (Test-Taken $port) {
            return "Port $port is already in use on this PC, perhaps by another server. Change server-port in $(Join-Path $folder 'server.properties') to $(Get-FreePort $port), which is free."
        }
        $log = Join-Path $folder 'logs\latest.log'
        $since = [DateTime]::UtcNow
        Start-Process -FilePath (Join-Path $folder 'start.cmd') -WorkingDirectory $folder
        Write-Host 'Starting the server in its own window' -NoNewline
        $seen = $false
        $text = ''
        for ($i = 0; $i -lt 180; $i++) {
            Start-Sleep -Seconds 1
            Write-Host '.' -NoNewline
            # Asked before the log is read, so a server that ends has its last lines in it.
            $running = Test-Running $folder
            if ($running) { $seen = $true }
            if ((Test-Path -LiteralPath $log) -and (Get-Item -LiteralPath $log).LastWriteTimeUtc -ge $since) {
                try {
                    $file = New-Object IO.FileStream $log, 'Open', 'Read', 'ReadWrite, Delete'
                    $reader = New-Object IO.StreamReader $file
                    $text = $reader.ReadToEnd()
                    $reader.Dispose()
                } catch { }
            }
            if ($running -and $text -match 'Done \(.*\)! For help') { Write-Host ''; return }
            if (-not $running -and ($seen -or $i -ge 20)) {
                Write-Host ''
                if ($text) {
                    Write-Host 'The end of its log:'
                    ($text.TrimEnd() -split "\r?\n") | Select-Object -Last 12 | ForEach-Object { Write-Host "  $_" }
                }
                if ($text -match 'FAILED TO BIND TO PORT') { return "It couldn't use the address in $(Join-Path $folder 'server.properties'). Check server-ip there, which is empty on most servers, and server-port." }
                return 'It stopped while it was starting. Its own window says more.'
            }
        }
        Write-Host ''
        return "It's still starting after three minutes. Its own window shows how far it is."
    }

    # The questions before a new server's first start, in the folder it starts in.
    function Start-Setup {
        $folder = (Get-Location -PSProvider FileSystem).ProviderPath
        # A service, a panel or a script has nobody to ask: the server then starts as vanilla does.
        if ([Console]::IsInputRedirected) { return 0 }
        Write-Host 'Welcome to Calcite, a server for Minecraft: Java Edition.' -ForegroundColor White
        # The archive's own notes start with "Calcite 1.0.0 for" or "Calcite nightly for".
        $stable = [bool](Select-String -LiteralPath (Join-Path $folder 'README.txt') -Pattern '\ACalcite \d' -Quiet -ErrorAction SilentlyContinue)
        New-Setting $folder $true $stable
        if (-not (Confirm-Eula $folder $true)) {
            Write-Host "The server can't run without that. Start it again if you change your mind."
            return $declined
        }
        Show-Join $folder ''
        return 0
    }

    # The release list on calcitemc.com, or nothing if it didn't come.
    function Get-List {
        try { return Invoke-RestMethod -UseBasicParsing -TimeoutSec 30 $releases } catch { return $null }
    }

    # The newest stable release, or nothing when there's none: the first one in the release list, or
    # else the one GitHub has as the latest, as the list goes without them when the site gets no
    # answer from GitHub.
    function Get-NewestRelease($list) {
        $stable = '\Av\d{1,4}(\.\d{1,4}){2}\z'
        $tag = if ($list -and $list.releases) { @($list.releases)[0].tag } else { '' }
        if ("$tag" -notmatch $stable) {
            try { $tag = (Invoke-RestMethod -UseBasicParsing -TimeoutSec 30 $latest).tag } catch { }
        }
        if ("$tag" -match $stable) { return "$tag" }
        return ''
    }

    # When main was last taken into a build, as YYYYMMDDHHMMSS, or nothing. Builds from before that
    # was written down came from main itself. It's read as text: PowerShell 7 makes dates of these.
    function Get-MainTime($tag) {
        try { $text = (New-Object Net.WebClient).DownloadString("$downloads/$tag/nightly.json") } catch { return '' }
        foreach ($key in 'base', 'committed') {
            if ($text -match "`"$key`":\s*`"(\d{4}-\d{2}-\d{2}T[\d:]{8})Z`"") { return $Matches[1] -replace '\D' }
        }
        return ''
    }

    # For the stable release $tag: when the server has a build, $have, that's newer, or may be, the
    # older one may not read everything that one saved. It asks then, or says so if someone named the
    # build or its kind, or else stops.
    function Confirm-Older($tag, $have, [bool]$ask, [bool]$asked) {
        if (-not $have -or $tag -notlike 'v*') { return }
        $than = 'is older than'
        if ($have -like 'v*') {
            if ([version]$tag.Substring(1) -ge [version]$have.Substring(1)) { return }
        } else {
            $ours = Get-MainTime $have
            $theirs = Get-MainTime $tag
            if (-not $ours) {
                # Nightlies are deleted after 30 days. It's from no later than the day in its name.
                $than = 'may be older than'
                if ($have -match '-(\d{4})-(\d{2})-(\d{2})(\.\d+)?\z') { $ours = $Matches[1] + $Matches[2] + $Matches[3] + '235959' }
            }
            if (-not $theirs) { $than = 'may be older than' }
            if ($ours -and $theirs -and [long]$ours -le [long]$theirs) { return }
        }
        $older = "Calcite $($tag.Substring(1)) $than $($have -replace '\Av'), which this server runs, and may not read everything it saved."
        if ($ask) {
            if (-not (Read-YesNo "$older Install it anyway? Back up the world first" $false)) { throw 'nothing was changed. For the newest nightly, use -Nightly.' }
        } elseif ($asked) { Write-Host $older }
        else { throw "$older Nothing was changed. Wait for the next stable release, or use -Release to install this one anyway." }
    }

    # Which build to install in $folder. -Build, -Release and -Nightly say so. Otherwise a server
    # goes on with the kind its settings name, or that it has now, and a new one is asked about.
    function Get-Build($folder, [bool]$ask) {
        if ($Release -and $Nightly) { throw 'pick one of -Release and -Nightly.' }
        $have = ''
        if (Test-Path -LiteralPath (Join-Path $folder 'calcite.exe')) {
            $have = "$(Get-Content -LiteralPath (Join-Path $folder '.calcite-build') -TotalCount 1 -ErrorAction SilentlyContinue)"
            if ($have -notmatch $tagPattern) { $have = '' }
        }
        if ($Build) {
            # 1.0.0 is as good as v1.0.0.
            $tag = if ("v$Build" -match $tagPattern) { "v$Build" } else { $Build }
            if ($tag -notmatch $tagPattern) { throw "`"$tag`" isn't a release. They're listed at $repo/releases." }
            Confirm-Older $tag $have $ask $true
            return $tag
        }
        $follows = ''
        # The last line counts, as it does for the server.
        $line = Select-String -LiteralPath (Join-Path $folder 'calcite.properties') -Pattern '^\s*update-channel\s*[=:\s]\s*(\S*)\s*$' -CaseSensitive -ErrorAction SilentlyContinue | Select-Object -Last 1
        if ($line -and $line.Matches[0].Groups[1].Value -cin 'release', 'nightly') { $follows = $line.Matches[0].Groups[1].Value }
        $list = Get-List
        $asked = $Release -or $Nightly
        $channel = 'nightly'
        if ($asked) {
            if ($Release) { $channel = 'release' }
            if ($follows -and $follows -ne $channel) {
                Write-Host "update-channel=$follows in $(Join-Path $folder 'calcite.properties') is what the server's own updates go by. To change that too, type in its window: update channel $channel"
            }
        } elseif ($follows) { $channel = $follows }
        elseif (Test-Path -LiteralPath (Join-Path $folder 'calcite.exe')) { if ($have -like 'v*') { $channel = 'release' } }
        elseif ($ask) {
            $stable = Get-NewestRelease $list
            # Until there's a stable release there's nothing to pick.
            if ($stable -and (Read-Choice "Which builds should it run? A nightly comes out every day, with everything new. A stable one, now $($stable.Substring(1)), comes out about once a week, after a time with only fixes" 'nightly' ('nightly', 'stable')) -eq 'stable') { $channel = 'release' }
        }
        if ($channel -ne 'release') { return Get-Newest $list }
        $tag = Get-NewestRelease $list
        if (-not $tag) {
            if (-not $list) { throw "could not find the newest stable release. Check this PC's internet connection." }
            throw "there's no stable release yet. For the newest nightly, use -Nightly."
        }
        Confirm-Older $tag $have $ask $asked
        return $tag
    }

    function Get-Newest($list) {
        $tag = if ($list) { @($list.lines)[0].tag } else { '' }
        if ("$tag" -match '\Anightly-\d{4}-\d{2}-\d{2}(\.\d+)?\z') { return "$tag" }
        try {
            $feed = (Invoke-WebRequest -UseBasicParsing -TimeoutSec 30 "$repo/releases.atom").Content
            if ("$feed" -match 'releases/tag/(nightly-\d{4}-\d{2}-\d{2}(\.\d+)?)"') { return $Matches[1] }
        } catch { }
        throw "could not find the newest build. Check this PC's internet connection."
    }

    function Get-Archive {
        # A 32-bit PowerShell says x86 and has the real one in PROCESSOR_ARCHITEW6432.
        $arch = if ($env:PROCESSOR_ARCHITEW6432) { $env:PROCESSOR_ARCHITEW6432 } else { $env:PROCESSOR_ARCHITECTURE }
        if ($arch -eq 'ARM64') { return 'calcite-windows-arm64.zip' }
        if ($arch -ne 'AMD64') { throw "Calcite has no Windows build for $arch." }
        $legacy = $Cpu -eq 'legacy'
        if ($Cpu -eq 'auto') {
            try {
                $kernel = Add-Type -PassThru -Namespace CalciteInstall -Name Kernel -MemberDefinition '[DllImport("kernel32.dll")] public static extern bool IsProcessorFeaturePresent(uint feature);'
                # PF_AVX2_INSTRUCTIONS_AVAILABLE
                $legacy = -not $kernel::IsProcessorFeaturePresent(40)
            } catch { }
        }
        if ($legacy) { return 'calcite-windows-x64-v2.zip' }
        return 'calcite-windows-x64.zip'
    }

    function Get-ShortcutPath {
        foreach ($place in 'DesktopDirectory', 'Programs') {
            $at = [Environment]::GetFolderPath($place)
            if ($at) { Join-Path $at 'Calcite server.lnk' }
        }
    }

    # Makes the shortcuts, or with $remove takes away those that start this folder's server.
    function Set-Shortcut($folder, [bool]$remove) {
        $shell = New-Object -ComObject WScript.Shell
        $target = Join-Path $folder 'start.cmd'
        foreach ($path in Get-ShortcutPath) {
            $exists = Test-Path -LiteralPath $path
            $link = $shell.CreateShortcut($path)
            $ours = $exists -and $link.TargetPath -eq $target
            if ($remove) {
                if ($ours) { Remove-Item -LiteralPath $path }
            } elseif (-not $exists -or $ours) {
                $link.TargetPath = $target
                $link.WorkingDirectory = $folder
                $link.IconLocation = "$(Join-Path $folder 'calcite.exe'),0"
                $link.Description = 'Start the Calcite Minecraft server'
                $link.Save()
            }
        }
    }

    function Test-Running($folder) {
        $exe = Join-Path $folder 'calcite.exe'
        return [bool](Get-Process -Name calcite -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $exe })
    }

    # Deletes a folder. A link in it goes, and never what it points to: Remove-Item in Windows
    # PowerShell doesn't promise that.
    function Remove-Tree([IO.DirectoryInfo]$folder) {
        if (-not ($folder.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
            foreach ($item in $folder.GetFileSystemInfos()) {
                if ($item -is [IO.DirectoryInfo]) { Remove-Tree $item }
                else {
                    if ($item.IsReadOnly) { $item.IsReadOnly = $false }
                    $item.Delete()
                }
            }
        }
        [IO.Directory]::Delete($folder.FullName, $false)
    }

    function Uninstall-Server($folder) {
        if (-not (Test-Path -LiteralPath (Join-Path $folder 'calcite.exe'))) { throw "there's no Calcite server in $folder. Give its folder with -Dir." }
        if (Test-Running $folder) { throw 'the server is running. Type stop in its window first.' }
        Set-Shortcut $folder $true
        foreach ($name in $program + $updates) {
            $path = Join-Path $folder $name
            if (Test-Path -LiteralPath $path -PathType Leaf) { Remove-Item -LiteralPath $path }
        }
        Write-Done 'Removed Calcite'
        $answer = ''
        $left = @(Get-ChildItem -LiteralPath $folder -Force)
        # A zip unpacked straight into one of these shares it with everything else a person has there.
        $shared = @('UserProfile', 'DesktopDirectory', 'MyDocuments', 'CommonDesktopDirectory', 'CommonDocuments', 'CommonApplicationData' | ForEach-Object { [Environment]::GetFolderPath($_) }) +
            (Join-Path $env:USERPROFILE 'Downloads') + (Split-Path $env:USERPROFILE) + $env:PUBLIC + $env:OneDrive + ([IO.Path]::GetTempPath().TrimEnd('\'))
        # Nor a whole drive, or a whole share on the network.
        $own = $folder -notmatch '\A([A-Za-z]:|\\\\[^\\]+\\[^\\]+)\z' -and $shared -notcontains $folder
        if ($left -and $own -and -not $Yes -and -not [Console]::IsInputRedirected) {
            Write-Host ''
            Write-Host "Your world, settings and plugins are still in ${folder}:"
            $left | Select-Object -First 20 | ForEach-Object { Write-Host "  $($_.Name)" }
            $answer = Read-Answer "Delete all of that folder too? It can't be undone." '' 'Type delete, or press Enter to keep it'
        }
        if ($answer -ceq 'delete') {
            try { Remove-Tree (New-Object IO.DirectoryInfo $folder) } catch { throw "couldn't delete all of $folder. Close what's using it, then delete it in Explorer. ($($_.Exception.GetBaseException().Message))" }
            Write-Done "Deleted $folder"
        } else { Write-Host "Kept your world, settings and plugins in $folder" }
    }

    function Resolve-Folder($folder) {
        # As copied from Explorer, a path can have quotes around it.
        return $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($folder.Trim().Trim('"')).TrimEnd('\')
    }

    # Why a server can't go in a folder, or nothing.
    function Get-FolderProblem($folder) {
        if ($folder -match '\A[A-Za-z]:\z') { return "Pick a folder on $folder, not the whole drive." }
        if ($folder -match '\A[A-Za-z]:' -and -not (Test-Path -LiteralPath "$($folder.Substring(0, 2))\")) { return "There's no drive $($folder.Substring(0, 2)) on this PC." }
        foreach ($place in $env:SystemRoot, $env:ProgramFiles, ${env:ProgramFiles(x86)}) {
            if ($place -and "$folder\".StartsWith("$place\", [StringComparison]::OrdinalIgnoreCase)) { return "Windows doesn't let a server write its world in $place. Pick another folder." }
        }
        if (Test-Path -LiteralPath $folder -PathType Leaf) { return "$folder is a file, not a folder." }
        if (-not (Test-Path -LiteralPath $folder)) { return }
        if (Test-Path -LiteralPath (Join-Path $folder 'calcite.exe') -PathType Leaf) { return }
        # The world and settings an uninstall left are taken up again.
        if (Test-Path -LiteralPath (Join-Path $folder 'calcite.properties')) { return }
        if (Select-String -LiteralPath (Join-Path $folder 'server.properties') -Pattern '^#Calcite adds' -Quiet -ErrorAction SilentlyContinue) { return }
        if (@(Get-ChildItem -LiteralPath $folder -Force).Count) { return "$folder already has files in it that aren't a Calcite server. Pick an empty or new folder. To bring a world with you, copy it in after the install." }
    }

    function Install-Server {
        $ask = -not $Yes
        if ($ask -and [Console]::IsInputRedirected) { throw "there's no window to ask questions in. Use -Yes with the options you want." }
        Write-Host 'Calcite, a server for Minecraft: Java Edition' -ForegroundColor White
        # Wrong options are said before anything is downloaded.
        [void](ConvertFrom-Setting '-Set' $Set)
        [void](ConvertFrom-Setting '-CalciteSet' $CalciteSet)
        foreach ($name in $Op + $Allow) { if (-not (Test-Player $name)) { throw "`"$name`" isn't a Minecraft name." } }
        $default = Join-Path $env:USERPROFILE 'calcite'
        if ($Dir -or -not $ask) {
            $folder = Resolve-Folder $(if ($Dir) { $Dir } else { $default })
            $problem = Get-FolderProblem $folder
            if ($problem) { throw "$problem Give another folder with -Dir." }
        } else {
            while ($true) {
                $folder = Resolve-Folder (Read-Answer "Which folder should the server go in? It's made if it isn't there" $default "Type a folder, such as D:\Minecraft, or press Enter for $default")
                $problem = Get-FolderProblem $folder
                if (-not $problem) { break }
                Write-Host $problem
            }
        }
        $given = (ConvertFrom-Setting '-Set' $Set)['server-port']
        if ($given -and -not (Test-Path -LiteralPath (Join-Path $folder 'server.properties'))) {
            if ($given -notmatch '\A\d{1,5}\z' -or [int]$given -lt 1 -or [int]$given -gt 65535) { throw "`"$given`" isn't a port." }
            if (Test-Taken $given) { throw "port $given is already in use on this PC. Port $(Get-FreePort $given) is free." }
        }
        if (Test-Running $folder) { throw 'the server is running. Type stop in its window first, then run this again.' }

        $asset = Get-Archive
        $tag = Get-Build $folder $ask
        # A stable release is known by its number.
        $called = $tag -replace '\Av'
        $work = Join-Path ([IO.Path]::GetTempPath()) ('calcite-' + [guid]::NewGuid().ToString('N'))
        [void](New-Item -ItemType Directory $work)
        try {
            Write-Host "Downloading Calcite $called ($asset)..."
            $sums = Join-Path $work 'SHA256SUMS'
            $zip = Join-Path $work $asset
            try {
                Invoke-WebRequest -UseBasicParsing "$downloads/$tag/SHA256SUMS" -OutFile $sums
                Invoke-WebRequest -UseBasicParsing "$downloads/$tag/$asset" -OutFile $zip
            } catch { throw "could not download $called. Nightlies are kept for 30 days: $repo/releases ($($_.Exception.Message))" }
            $line = @(Get-Content -LiteralPath $sums | Where-Object { $_ -cmatch "\A([0-9a-f]{64})  $([regex]::Escape($asset))\z" })
            if ($line.Count -ne 1) { throw "$tag's checksums don't list $asset." }
            if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $line[0].Substring(0, 64)) { throw "$asset doesn't match its checksum, so nothing was installed. Try again, and report it if it goes on." }
            Write-Done 'Checked its SHA-256'
            $minecraft = ''
            try { $minecraft = "$((Invoke-RestMethod -UseBasicParsing -TimeoutSec 30 "$downloads/$tag/nightly.json").minecraft)" } catch { }
            if ($minecraft -notmatch '\A[0-9.]+\z') { $minecraft = '' }

            # Each file is taken by name, so nothing in the archive can land anywhere else.
            Add-Type -AssemblyName System.IO.Compression.FileSystem
            $new = Join-Path $work 'new'
            [void](New-Item -ItemType Directory $new)
            $archive = [IO.Compression.ZipFile]::OpenRead($zip)
            try {
                foreach ($name in $program) {
                    $entry = $archive.GetEntry("calcite/$name")
                    if ($entry) { [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, (Join-Path $new $name)) }
                }
            } finally { $archive.Dispose() }
            $exe = Join-Path $new 'calcite.exe'
            if (-not (Test-Path -LiteralPath $exe)) { throw "$asset has no server in it." }
            Save-Text (Join-Path $new '.calcite-build') @($tag)
            # Run once before anything is replaced: a processor or a Windows it isn't for shows here.
            $try = Start-Process $exe '--help' -WorkingDirectory $work -WindowStyle Hidden -PassThru
            [void]$try.Handle
            if (-not $try.WaitForExit(30000)) { $try.Kill(); throw "the server didn't answer when it was tried." }
            if ($try.ExitCode -ne 0) { throw "the server doesn't run on this PC (status $($try.ExitCode)). On an older processor, try -Cpu legacy." }

            # The old files are kept aside until every new one is in place.
            [void](New-Item -ItemType Directory -Force $folder)
            $old = Join-Path $folder ('.calcite-previous-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
            [void](New-Item -ItemType Directory $old)
            $moved = @()
            $placed = @()
            try {
                foreach ($name in $program) {
                    $at = Join-Path $folder $name
                    if (-not (Test-Path -LiteralPath (Join-Path $new $name))) { continue }
                    if (Test-Path -LiteralPath $at) { Move-Item -LiteralPath $at (Join-Path $old $name); $moved += $name }
                    Copy-Item -LiteralPath (Join-Path $new $name) $at
                    $placed += $name
                }
            } catch {
                foreach ($name in $moved) { Move-Item -Force -LiteralPath (Join-Path $old $name) (Join-Path $folder $name) }
                foreach ($name in $placed | Where-Object { $moved -notcontains $_ }) { Remove-Item -LiteralPath (Join-Path $folder $name) }
                Remove-Item -LiteralPath $old
                throw
            }
            # One an update left for the next start is the previous program's.
            Remove-Item -Force -LiteralPath (Join-Path $folder 'calcite.pdb.new') -ErrorAction SilentlyContinue
            # The new ones are in place by now, so an old one something still holds on to is no failure.
            try { Remove-Item -Recurse -Force -LiteralPath $old } catch { Write-Host "Couldn't delete the previous program. It's in $old, which you can delete." }
            Write-Done "Installed Calcite $called in $folder"
        } finally { Remove-Item -Recurse -Force -LiteralPath $work -ErrorAction SilentlyContinue }

        New-Setting $folder $ask ($tag -like 'v*')
        $agreed = Confirm-Eula $folder $ask
        if (-not $NoShortcut) {
            Set-Shortcut $folder $false
            Write-Done 'Put "Calcite server" on the desktop and in the Start menu'
        }
        if (-not $agreed) {
            $file = Join-Path $folder 'eula.txt'
            if (-not (Test-Path -LiteralPath $file)) { Save-Text $file @("#By changing the setting below to TRUE you are indicating your agreement to our EULA ($eulaLink).", 'eula=false') }
            Show-Stopped $folder "It won't start until you agree to Minecraft's EULA ($eulaLink). Set eula=true in $file, or run this installer again."
            return
        }
        $started = $false
        if ($ask -and -not $NoStart -and (Read-YesNo 'Start the server now?' $true)) {
            $why = Start-Server $folder
            if ($why) { Show-Stopped $folder $why; return }
            $started = $true
        }
        Write-Host ''
        Write-Host "=== Your server is $(if ($started) { 'running' } else { 'installed' }) ===" -ForegroundColor Green
        Write-Host "  Build      Calcite $called"
        Write-Host "  Folder     $folder"
        Write-Host "  Port       $(Get-Port $folder)"
        if ($started) { Write-Host '  You can close this window. The server has its own, and stops when you close that one.' }
        else { Write-Host "  Start it   open $(if ($NoShortcut) { Join-Path $folder 'start.cmd' } else { '"Calcite server" on the desktop' })" }
        Show-Join $folder $minecraft
    }

    $status = 0
    try {
        if ($FirstStart) { $status = Start-Setup }
        elseif ($Uninstall) {
            $folder = if ($Dir) { $Dir } elseif ($PSScriptRoot) { $PSScriptRoot } else { Join-Path $env:USERPROFILE 'calcite' }
            Uninstall-Server (Resolve-Folder $folder)
        } else { Install-Server }
    } catch {
        # As a file this ends with a status; through iex, `exit` would close the person's window.
        if (-not $PSCommandPath) { throw "Calcite install failed: $($_.Exception.Message)" }
        Write-Host "Calcite setup failed: $($_.Exception.Message)" -ForegroundColor Red
        $status = if ($FirstStart) { $declined } else { 1 }
    }
    if ($Hold) { [void](Read-Host "`nPress Enter to close this window") }
    if ($PSCommandPath) { exit $status }
}
