# Fetches the pinned Node.js into runtime\ inside this folder. Nothing is installed on the computer itself.
# Prints the name of the folder in runtime\ that holds node.exe.
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
try {
  $root = Split-Path -Parent $PSScriptRoot
  $cpu = if ($env:PROCESSOR_ARCHITEW6432) { $env:PROCESSOR_ARCHITEW6432 } else { $env:PROCESSOR_ARCHITECTURE }
  $kind = if ($cpu -eq 'ARM64') { 'win-arm64' } elseif ($cpu -eq 'AMD64') { 'win-x64' } else { throw 'Mail Town needs a 64-bit computer.' }
  $sum, $file = (Get-Content (Join-Path $PSScriptRoot 'node.txt') | Where-Object { $_ -match "-$kind\.zip$" }) -split '\s+'
  $name = $file -replace '\.zip$', ''; $version = ($name -split '-')[1]
  $runtime = Join-Path $root 'runtime'; $home_ = Join-Path $runtime $name
  if (-not (Test-Path (Join-Path $home_ 'node.exe'))) {
    [Console]::Error.WriteLine('First time here: getting Node.js, about 35 MB. This happens once.')
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $part = Join-Path $runtime 'part'; if (Test-Path $part) { Remove-Item $part -Recurse -Force }
    New-Item -ItemType Directory -Force $part | Out-Null
    $zip = Join-Path $part $file
    Invoke-WebRequest -UseBasicParsing "https://nodejs.org/dist/$version/$file" -OutFile $zip
    if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne $sum) { Remove-Item $zip -Force; throw 'The download is not the file it should be, so it was thrown away.' }
    $tar = "$env:SystemRoot\System32\tar.exe"
    if ($env:SystemRoot -and (Test-Path $tar)) { & $tar -xf $zip -C $part; if ($LASTEXITCODE) { throw 'Node.js could not be unpacked.' } } else { Expand-Archive $zip $part }
    if (Test-Path $home_) { Remove-Item $home_ -Recurse -Force }
    Move-Item (Join-Path $part $name) $home_
    Remove-Item $part -Recurse -Force
  }
  Write-Output $name
} catch { [Console]::Error.WriteLine($_.Exception.Message); exit 1 }
