[CmdletBinding()]
param(
    [ValidateSet('local','demo','postgres','browser')][string]$ProfileName='local',
    [ValidateRange(1024,65535)][int]$BackendPort=8080,
    [ValidateRange(1024,65535)][int]$FrontendPort=5173,
    [switch]$BackendOnly,
    [switch]$FrontendOnly,
    [switch]$CheckOnly
)
$ErrorActionPreference='Stop'
$backend=Join-Path $PSScriptRoot 'tripwise-backend'
$frontend=Join-Path $PSScriptRoot 'tripwise-frontend'
$job=$null

function Find-TripWiseJdk {
    $candidates=@($env:JAVA_HOME)
    if (Test-Path "$HOME/.jdks") {
        $candidates+=(Get-ChildItem "$HOME/.jdks" -Directory | Sort-Object Name -Descending).FullName
    }
    $compiler=Get-Command javac.exe -ErrorAction SilentlyContinue
    if ($compiler) { $candidates+=Split-Path (Split-Path $compiler.Source) }
    foreach ($path in $candidates) {
        if (!$path -or !(Test-Path "$path/bin/javac.exe")) {continue}
        $version=& "$path/bin/javac.exe" -version
        if ($version -match 'javac (\d+)' -and [int]$Matches[1] -ge 21) {return $path}
    }
    throw 'Set JAVA_HOME to a JDK 21 or newer.'
}
function Test-TripWiseModules {
    $check=@'
const fs=require('node:fs')
const path=require('node:path')
const root=process.argv[1]
const packages=require(path.join(root,'package-lock.json')).packages
for(const [key,pkg] of Object.entries(packages)){
    if(!key || (pkg.os && !pkg.os.includes(process.platform)) || (pkg.cpu && !pkg.cpu.includes(process.arch))) continue
    const manifest=path.join(root,key,'package.json')
    if(!fs.existsSync(manifest) || require(manifest).version!==pkg.version) process.exit(1)
}
'@
    node -e $check $frontend
    if ($LASTEXITCODE) {return $false}
    return ((Test-Path "$frontend/node_modules/.bin/vite.cmd") -and (Test-Path "$frontend/node_modules/.bin/oxlint.cmd"))
}
function New-TripWiseSecret {
    $bytes=New-Object byte[] 32
    $rng=[System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {$rng.GetBytes($bytes)} finally {$rng.Dispose()}
    return [Convert]::ToBase64String($bytes)
}

if ($FrontendOnly -and $BackendOnly) {throw 'Choose only one service switch.'}
$javaHome='skipped'
if (!$FrontendOnly) { $javaHome=Find-TripWiseJdk }
if (!$BackendOnly) {
Get-Command npm.cmd -ErrorAction Stop | Out-Null
$nodeVersion=[version](node -p 'process.versions.node')
if ($nodeVersion -lt [version]'22.12.0' -and !($nodeVersion.Major -eq 20 -and $nodeVersion.Minor -ge 19)) {
    throw 'Vite requires Node 20.19.x or a later 20.x, or Node 22.12+. Use Node 24 LTS.'
}
if (!$FrontendOnly -and !(Test-Path "$backend/mvnw.cmd")) {throw 'Missing Maven wrapper.'}
$installed=Test-TripWiseModules
} else { $nodeVersion="skipped"; $installed="skipped" }
Write-Host "JDK $javaHome | Node $nodeVersion | Profile $ProfileName | Frontend packages complete: $installed"
if (!$FrontendOnly -and $ProfileName -eq 'demo' -and (!$env:DB_PASSWORD -or !$env:JWT_SECRET)) {
    throw 'Native PostgreSQL demo needs DB_PASSWORD and JWT_SECRET. See DATABASE.md.'
}
if (!$FrontendOnly -and $ProfileName -eq 'postgres' -and !(Get-Command docker.exe -ErrorAction SilentlyContinue)) {
    throw 'Docker Desktop is required for the isolated PostgreSQL profile. Use local for H2.'
}
if (!$FrontendOnly -and $ProfileName -ne 'demo' -and ($env:SPRING_FLYWAY_URL -or $env:SPRING_DATASOURCE_URL -or $env:SPRING_APPLICATION_JSON)) {
    throw 'Database overrides detected. Use a clean terminal without Spring database overrides for isolated profiles.'
}
$listeners=[Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()
$ports=@()
if (!$FrontendOnly) { $ports+=$BackendPort }
if (!$BackendOnly) { $ports+=$FrontendPort }
if ($BackendPort -eq $FrontendPort) {throw 'Choose separate ports for Vite and Spring Boot.'}
foreach ($port in $ports) {
    if ($listeners.Port -contains $port) {throw "Port $port is occupied. Check for an existing instance."}
}
if ($CheckOnly) {return}

$previousApiPort=$env:TW_API_PORT
$previousWebPort=$env:TW_WEB_PORT
$env:TW_API_PORT="$BackendPort"
$env:TW_WEB_PORT="$FrontendPort"
Push-Location $frontend
try {
    if (!$BackendOnly -and !$installed) {
        npm.cmd ci --no-fund --fetch-retries=0
        if ($LASTEXITCODE -or !(Test-TripWiseModules)) {
            throw 'Incomplete npm installation. Check registry connectivity and run npm.cmd ci in tripwise-frontend.'
        }
    }
    if ($FrontendOnly) {
        Write-Host "Starting Vite at http://localhost:$FrontendPort. API requests use 127.0.0.1:$BackendPort."
        npm.cmd run dev
        if ($LASTEXITCODE) {throw "Vite exited with code $LASTEXITCODE."}
        return
    }
    $dbPassword=$null
    if ($ProfileName -eq 'postgres') {
        $dbPassword=[Net.NetworkCredential]::new('',(Read-Host 'Password for isolated tripwise_dev (reuse it on later runs)' -AsSecureString)).Password
        if ($dbPassword.Length -lt 12) {throw 'Use at least twelve characters.'}
        $previousPassword=$env:TW_DEV_PASSWORD
        $previousBootstrap=$env:TW_DEV_BOOTSTRAP
        try {
            $env:TW_DEV_PASSWORD=$dbPassword
            $env:TW_DEV_BOOTSTRAP=New-TripWiseSecret
            docker.exe compose -p tripwise-isolated-dev -f "$PSScriptRoot/compose.dev.yaml" up -d --no-recreate --wait db
            if ($LASTEXITCODE) {throw 'Isolated PostgreSQL failed to start. Check Docker Desktop and port 55432.'}
        } finally {
            $env:TW_DEV_PASSWORD=$previousPassword
            $env:TW_DEV_BOOTSTRAP=$previousBootstrap
        }
    }
    $job=Start-Job -ArgumentList $backend,$ProfileName,$javaHome,$dbPassword,$BackendPort,$FrontendPort -ScriptBlock {
        param($root,$selected,$jdk,$password,$apiPort,$webPort)
        Set-Location $root
        $env:JAVA_HOME=$jdk
        $env:SERVER_PORT="$apiPort"
        if ($webPort -ne 5173) { $env:APP_ORIGIN="http://localhost:$webPort" }
        $env:SERVER_ADDRESS='127.0.0.1'
        if ($selected -eq 'postgres') {
            $env:DB_URL='jdbc:postgresql://127.0.0.1:55432/tripwise_dev'
            $env:DB_USER='tripwise_dev'
            $env:DB_PASSWORD=$password
            $env:TRIPWISE_LOCAL='true'
            $selected='demo'
        } elseif ($selected -eq 'browser') {
            $env:SPRING_DATASOURCE_URL='jdbc:h2:mem:browser;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1'
            $env:ADMIN_EMAIL=''
            $env:ADMIN_PASSWORD=''
            $selected='local'
        }
        # Windows PowerShell serializes native stderr as error records across job boundaries.
        # Preserve both streams as text. Maven's exit code decides whether startup failed.
        $ErrorActionPreference='Continue'
        & .\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=$selected" 2>&1 |
            ForEach-Object { $_.ToString() }
        $exitCode=$LASTEXITCODE
        if ($exitCode -ne 0) {throw "Spring Boot failed with Maven exit code $exitCode."}
    }
    Write-Host 'Starting Spring Boot. Initial dependency installation may take several minutes.'
    $lastProbe='Waiting for server'
    for ($i=0;$i -lt 240;$i++) {
        if ($job.State -in 'Completed','Failed','Stopped') {
            Receive-Job $job -ErrorAction Continue | Select-Object -Last 35
            throw 'Backend stopped before it was ready.'
        }
        try {
            $lastProbe='/providers'
            $result=Invoke-RestMethod -Uri http://127.0.0.1:$BackendPort/providers -TimeoutSec 2
            if ($result.rates.EUR.value -eq 1) {
                $lastProbe='/destinations'
                $places=Invoke-RestMethod -Uri http://127.0.0.1:$BackendPort/destinations -TimeoutSec 5
                $lastProbe='/categories'
                $options=Invoke-RestMethod -Uri http://127.0.0.1:$BackendPort/categories -TimeoutSec 5
                if (!$places -or !$options.interests -or !$options.styles) {
                    Write-Warning 'Empty destinations or planner preferences. Inspect the demo migrations and active database profile.'
                } else {
                    Write-Host "Loaded $(@($places).Count) destinations, $(@($options.styles).Count) styles and $(@($options.interests).Count) interests."
                }
                break
            }
        } catch { # The application may still be running migrations.
        }
        Start-Sleep -Seconds 2
    }
    if ($i -ge 240) {Receive-Job $job -ErrorAction Continue | Select-Object -Last 35; throw "Backend startup timed out checking $lastProbe on port $BackendPort."}
    Write-Host "Backend responded on http://127.0.0.1:$BackendPort. Open http://localhost:$FrontendPort once Vite is ready."
    if ($BackendOnly -and $listeners.Port -contains $FrontendPort) {
        Write-Host 'Vite port is occupied. Use Retry connection in the existing TripWise tab.'
    }
    if ($BackendOnly) {
        Receive-Job $job -Wait -ErrorAction Continue
        if ($job.State -ne 'Completed') {throw 'Backend stopped unexpectedly.'}
        return
    }
    npm.cmd run dev
    if ($LASTEXITCODE) {throw 'Frontend stopped with an error.'}
} finally {
    if ($job) {Stop-Job $job; Remove-Job $job}
    $env:TW_API_PORT=$previousApiPort
    $env:TW_WEB_PORT=$previousWebPort
    Pop-Location
}
