$ErrorActionPreference='Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\test-output')).Path
$setup = Join-Path $root 'Setup-lock-test.exe'
$dir = Join-Path $root 'setup-fixture'
$key = 'HKCU:\Software\HaoNiceSetupTest_v200'
$uninstaller = Join-Path $dir 'Uninstall.exe'
function Invoke-FixturePackage([string]$file) {
  $p = Start-Process -FilePath $file -ArgumentList '/S' -PassThru -Wait -WindowStyle Hidden
  Write-Output "$file exit=$($p.ExitCode)"
}
function Install-Fixture {
  if ((Test-Path -LiteralPath $dir) -or (Test-Path -LiteralPath $key)) { throw "Fixture already exists" }
  Invoke-FixturePackage $setup
  if ((Get-ItemPropertyValue -LiteralPath $key -Name InstallLocation) -ne $dir) {throw "Unexpected install location"}
  foreach ($name in @('Uninstall.exe','Desktop\浩Nice.lnk','Start\浩Nice.lnk','HaoNice.exe','resources\app.asar')) {
    if (!(Test-Path -LiteralPath (Join-Path $dir $name))) {throw "Missing $name"}
  }
}
Install-Fixture
foreach ($name in @('resources\app.asar','HaoNice.exe','Desktop\浩Nice.lnk')) {
  $handle = [IO.File]::Open((Join-Path $dir $name),'Open','Read','Read')
  try {
    Invoke-FixturePackage $uninstaller
    if (!(Test-Path -LiteralPath $key) -or !(Test-Path -LiteralPath $uninstaller) -or
      (Get-ChildItem -LiteralPath $dir -Recurse -File).Count -ne 76) {throw "Unsafe partial uninstall on $name"}
    Write-Output "PASS lock $name"
  } finally { $handle.Dispose() }
}
Invoke-FixturePackage $uninstaller
if ((Test-Path -LiteralPath $key) -or (Test-Path -LiteralPath $dir)) {throw "Retry left files or registry"}
Write-Output 'PASS clean uninstall after unlock'
Install-Fixture
$keep=Join-Path $dir 'fixture-user-note.md'
Set-Content -LiteralPath $keep -Value 'keep'
Invoke-FixturePackage $uninstaller
if ((Test-Path -LiteralPath $key) -or (Get-Content -LiteralPath $keep) -ne 'keep' -or
  (Get-ChildItem -LiteralPath $dir -Force).Count -ne 1) {throw "Unexpected files"}
Remove-Item -LiteralPath $keep
[IO.Directory]::Delete($dir,$false)
Write-Output 'PASS unrelated note preserved'
