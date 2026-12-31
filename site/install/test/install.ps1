# Checks site/install/install.ps1 and .github/nightly/start.cmd against made-up releases, in a new
# folder under the temporary folder. The questions are answered in a hidden console window, as a
# person types them.
#
#     powershell -NoProfile -ExecutionPolicy Bypass -File site\install\test\install.ps1
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$script = Join-Path $root 'site\install\install.ps1'
$work = Join-Path ([IO.Path]::GetTempPath()) ('calcite install test ' + [guid]::NewGuid().ToString('N').Substring(0, 8))
[void](New-Item -ItemType Directory $work)
$powershell = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"

function Assert([bool]$ok, $what) { if (-not $ok) { Write-Host $said; throw "FAILED: $what" }; Write-Host "ok  $what" }

# A hidden console window: what's on it, and keys typed into it.
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Text;
public class HiddenConsole {
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    struct StartupInfo { public int cb; public string a, desktop, title; public int x, y, w, h, cw, ch, fill, flags; public short show, b; public IntPtr c, i, o, e; }
    [StructLayout(LayoutKind.Sequential)]
    struct ProcessInfo { public IntPtr process, thread; public int pid, tid; }
    [StructLayout(LayoutKind.Explicit, CharSet = CharSet.Unicode)]
    struct Record { [FieldOffset(0)] public short type; [FieldOffset(4)] public int down; [FieldOffset(8)] public short repeat; [FieldOffset(10)] public short key; [FieldOffset(12)] public short scan; [FieldOffset(14)] public char ch; [FieldOffset(16)] public int state; }
    [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)] static extern bool CreateProcessW(string app, StringBuilder line, IntPtr a, IntPtr b, bool inherit, int flags, IntPtr env, string dir, ref StartupInfo si, out ProcessInfo pi);
    [DllImport("kernel32.dll")] static extern bool FreeConsole();
    [DllImport("kernel32.dll", SetLastError = true)] static extern bool AttachConsole(int pid);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern IntPtr CreateFileW(string name, uint access, int share, IntPtr a, int how, int flags, IntPtr t);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool WriteConsoleInputW(IntPtr h, Record[] r, int n, out int done);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool ReadConsoleOutputCharacterW(IntPtr h, StringBuilder s, int n, int at, out int done);
    [StructLayout(LayoutKind.Sequential)]
    struct BufferInfo { public short width, height, x, y, colour, left, top, right, bottom, mostWide, mostHigh; }
    [DllImport("kernel32.dll")] static extern bool GetConsoleScreenBufferInfo(IntPtr h, out BufferInfo b);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
    [DllImport("kernel32.dll")] static extern int WaitForSingleObject(IntPtr h, int ms);
    [DllImport("kernel32.dll")] static extern bool GetExitCodeProcess(IntPtr h, out int code);
    [DllImport("kernel32.dll")] static extern IntPtr GetConsoleWindow();
    [DllImport("user32.dll")] static extern bool PostMessageW(IntPtr w, int m, IntPtr a, IntPtr b);
    IntPtr process; public int Pid;
    public HiddenConsole(string line, string dir) {
        var si = new StartupInfo(); si.cb = Marshal.SizeOf(si); si.flags = 1 | 8; si.show = 0; si.cw = 200; si.ch = 200;
        ProcessInfo pi;
        if (!CreateProcessW(null, new StringBuilder(line), IntPtr.Zero, IntPtr.Zero, false, 0x10, IntPtr.Zero, dir, ref si, out pi)) throw new System.ComponentModel.Win32Exception();
        process = pi.process; Pid = pi.pid; CloseHandle(pi.thread);
    }
    bool Attach() { FreeConsole(); return AttachConsole(Pid); }
    public string Screen() {
        if (!Attach()) return "";
        var h = CreateFileW("CONOUT$", 0xC0000000, 3, IntPtr.Zero, 3, 0, IntPtr.Zero);
        // A window can be narrower than what was asked for.
        BufferInfo b; int wide = GetConsoleScreenBufferInfo(h, out b) ? b.width : 200;
        int all = wide * 200; var s = new StringBuilder(all + 1); int n; ReadConsoleOutputCharacterW(h, s, all, 0, out n);
        CloseHandle(h); FreeConsole();
        var text = s.ToString(); var lines = new StringBuilder();
        for (int i = 0; i + wide <= text.Length; i += wide) { var l = text.Substring(i, wide); lines.Append(l.TrimEnd() + (l[wide - 1] == ' ' ? "\n" : "")); }
        return System.Text.RegularExpressions.Regex.Replace(lines.ToString(), "\n+", "\n");
    }
    public void Type(string text) {
        if (!Attach()) throw new Exception("the window is gone");
        var h = CreateFileW("CONIN$", 0xC0000000, 3, IntPtr.Zero, 3, 0, IntPtr.Zero);
        foreach (char c in text + "\r") {
            var r = new Record[2]; int n;
            for (int i = 0; i < 2; i++) { r[i].type = 1; r[i].down = 1 - i; r[i].repeat = 1; r[i].ch = c; r[i].key = (short)(c == '\r' ? 13 : 0); }
            WriteConsoleInputW(h, r, 2, out n);
        }
        CloseHandle(h); FreeConsole();
    }
    // As clicking the window's X.
    public void Close() { if (Attach()) { PostMessageW(GetConsoleWindow(), 0x10, IntPtr.Zero, IntPtr.Zero); FreeConsole(); } }
    public bool Ended(int ms) { return WaitForSingleObject(process, ms) == 0; }
    public int Code() { int c; GetExitCodeProcess(process, out c); return c; }
}
'@

function Wait-Screen($console, $text) {
    $until = (Get-Date).AddSeconds(30)
    while ((Get-Date) -lt $until) {
        $screen = $console.Screen()
        # What was typed and answered before stays above, so only the last lines count.
        if ((($screen -split "`n") | Where-Object { $_ } | Select-Object -Last 4) -join "`n" | Select-String -SimpleMatch $text -Quiet) { return }
        Start-Sleep -Milliseconds 100
    }
    throw "FAILED: never saw `"$text`". The window has:`n$screen"
}

# Answers each question in turn: question, answer, question, answer...
function Send-Answers($console, $pairs) {
    for ($i = 0; $i -lt $pairs.Count; $i += 2) { Wait-Screen $console $pairs[$i]; $console.Type($pairs[$i + 1]) }
}

# Presses Enter until the window closes: its wait drops keys pressed before it began.
function Close-Window($console) {
    for ($i = 0; $i -lt 20; $i++) {
        try { $console.Type('') } catch { }
        if ($console.Ended(500)) { return $true }
    }
    return $false
}

# As Explorer starts a double-clicked file.
function Open-Start($folder) { return New-Object HiddenConsole "$env:SystemRoot\System32\cmd.exe /c `"`"$folder\start.cmd`" `"", $folder }

# The installer in a window that stays until Enter, so its last lines can be read.
function Open-Installer($options) {
    return New-Object HiddenConsole "$env:SystemRoot\System32\cmd.exe /c `"`"$powershell`" -NoProfile -ExecutionPolicy Bypass -File `"$script`" -NoShortcut $options & set /p x=`"", $work
}

# Ends the servers the installer opened in windows of their own.
function Stop-Opened {
    $windows = @(Get-CimInstance Win32_Process -Filter "Name='cmd.exe'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains("$work\") -and $_.CommandLine.Contains('start.cmd') })
    # The window's wait goes with it: it holds the folder open.
    $waits = @($windows | ForEach-Object { Get-CimInstance Win32_Process -Filter "ParentProcessId=$($_.ProcessId) and Name='timeout.exe'" })
    foreach ($w in $windows + $waits) { Stop-Process -Force -Id $w.ProcessId -ErrorAction SilentlyContinue }
    Get-Process calcite -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.StartsWith($work) } | Stop-Process -Force
}

try {
    # ---- a made-up server and its releases
    $fake = Join-Path $work 'releases'
    $server = Join-Path $work 'calcite.exe'
    # It leaves a file showing how it was started, and ends with status 7 on `stop`.
    Add-Type -OutputType ConsoleApplication -OutputAssembly $server -TypeDefinition @'
public static class Server {
    public static int Main(string[] a) {
        if (a.Length > 0 && a[0] == "--help") return System.IO.File.Exists(System.AppDomain.CurrentDomain.BaseDirectory + "NOTICE-broken") ? 1 : 0;
        System.IO.File.AppendAllText("started.txt", "args:" + string.Join(",", a) + "\n");
        if (!System.IO.File.Exists("eula.txt")) return 0;
        System.IO.Directory.CreateDirectory("logs");
        bool fail = System.IO.File.Exists("fail");
        System.IO.File.WriteAllText("logs/latest.log", fail ? "the reason it failed\n" : "Done (0.1s)! For help, type \"help\"\n");
        if (fail) { System.Threading.Thread.Sleep(1500); return 1; }
        System.Console.WriteLine(a.Length > 0 && a[0] == "updated" ? "updated server is up" : "fake server is up");
        string l; while ((l = System.Console.ReadLine()) != null) {
            if (l == "stop") return 7;
            // As the server's own update: a new program goes on in the same window.
            if (l == "update") { System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(System.Reflection.Assembly.GetEntryAssembly().Location, "updated") { UseShellExecute = false }); return 0; }
        }
        return 0;
    }
}
'@
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    function New-Release($tag, $mark, [bool]$badSum, $committed = '2000-01-01T03:00:00Z', $base) {
        $at = Join-Path $fake $tag
        $tree = Join-Path $work "tree-$tag\calcite"
        [void](New-Item -ItemType Directory $at, $tree)
        Copy-Item $server $tree
        Copy-Item $script (Join-Path $tree 'setup.ps1')
        Copy-Item (Join-Path $root '.github\nightly\*.cmd') $tree
        foreach ($f in 'LICENSE', 'NOTICE', 'README.txt', 'THIRD_PARTY.txt', 'wasmtime.dll') { Set-Content (Join-Path $tree $f) "$mark $f" }
        # Not a file an install takes.
        Set-Content (Join-Path $tree 'server.properties') 'motd=from the archive'
        $sums = foreach ($asset in 'calcite-windows-x64.zip', 'calcite-windows-x64-v2.zip', 'calcite-windows-arm64.zip') {
            $zip = [IO.Compression.ZipFile]::Open("$at\$asset", 'Create')
            Get-ChildItem $tree | ForEach-Object { [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, "calcite/$($_.Name)") }
            $zip.Dispose()
            $sum = (Get-FileHash "$at\$asset" -Algorithm SHA256).Hash.ToLowerInvariant()
            if ($badSum) { $sum = '0' * 64 }
            "$sum  $asset"
        }
        [IO.File]::WriteAllText("$at\SHA256SUMS", (($sums -join "`n") + "`n"))
        $more = if ($base) { ", `"base`": `"$base`"" } else { '' }
        [IO.File]::WriteAllText("$at\nightly.json", "{`"tag`": `"$tag`", `"minecraft`": `"26.4.1`", `"committed`": `"$committed`"$more}")
    }
    New-Release 'nightly-2000-01-01' 'first' $false
    New-Release 'nightly-2000-01-02' 'second' $false '2000-01-02T03:00:00Z'
    New-Release 'nightly-2000-01-03' 'bad' $true
    [IO.File]::WriteAllText("$work\releases.json", '{"lines":[{"tag":"nightly-2000-01-02"},{"tag":"26.4-2000-01-01"}]}')
    # The same list once stable releases are out. The nightly of the second is newer than 1.0.1.
    New-Release 'v1.0.0' 'v1.0.0' $false '2000-01-04T12:00:00Z' '2000-01-01T03:00:00Z'
    New-Release 'v1.0.1' 'v1.0.1' $false '2000-01-05T12:00:00Z' '2000-01-01T03:00:00Z'
    New-Release 'v1.1.0' 'v1.1.0' $false '2000-01-07T12:00:00Z' '2000-01-06T03:00:00Z'
    function Set-List($newest) { [IO.File]::WriteAllText("$work\with-releases.json", "{`"lines`":[{`"tag`":`"nightly-2000-01-02`"},{`"tag`":`"26.4-2000-01-01`"}],`"releases`":[{`"tag`":`"$newest`"},{`"tag`":`"v1.0.0`"}]}") }
    [void](New-Item -ItemType Directory "$work\profiles")
    [IO.File]::WriteAllText("$work\profiles\steve", '{"id":"069a79f444e94726a5befca90e38aaf5","name":"Steve"}')
    [IO.File]::WriteAllText("$work\profiles\Alex_1", '{"id":"169a79f444e94726a5befca90e38aaf5","name":"Alex_1"}')
    $env:CALCITE_DOWNLOADS = ([Uri]$fake).AbsoluteUri
    $env:CALCITE_RELEASES = ([Uri]"$work\releases.json").AbsoluteUri
    $env:CALCITE_LATEST = ([Uri]"$work\latest.json").AbsoluteUri
    $env:CALCITE_PROFILES = ([Uri]"$work\profiles").AbsoluteUri

    function Install {
        $ErrorActionPreference = 'Continue'
        $script:said = ('' | & $powershell -NoProfile -ExecutionPolicy Bypass -File $script -NoShortcut @args 2>&1 | Out-String)
        return $LASTEXITCODE
    }

    # ---- the installer, asking nothing
    $a = Join-Path $work 'my server'
    Assert ((Install -Yes -Dir $a -Build nightly-2000-01-01 -Set 'max-players=8,motd=C:\ hi' -Op steve -Allow 'Alex_1,Nobody') -eq 0) "installs without questions`n$said"
    Assert ((Get-Content "$a\README.txt") -eq 'first README.txt') 'puts the files in the folder'
    $properties = Get-Content "$a\server.properties"
    Assert ($properties -contains 'max-players=8' -and $properties -contains 'motd=C:\\ hi' -and $properties -contains 'white-list=true') 'writes the settings, escaped'
    $white = Get-Content "$a\whitelist.json" -Raw | ConvertFrom-Json
    Assert (@($white).Count -eq 2 -and $white[0].name -eq 'Steve' -and $white[0].uuid -eq '069a79f4-44e9-4726-a5be-fca90e38aaf5') 'writes the whitelist with the accounts'' own names'
    $ops = Get-Content "$a\ops.json" -Raw | ConvertFrom-Json
    Assert (@($ops).Count -eq 1 -and $ops[0].level -eq 4) 'writes the admin to ops.json'
    Assert ($said -like "*Couldn't look up Nobody*") 'says which name it could not look up'
    Assert ((Get-Content "$a\eula.txt") -contains 'eula=false' -and $said -like '*until you agree*') "doesn't agree to the EULA by itself"

    [void](New-Item -ItemType Directory "$a\world")
    Set-Content "$a\world\level.dat" 'precious'
    Set-Content "$a\server.properties" 'motd=mine'
    Assert ((Install -Yes -Dir $a -Set motd=other) -eq 0) 'updates to the newest build'
    Assert ((Get-Content "$a\README.txt") -eq 'second README.txt') 'replaces the program'
    Assert ((Get-Content "$a\world\level.dat") -eq 'precious' -and (Get-Content "$a\server.properties") -eq 'motd=mine') 'leaves the world and the settings'
    Assert (-not (Get-ChildItem $a -Force -Filter '.calcite-previous-*')) 'leaves nothing of its own behind'
    Assert ((Get-Content "$a\.calcite-build") -eq 'nightly-2000-01-02') 'but the build it has'

    Assert ((Install -Yes -Dir $a -Build nightly-2000-01-03) -eq 1 -and $said -like "*doesn't match its checksum*") 'refuses a bad checksum'
    Assert ((Get-Content "$a\README.txt") -eq 'second README.txt') 'and changes nothing then'
    Assert ((Install -Yes -Dir $a -Build '..\x') -eq 1) 'refuses a build that is not a tag'
    Assert ((Install -Yes -Dir $a -Build nightly-1999-01-01) -eq 1) 'refuses a build that does not exist'
    Assert ((Install -Yes -Dir "$work\profiles") -eq 1 -and $said -like '*already has files*') "refuses a folder with someone's files"
    Assert ((Install -Yes -Dir "$work\b" -Set nonsense) -eq 1 -and -not (Test-Path "$work\b")) 'refuses a setting without a value'
    Assert ((Install -Dir "$work\b") -eq 1 -and $said -like '*Use -Yes*') 'asks nothing without a window'
    Assert ((Install -Yes -Dir "$work\b" -AcceptEula) -eq 0 -and (Get-Content "$work\b\eula.txt") -contains 'eula=true') 'takes -AcceptEula'

    # a file in use partway through, so the files already moved go back
    $lock = [IO.File]::Open("$a\README.txt", 'Open', 'Read', 'None')
    try { $code = Install -Yes -Dir $a -Build nightly-2000-01-01 } finally { $lock.Close() }
    Assert ($code -eq 1 -and (Get-Content "$a\LICENSE") -eq 'second LICENSE' -and (Test-Path "$a\calcite.exe")) 'puts the old program back when a file is in use'
    Assert (-not (Get-ChildItem $a -Force -Filter '.calcite-previous-*')) 'and cleans up after it'

    # ---- stable releases
    Assert ((Install -Yes -Dir "$work\none" -Release) -eq 1 -and $said -like "*there's no stable release yet*") "refuses -Release while there's none"
    [IO.File]::WriteAllText("$work\latest.json", '{"tag":"v1.0.0"}')
    Assert ((Install -Yes -Dir "$work\latest" -Release) -eq 0 -and (Get-Content "$work\latest\.calcite-build") -eq 'v1.0.0') "takes GitHub's latest while the list names none"
    Remove-Item "$work\latest.json"
    $without = $env:CALCITE_RELEASES
    $env:CALCITE_RELEASES = ([Uri]"$work\with-releases.json").AbsoluteUri
    Set-List 'v1.0.1'
    $s = Join-Path $work 'stable'
    Assert ((Install -Yes -Dir $s) -eq 0 -and (Get-Content "$s\.calcite-build") -eq 'nightly-2000-01-02') 'installs the newest nightly once there are releases'
    Assert ((Install -Yes -Dir $s) -eq 0 -and (Get-Content "$s\README.txt") -eq 'second README.txt') 'goes on with nightlies'
    Set-Content "$s\calcite.properties" 'update-channel=release'
    Assert ((Install -Yes -Dir $s) -eq 1 -and $said -like '*Calcite 1.0.1 is older than nightly-2000-01-02*' -and (Get-Content "$s\README.txt") -eq 'second README.txt') "doesn't go back to an older release by itself"
    Assert ((Install -Yes -Dir $s -Release) -eq 0 -and $said -like '*is older than nightly-2000-01-02*Installed Calcite 1.0.1 in*' -and (Get-Content "$s\README.txt") -eq 'v1.0.1 README.txt') "installs the older release when it's asked for"
    Remove-Item "$s\calcite.properties"
    Assert ((Install -Yes -Dir $s -Build 1.0.0) -eq 0 -and $said -like '*Calcite 1.0.0 is older than 1.0.1*') 'says that a release named by its number is older'
    Set-List 'v1.0.1'
    Assert ((Install -Yes -Dir $s) -eq 0 -and $said -notlike '*older than*') 'says nothing of a newer one'
    Set-List 'v1.0.0'
    Assert ((Install -Yes -Dir $s) -eq 1 -and $said -like '*Calcite 1.0.0 is older than 1.0.1*') "doesn't go back to an older stable release by itself"
    # what isn't known may be older: the server's nightly is gone, or a release says nothing
    Set-List 'v1.0.1'
    Set-Content "$s\calcite.properties" @('update-channel : nightly', 'update-channel = release ')
    foreach ($gone in 'nightly-2000-01-02', 'v1.0.1') {
        Set-Content "$s\.calcite-build" 'nightly-2000-01-02'
        Move-Item "$work\releases\$gone\nightly.json" "$work\kept.json"
        Assert ((Install -Yes -Dir $s) -eq 1 -and $said -like '*Calcite 1.0.1 may be older than nightly-2000-01-02*') "doesn't take a release that may be older, without $gone's time"
        Move-Item "$work\kept.json" "$work\releases\$gone\nightly.json"
    }
    Set-Content "$s\.calcite-build" 'nightly-1999-12-31'
    Assert ((Install -Yes -Dir $s) -eq 0 -and $said -notlike '*older than*') "takes one from after the day of a nightly that's gone"
    Remove-Item "$s\calcite.properties"
    Set-List 'v1.1.0'
    Assert ((Install -Yes -Dir $s) -eq 0 -and (Get-Content "$s\.calcite-build") -eq 'v1.1.0') 'updates a release to the next one'
    Set-Content "$s\calcite.properties" 'update-channel=release'
    Assert ((Install -Yes -Dir $s -Nightly) -eq 0 -and $said -like '*update channel nightly*' -and (Get-Content "$s\README.txt") -eq 'second README.txt') "takes -Nightly, and says what the server's own updates go by"
    Assert ((Install -Yes -Dir $s) -eq 0 -and (Get-Content "$s\README.txt") -eq 'v1.1.0 README.txt') 'goes to a newer release by its setting'
    Assert ((Install -Yes -Dir $s -Build 1.0.1) -eq 0 -and (Get-Content "$s\README.txt") -eq 'v1.0.1 README.txt') 'takes a release by its number'
    Assert ((Install -Yes -Dir $s -Build v1.0) -eq 1) 'refuses half a number'
    foreach ($pick in '', 'stable') {
        $q = Join-Path $work "asked for $(if ($pick) { $pick } else { 'nightly' })"
        $console = Open-Installer "-Dir `"$q`" -NoStart"
        Send-Answers $console @('Which builds should it run', 'odd', 'Please type one of', $pick, 'called in the server list', '', 'your Minecraft name', '', 'Let only people you list', 'n')
        Wait-Screen $console 'Put new builds'
        $bugs = $console.Screen() -like '*Nightly builds can have bugs*'
        Send-Answers $console @('Put new builds', '', 'Change more settings', '', 'do you agree', 'n')
        Wait-Screen $console 'calcitemc.com/discord'
        $console.Type(''); [void]$console.Ended(5000)
        Assert ((Get-Content "$q\.calcite-build") -eq $(if ($pick) { 'v1.1.0' } else { 'nightly-2000-01-02' }) -and $bugs -eq (-not $pick)) "asks which builds to run, and installs the $(if ($pick) { $pick } else { 'nightly' })"
    }

    # ---- install-stable.ps1, made from the same file as site/src/lib/install.ts makes it
    $nightlyScript = $script
    $text = [IO.File]::ReadAllText($script)
    $stableText = $text.Replace("    `$defaultChannel = ''`n", "    `$defaultChannel = 'release'`n")
    Assert ($stableText.Length -eq $text.Length + 'release'.Length) 'the stable script has one other line'
    $script = Join-Path $work 'install-stable.ps1'
    [IO.File]::WriteAllText($script, $stableText)
    $t = Join-Path $work 'from stable'
    Assert ((Install -Yes -Dir $t) -eq 0 -and (Get-Content "$t\.calcite-build") -eq 'v1.1.0') 'the stable script installs the newest stable release'
    Assert ((Install -Yes -Dir $t -Release) -eq 0 -and (Get-Content "$t\.calcite-build") -eq 'v1.1.0') 'takes -Release too'
    Assert ((Install -Yes -Dir $t -Nightly) -eq 0 -and (Get-Content "$t\.calcite-build") -eq 'nightly-2000-01-02') 'takes -Nightly'
    Assert ((Install -Yes -Dir $t -Build 1.0.0) -eq 0 -and (Get-Content "$t\.calcite-build") -eq 'v1.0.0') 'takes -Build'
    Assert ((Install -Yes -Dir $t -Release -Nightly) -eq 1 -and $said -like '*pick one of*') 'still refuses both kinds at once'
    # As a person pastes it, where Windows runs no script files. It takes no options, so it makes the
    # shortcuts too, and uninstalling takes them away.
    $p = Join-Path $work 'piped stable'
    # PowerShell 7 downloads nothing from file:, so these come over HTTP, as the real ones do.
    $probe = New-Object Net.Sockets.TcpListener ([Net.IPAddress]::Loopback), 0
    $probe.Start(); $site = "http://localhost:$($probe.LocalEndpoint.Port)/"; $probe.Stop()
    $web = Start-Job -ArgumentList $site, $work {
        param($site, $work)
        $listener = New-Object Net.HttpListener
        $listener.Prefixes.Add($site)
        $listener.Start()
        while ($true) {
            $c = $listener.GetContext()
            $file = Join-Path $work $c.Request.Url.LocalPath
            if (Test-Path -LiteralPath $file -PathType Leaf) {
                $c.Response.ContentType = if ($file -like '*.json') { 'application/json' } elseif ($file -like '*.zip') { 'application/zip' } else { 'text/plain; charset=utf-8' }
                $bytes = [IO.File]::ReadAllBytes($file)
                $c.Response.OutputStream.Write($bytes, 0, $bytes.Length)
            } else { $c.Response.StatusCode = 404 }
            $c.Response.Close()
        }
    }
    $url = "${site}install-stable.ps1"
    $files = $env:CALCITE_DOWNLOADS, $env:CALCITE_RELEASES
    $env:CALCITE_DOWNLOADS = "${site}releases"
    $env:CALCITE_RELEASES = "${site}with-releases.json"
    for ($i = 0; $i -lt 100; $i++) { try { [void](Invoke-WebRequest -UseBasicParsing $url); break } catch { Start-Sleep -Milliseconds 100 } }
    foreach ($shell in @($powershell) + @(Get-Command pwsh -ErrorAction SilentlyContinue | Select-Object -First 1 | ForEach-Object { $_.Source })) {
        $console = New-Object HiddenConsole "$env:SystemRoot\System32\cmd.exe /c `"`"$shell`" -NoProfile -ExecutionPolicy Restricted -Command `"irm '$url' | iex`" & set /p x=`"", $work
        Send-Answers $console @('Which folder', $p, 'called in the server list', '', 'your Minecraft name', '', 'Let only people you list', 'n', 'Put new builds', '', 'Change more settings', '', 'do you agree', 'n')
        Wait-Screen $console 'calcitemc.com/discord'
        $asked = $console.Screen() -like '*Which builds should it run*'
        $console.Type(''); [void]$console.Ended(5000)
        Assert ((Get-Content "$p\.calcite-build") -eq 'v1.1.0' -and -not $asked) "installs the stable release through irm and iex in $(Split-Path -Leaf $shell), without asking which builds"
        Assert ((Install -Uninstall -Yes -Dir $p) -eq 0) 'and uninstalls it'
        Remove-Item -Recurse -Force -LiteralPath $p
    }
    # Its listener waits for a request and can't be asked to stop, so its process is ended.
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$PID and Name='powershell.exe'" | ForEach-Object { Stop-Process -Force -Id $_.ProcessId }
    [void](Wait-Job $web -Timeout 10); Remove-Job -Force $web
    $env:CALCITE_DOWNLOADS, $env:CALCITE_RELEASES = $files
    $script = $nightlyScript
    $env:CALCITE_RELEASES = $without

    # ---- as `irm | iex` runs it
    $text = [IO.File]::ReadAllText($script)
    $failed = ''
    try { Invoke-Expression $text *> $null } catch { $failed = "$_" }
    Assert ($failed -like 'Calcite install failed:*') 'through iex, a failure is an error and not a closed window'

    # ---- the questions, answered in a window
    $d = Join-Path $work 'asked & (1)'
    $console = Open-Installer ''
    Send-Answers $console @('Which folder', $env:SystemRoot, 'Pick another folder', "$work\profiles", 'Pick an empty or new folder', $d, 'called in the server list', 'Test server', 'your Minecraft name', 'bad name!', "isn't a Minecraft name", 'steve',
        'Let only people you list', '', 'Who else may join', 'Alex_1', 'Put new builds', 'yes', 'Change more settings', 'y', 'Game mode', 'nope', 'Game mode', 'creative', 'Difficulty', '', 'Most players', '5000',
        'Most players', '4', 'World type', 'flat', 'World seed', '-12', 'View distance', '', 'Which port', '25999', 'do you agree', 'y', 'Start the server now', 'y')
    Wait-Screen $console 'Ask people'
    $screen = $console.Screen()
    $console.Type(''); [void]$console.Ended(5000)
    Assert ($screen -like '*=== Your server is running ===*' -and $screen -like '*localhost:25999*') 'answers in a window install and start a server, and it says where'
    $properties = Get-Content "$d\server.properties"
    foreach ($line in 'motd=Test server', 'white-list=true', 'gamemode=creative', 'difficulty=easy', 'max-players=4', 'level-type=minecraft:flat', 'level-seed=-12', 'server-port=25999') { Assert ($properties -contains $line) "the answers wrote $line" }
    Assert ((Get-Content "$d\eula.txt") -contains 'eula=true') 'and the agreement'

    Assert ((Get-Content "$d\calcite.properties") -contains 'console-dashboard=bottom') "and the bar in the server's window"
    Assert ((Get-Content "$d\calcite.properties") -contains 'auto-update=apply' -and (Get-Content "$d\calcite.properties") -contains 'auto-update-when=empty') 'and the updates while nobody is online'

    # ---- another server on Minecraft's port, and one on the port after it
    $busy = foreach ($port in 25565, 25566) {
        $l = New-Object Net.Sockets.TcpListener ([Net.IPAddress]::Loopback), $port
        # A server that's running here already does as well.
        try { $l.Start(); $l } catch { }
    }
    try {
        $free = 25565; while ([Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners().Port -contains $free) { $free++ }
        Assert ((Install -Yes -Dir "$work\second" -AcceptEula) -eq 0 -and (Get-Content "$work\second\server.properties") -contains "server-port=$free") 'installs beside another server, on the next free port'
        Assert ($said -like "*Port 25565 is already in use*gets $free*" -and $said -like "*localhost:$free*") 'and says so'
        Assert ((Install -Yes -Dir "$work\none" -Set server-port=25566) -eq 1 -and $said -like "*Port $free is free*" -and -not (Test-Path "$work\none")) 'refuses a port that was asked for and is taken'
        Set-Content "$work\second\server.properties" 'server-port=25565'
        $console = Open-Installer "-Dir `"$work\second`""
        Send-Answers $console @('Start the server now', '')
        Wait-Screen $console 'calcitemc.com/discord'
        Assert ($console.Screen() -like "*it isn't running*Port 25565 is already in use*") "says why a server can't start"
        $console.Type(''); [void]$console.Ended(5000)
    } finally { $busy | ForEach-Object { $_.Stop() } }
    # It ends at once, with its reason in the log.
    Set-Content "$work\second\server.properties" 'server-port=25998'
    Set-Content "$work\second\fail" ''
    $console = Open-Installer "-Dir `"$work\second`""
    Send-Answers $console @('Start the server now', '')
    Wait-Screen $console 'calcitemc.com/discord'
    $screen = $console.Screen()
    Assert ($screen -like "*the reason it failed*it isn't running*It stopped while it was starting*") "and shows the log of one that fails`n$screen"
    $console.Type(''); [void]$console.Ended(5000)

    # ---- start.cmd
    $e = Join-Path $work 'unzipped (2) & co'
    Copy-Item -Recurse (Join-Path $work 'tree-nightly-2000-01-01\calcite') $e
    Remove-Item "$e\server.properties"
    $console = Open-Start $e
    Send-Answers $console @('called in the server list', '', 'your Minecraft name', '', 'Let only people you list', 'n', 'Put new builds', '', 'Change more settings', '', 'do you agree', '')
    Wait-Screen $console "isn't running now"
    Assert (-not (Test-Path "$e\eula.txt") -and -not (Test-Path "$e\started.txt")) 'start.cmd stops when the EULA is declined, and the window stays'
    Assert (Close-Window $console) 'a key closes it'
    $console = Open-Start $e
    Send-Answers $console @('do you agree', 'yes')
    Wait-Screen $console 'fake server is up'
    Assert (($console.Screen()) -notlike '*called in the server list*') 'the next start keeps the settings and asks only for the EULA'
    $console.Type('stop'); Wait-Screen $console "isn't running now"
    Assert ((Close-Window $console) -and $console.Code() -eq 7) "start.cmd ends with the server's status"
    $console = Open-Start $e
    Wait-Screen $console 'fake server is up'
    Assert ($console.Screen() -notlike '*Welcome*') 'a server that was set up starts at once'
    $console.Type('stop'); Wait-Screen $console "isn't running now"; [void](Close-Window $console)

    $console = Open-Start $e
    Wait-Screen $console 'fake server is up'; $console.Type('update'); Wait-Screen $console 'updated server is up'
    Start-Sleep 3
    Assert ($console.Screen() -notlike "*isn't running now*") "after an update the window doesn't say the server stopped"
    $console.Type('stop'); Wait-Screen $console "isn't running now"
    Assert (Close-Window $console) 'and does once the updated one has'

    # As a service, a panel or a script starts it: nothing asked and nothing waited for.
    $s = Join-Path $work 'service'
    Copy-Item -Recurse (Join-Path $work 'tree-nightly-2000-01-01\calcite') $s
    Push-Location $s
    try {
        $clock = [Diagnostics.Stopwatch]::StartNew()
        '' | cmd.exe /c "`"$s\start.cmd`"" | Out-Null
        Assert ($clock.Elapsed.TotalSeconds -lt 20 -and (Get-Content started.txt) -eq 'args:' -and -not (Test-Path eula.txt)) 'with no keyboard the server starts as vanilla does'
        '' | cmd.exe /c "`"$s\start.cmd`" --port 25999 nogui" | Out-Null
        Assert ((Get-Content started.txt)[-1] -eq 'args:--port,25999,nogui') 'arguments reach the server'
        Rename-Item calcite.exe calcite.exe.kept; Set-Content calcite.exe.swapping ''
        '' | cmd.exe /c "`"$s\start.cmd`"" | Out-Null
        Assert (Test-Path calcite.exe) 'an interrupted update is still recovered'
        Remove-Item calcite.exe, calcite.exe.swapping
        $ErrorActionPreference = 'Continue'
        '' | cmd.exe /c "`"$s\start.cmd`"" 2>&1 | Out-Null
        Assert ($LASTEXITCODE -eq 1) 'a missing program is an error'
        $ErrorActionPreference = 'Stop'
    } finally { Pop-Location }

    # ---- uninstalling
    Assert ((Install -Uninstall -Dir $a) -eq 0) 'uninstalls'
    Assert (((Get-ChildItem $a).Name -join ' ') -eq 'world calcite.properties eula.txt ops.json server.properties whitelist.json') "and leaves the world and settings: $((Get-ChildItem $a).Name -join ' ')"
    Assert ((Install -Uninstall -Dir "$work\b") -eq 0 -and (Install -Yes -Dir "$work\b") -eq 0 -and (Test-Path "$work\b\calcite.exe")) 'takes the folder back after an uninstall'
    # In a window it asks about the world, and only the word delete takes it.
    [void](New-Item -ItemType Directory "$work\elsewhere", "$work\b\world")
    Set-Content "$work\elsewhere\file" 'precious'
    [void](New-Item -ItemType Junction "$work\b\linked" -Target "$work\elsewhere")
    $console = Open-Installer "-Uninstall -Dir `"$work\b`""
    Send-Answers $console @('Type delete', 'yes'); Wait-Screen $console 'Kept your world'
    $console.Type(''); [void]$console.Ended(5000)
    Assert ((Test-Path "$work\b\world") -and -not (Test-Path "$work\b\calcite.exe")) 'keeps the world for any other answer'
    Assert ((Install -Yes -Dir "$work\b") -eq 0) 'installs over it again'
    # As Explorer opens uninstall.cmd, in the folder that goes.
    $console = New-Object HiddenConsole "$env:SystemRoot\System32\cmd.exe /c `"`"$work\b\uninstall.cmd`" `"", "$work\b"
    Send-Answers $console @('Type delete', 'delete'); Wait-Screen $console 'Press Enter to close'
    $console.Type('')
    Assert ($console.Ended(5000) -and -not (Test-Path "$work\b")) 'uninstall.cmd deletes it all when asked to'
    Assert ((Get-Content "$work\elsewhere\file") -eq 'precious') 'but nothing a link in it points to'
    Write-Host 'All passed.'
} catch {
    # Reading a window takes this process off its own console, and PowerShell's own report with it.
    Write-Host "$_`n$($_.InvocationInfo.PositionMessage)"
    exit 1
} finally {
    Stop-Opened
    Start-Sleep -Milliseconds 300
    Remove-Item -Recurse -Force -LiteralPath $work -ErrorAction SilentlyContinue
}
