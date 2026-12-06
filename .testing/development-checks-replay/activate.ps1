param([switch]$ValidateOnly)
$ErrorActionPreference = 'Stop'
$taskRoot = 'D:\C-Drive-Offload\Desktop\tyflow-studio'
$taskData = 'C:\Users\tingyun\AppData\Roaming\TingYun Studio'
$taskOldExe = Join-Path $taskRoot 'release\build-0.3.15-local-development-checks-final-20261020\win-unpacked\TingYun Studio.exe'
$taskNewDirectory = Join-Path $taskRoot 'release\build-0.3.16-local-lint-replay-20261020\win-unpacked'
$taskNewExe = Join-Path $taskNewDirectory 'TingYun Studio.exe'
$taskState = Join-Path $taskData 'state.json'
$taskBusy = @('queued','analyzing','developing','testing','starting')
function Read-TaskState { Get-Content -Raw -LiteralPath $taskState | ConvertFrom-Json }
function Assert-Idle {
  $taskNow = Read-TaskState
  if (@($taskNow.tasks | Where-Object { $_.status -in $taskBusy }).Count -gt 0) {
    throw 'Studio still has running or queued tasks; no client shutdown is authorized yet.'
  }
}
if (-not (Test-Path -LiteralPath $taskNewExe -PathType Leaf)) { throw 'New executable is missing.' }
$taskVersion = Get-Content -Raw -LiteralPath (Join-Path $taskNewDirectory 'resources\studio-version.json') | ConvertFrom-Json
if ($taskVersion.version -ne '0.3.16') { throw 'Candidate version mismatch.' }
$taskVerification = Get-Content -Raw -LiteralPath (Join-Path $taskRoot 'test-results\local-0.3.16-package-source.json') | ConvertFrom-Json
if (-not $taskVerification.passed -or $taskVerification.version -ne '0.3.16') { throw 'Package source verification has not passed.' }
$taskArchive = Get-FileHash -LiteralPath (Join-Path $taskNewDirectory 'resources\app.asar') -Algorithm SHA256
if ($taskArchive.Hash.ToLowerInvariant() -ne $taskVerification.archiveSha256) { throw 'Verified archive has changed.' }
Assert-Idle
if ($ValidateOnly) { Write-Output 'Candidate identity and idle-state preflight passed; no app was closed.'; exit 0 }
$taskNewRunning = @(Get-CimInstance Win32_Process -Filter "Name='TingYun Studio.exe'" | Where-Object { $_.ExecutablePath -eq $taskNewExe })
if ($taskNewRunning.Count -gt 0) { throw 'Candidate is already running; inspect existing activation instead of launching another instance.' }
$taskOldProcesses = @(Get-CimInstance Win32_Process -Filter "Name='TingYun Studio.exe'" | Where-Object { $_.ExecutablePath -eq $taskOldExe })
$taskWindows = @($taskOldProcesses | ForEach-Object { Get-Process -Id $_.ProcessId -ErrorAction SilentlyContinue } | Where-Object { $_.MainWindowHandle -ne 0 })
if ($taskOldProcesses.Count -gt 0 -and $taskWindows.Count -eq 0) { throw 'Cannot find an old main window for a normal close; no force termination performed.' }
Assert-Idle
foreach ($taskWindow in $taskWindows) {
  if (-not $taskWindow.CloseMainWindow()) { throw 'Old client did not accept normal close; no force termination performed.' }
}
$taskCloseDeadline = (Get-Date).AddSeconds(20)
do {
  $taskRemaining = @(Get-CimInstance Win32_Process -Filter "Name='TingYun Studio.exe'" | Where-Object { $_.ExecutablePath -eq $taskOldExe })
  if (-not $taskRemaining.Count) { break }
  Start-Sleep -Milliseconds 500
} while ((Get-Date) -lt $taskCloseDeadline)
if ($taskRemaining.Count) { throw 'Old client remains running; update not activated and no process was force-killed.' }
Assert-Idle
$taskBefore = Read-TaskState
$taskBeforeIds = @($taskBefore.tasks.id | Sort-Object)
$taskCredentialFile = Join-Path $taskData 'credentials.json'
$taskCredentialsHash = (Get-FileHash -LiteralPath $taskCredentialFile -Algorithm SHA256).Hash
$taskBackup = Join-Path $taskData ('updates\manual-backups\local-0.3.16-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [guid]::NewGuid().ToString('N').Substring(0,8))
New-Item -ItemType Directory -Path $taskBackup | Out-Null
foreach ($taskFile in @('state.json','credentials.json','notification-receipts.json','repository-sync.json','Local State','Preferences')) {
  $taskSource = Join-Path $taskData $taskFile
  if (Test-Path -LiteralPath $taskSource -PathType Leaf) { Copy-Item -LiteralPath $taskSource -Destination (Join-Path $taskBackup $taskFile) }
}
$taskShortcuts = @(
  @{path='C:\Users\tingyun\Desktop\TingYun Studio.lnk';backup='Desktop.lnk'},
  @{path='C:\Users\tingyun\AppData\Roaming\Microsoft\Windows\Start Menu\Programs\TingYun Studio.lnk';backup='StartMenu.lnk'}
)
$taskShell = New-Object -ComObject WScript.Shell
foreach ($taskEntry in $taskShortcuts) {
  if (Test-Path -LiteralPath $taskEntry.path -PathType Leaf) {
    Copy-Item -LiteralPath $taskEntry.path -Destination (Join-Path $taskBackup $taskEntry.backup)
    $taskLink = $taskShell.CreateShortcut($taskEntry.path)
    $taskLink.TargetPath = $taskNewExe
    $taskLink.WorkingDirectory = $taskNewDirectory
    $taskLink.IconLocation = $taskNewExe + ',0'
    $taskLink.Save()
  }
}
foreach ($taskEnv in @('STUDIO_SMOKE','STUDIO_UI_TEST','STUDIO_TEST_DATA','STUDIO_VERIFY_EXECUTABLE','ELECTRON_RUN_AS_NODE')) {
  Remove-Item -LiteralPath ('Env:' + $taskEnv) -ErrorAction SilentlyContinue
}
# This is the interactive application the user explicitly requested to update.
$taskClient = Start-Process -FilePath $taskNewExe -WorkingDirectory $taskNewDirectory -WindowStyle Normal -PassThru
$taskOpenDeadline = (Get-Date).AddSeconds(30)
do {
  Start-Sleep -Milliseconds 500
  $taskClient.Refresh()
  if ($taskClient.HasExited) { throw ('New client exited; backup and old executable remain available at ' + $taskBackup) }
  if ($taskClient.MainWindowHandle -ne 0 -and $taskClient.Responding) { break }
} while ((Get-Date) -lt $taskOpenDeadline)
if ($taskClient.MainWindowHandle -eq 0 -or -not $taskClient.Responding) { throw 'New client did not present a responding window; backup and old executable retained.' }
$taskAfter = Read-TaskState
$taskAfterIds = @($taskAfter.tasks.id | Sort-Object)
$taskIdsKept = (($taskBeforeIds -join '|') -ceq ($taskAfterIds -join '|'))
$taskCredentialKept = ((Get-FileHash -LiteralPath $taskCredentialFile -Algorithm SHA256).Hash -eq $taskCredentialsHash)
if (-not $taskIdsKept -or -not $taskCredentialKept) { throw 'Post-start preservation check needs inspection; do not overwrite current user state.' }
$taskReport = [ordered]@{
  activated=$true; version='0.3.16'; executable=$taskNewExe; pid=$taskClient.Id;
  responding=$taskClient.Responding; windowTitle=$taskClient.MainWindowTitle;
  taskCount=$taskAfter.tasks.Count; taskIdsPreserved=$taskIdsKept; credentialBytesPreserved=$taskCredentialKept;
  activeTaskCount=@($taskAfter.tasks | Where-Object { $_.status -in $taskBusy }).Count;
  backup=$taskBackup; oldExecutableRetained=(Test-Path -LiteralPath $taskOldExe);
  activatedAt=(Get-Date).ToString('o')
}
$taskReportJson = $taskReport | ConvertTo-Json -Depth 6
[System.IO.File]::WriteAllText((Join-Path $PSScriptRoot 'activation.json'), $taskReportJson, [System.Text.UTF8Encoding]::new($false))
$taskReportJson
