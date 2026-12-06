$ErrorActionPreference = 'Stop'
$taskStateFile = Join-Path $env:APPDATA 'TingYun Studio\state.json'
$taskState = Get-Content -LiteralPath $taskStateFile -Raw | ConvertFrom-Json
if (@($taskState.tasks | Where-Object { $_.status -in @('queued','analyzing','developing','testing','starting') }).Count -ne 0) { throw 'Active tasks exist; do not close Studio.' }
$expectedStudioExe = 'D:\C-Drive-Offload\Desktop\tyflow-studio\release\build-0.3.14-local-test-entry-20261020\win-unpacked\TingYun Studio.exe'
$studioWindows = @(Get-Process -Name 'TingYun Studio' -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 })
foreach ($studioWindow in $studioWindows) {
  if ($studioWindow.Path -ne $expectedStudioExe) { throw 'Unexpected Studio executable; will not close it.' }
  if (-not $studioWindow.CloseMainWindow()) { throw 'Graceful close failed; no migration performed.' }
  if (-not $studioWindow.WaitForExit(15000)) { throw 'Studio still open; no migration performed.' }
}
if (@(Get-Process -Name 'TingYun Studio' -ErrorAction SilentlyContinue).Count -ne 0) { throw 'Studio child still running; no migration performed.' }
& node (Join-Path $PSScriptRoot 'migrate-task.cjs')
if ($LASTEXITCODE -ne 0) { Start-Process -FilePath $expectedStudioExe -WindowStyle Hidden; throw 'Migration failed; original client reopened.' }
