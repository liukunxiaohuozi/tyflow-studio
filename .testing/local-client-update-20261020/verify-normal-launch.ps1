$ErrorActionPreference='Stop'
$taskCandidate='D:\C-Drive-Offload\Desktop\tyflow-studio\release\build-0.3.14-local-test-entry-20261020\win-unpacked\TingYun Studio.exe'
$taskFixture=Join-Path $env:TEMP ('studio-normal-launch-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $taskFixture | Out-Null
$env:STUDIO_SMOKE='1'
$env:STUDIO_TEST_DATA=$taskFixture
Remove-Item Env:STUDIO_UI_TEST,Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue
try {
  # Validate the visible interactive launch requested by the user, not Hidden startup.
  $taskChild=Start-Process -FilePath $taskCandidate -WorkingDirectory (Split-Path $taskCandidate) -WindowStyle Normal -PassThru
  if (-not $taskChild.WaitForExit(45000)) {
    $null=$taskChild.CloseMainWindow()
    throw 'Isolated normal startup did not finish its smoke report in 45 seconds.'
  }
  $taskReport=Get-Content -LiteralPath (Join-Path $taskFixture 'smoke.json') -Raw | ConvertFrom-Json
  Copy-Item -LiteralPath (Join-Path $taskFixture 'smoke.json') -Destination (Join-Path $PSScriptRoot '..\..\test-results\local-0.3.14-smoke-normal.json')
  if (-not $taskReport.ready -or -not $taskReport.bootstrapServed -or -not $taskReport.visible -or $taskReport.minimized) { throw 'Normal interactive launch did not show a ready window.' }
  $taskReport | ConvertTo-Json
} finally {
  Remove-Item Env:STUDIO_SMOKE,Env:STUDIO_TEST_DATA -ErrorAction SilentlyContinue
}
