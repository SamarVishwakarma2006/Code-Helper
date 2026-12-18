param(
  [Parameter(Mandatory = $true)][string]$HostCli,
  [Parameter(Mandatory = $true)][string]$VsixPath
)

$ErrorActionPreference = 'Stop'
$cli = Get-Command -Name $HostCli -CommandType Application -ErrorAction Stop | Select-Object -First 1
$help = (& $cli.Source --help | Out-String)
if ($LASTEXITCODE -ne 0 -or $help -notmatch '--user-data-dir' -or $help -notmatch '--extensions-dir') {
  throw 'The host CLI must advertise user data and extension directory options for an isolated check.'
}
$vsix = (Resolve-Path -LiteralPath $VsixPath).Path
if ([IO.Path]::GetExtension($vsix) -ne '.vsix') { throw 'Provide a VSIX file.' }
$manifest = Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot '../package.json') | ConvertFrom-Json
$expected = "$($manifest.publisher).$($manifest.name)@$($manifest.version)"
$tempRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())
$profile = Join-Path $tempRoot ("learning-coach-host-" + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $profile | Out-Null

try {
  $userData = Join-Path $profile 'user-data'
  $extensions = Join-Path $profile 'extensions'
  & $cli.Source "--user-data-dir=$userData" "--extensions-dir=$extensions" --install-extension $vsix
  if ($LASTEXITCODE -ne 0) { throw "Host installation failed with exit code $LASTEXITCODE." }
  $installed = @(& $cli.Source "--user-data-dir=$userData" "--extensions-dir=$extensions" --list-extensions --show-versions)
  if ($LASTEXITCODE -ne 0) { throw "Host extension listing failed with exit code $LASTEXITCODE." }
  if ($installed -notcontains $expected) { throw "The host did not list $expected in the isolated profile." }
  Write-Output "Installed and listed $expected in an isolated profile. Activation still needs verification."
} finally {
  $resolvedProfile = (Resolve-Path -LiteralPath $profile).Path
  $parent = [IO.Path]::GetDirectoryName($resolvedProfile)
  if ($parent.TrimEnd('\', '/') -eq $tempRoot.TrimEnd('\', '/') -and [IO.Path]::GetFileName($resolvedProfile) -match '^learning-coach-host-[a-f0-9]{32}$') {
    try { Remove-Item -LiteralPath $resolvedProfile -Recurse -Force }
    catch { Write-Warning "Could not remove the temporary profile at $resolvedProfile." }
  } else {
    Write-Warning 'The temporary profile path could not be safely removed.'
  }
}
