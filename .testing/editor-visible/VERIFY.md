# Editor-visible development — 0.3.17 local candidate

## Outcome

Windows local checks passed against the frozen 114-file snapshot in `source-final-snapshot.json`. 33 Jest suites passed: 373 passed, 2 existing platform skips, 375 total; 606.904 seconds. The skipped cases require POSIX process escalation or macOS extraction/rollback. This is not macOS validation or a public release. R3 independent human review remains pending (`REVIEW_REQUIRED`).

## Behavior proved

- Standard development and OpenDesign now default to the original configured directory and existing branch, not an automatic isolated worktree. Isolated parallel work remains opt-in. Original-directory tasks share a queue resource.
- Legacy isolated tasks have an explicit 16px-padding drawer to apply checked file contents to the original checkout as unstaged changes. It does not switch branches, commit, push, mark manual acceptance, or migrate the frozen task snapshot. Later acceptance still targets the isolated task branch.
- Real Git fixtures cover update/add/delete, binary bytes, CRLF, idempotency, unchanged HEAD/branch/index, dirty or conflicting originals, owned-directory/repository identity, hardlinks/symlinks, changed review scope, stale checks, duplicate operations, source-queue reservation, and a write failure that restores prior writes while retaining backup.
- Packaged Electron/IPC checks verify current-directory defaults, dirty-source refusal and successful recovery from the same drawer, original Git changes, 16px body padding, unchanged snapshot and no page errors.
- A separate packaged quick-flow journey proves the already-open Chrome fixture page observes updated original-directory content. One development call, no dependency installation, no automatic testing/startup/login ceremony. Explicit optional testing remains available and runs only when selected.

## Evidence

- `test-results/editor-visible-full-frozen.json`
- `test-results/editor-visible-packaged-ui/result.json` and screenshots
- `test-results/quick-flow-0.3.17-packaged-ui/result.json` and screenshots
- `test-results/local-0.3.17-package-source.json`: frozen source unchanged; all 10 distribution files match ASAR; executable embedded ASAR integrity matches.
- `test-results/editor-visible/results.json`, `code-review.json`, `standards-snapshot.json`, `execution-plan.json`, and `gates/b2b-gates.json`
- `npm run lint`, `npm run typecheck`/build, `npm run build`, `npm run scan` passed. Scan: 716 calls, 645 translated keys, no untranslated English. `git diff --check -- src tests package.json package-lock.json` passed (existing CRLF conversion warnings only).

## First failures retained

The initial new helper test failed because the feature module did not exist yet (`editor-visible-red.json`); it is not a behavioral repro by itself. The actual installed 0.3.16 UI reproduces the reported default-routing defect: selecting standard yields `isolated`, expected `current` (`editor-visible-packaged-ui/failure-1792483322611.json`). The new installed 0.3.17 passes the same default assertion.

An initial CRLF fixture was dirty because its autocrlf policy was changed after checkout. Its Git stat/index refresh was corrected with renormalization and an explicit clean-status assertion; the dirty-source protection itself was retained. Early UI harness attempts used an incorrect accessible-label selector and an invalid quick-plus-isolated input; these are recorded in timestamped failure files. The final frozen source run and packaged runs have no failed or retried required case. No assertion was weakened to hide a product mismatch.

## Package and handoff

Local candidate: `release/build-0.3.17-local-editor-visible-20261020/win-unpacked/TingYun Studio.exe`.

Portable ZIP: `release/TingYun-Studio-0.3.17-Windows-x64-portable.zip`, SHA256 `0b16021a256a502fd02540cb6ea034ccb46033f51ae6c25b07d1bd0d4a34b86b`.

ASAR SHA256 `55094995cdbe83f39f4d28de97e4a937bd4e67689c4386627e4cd0f62773a2df`; executable SHA256 `d50acb665276106fedbb6a6bee2bacf6370384fedde2148d74b333def07ada98`.

After the user's explicit save/restart confirmation, local 0.3.17 was activated at 2026-10-20 16:17:06 +08:00 (PID 46672, responding window). The prior client closed normally. Both Desktop and Start Menu shortcuts point to the verified candidate. All 14 complete task records and settings match the pre-start backup exactly; encrypted credential bytes are preserved. The old executable remains available. Backup: `C:/Users/tingyun/AppData/Roaming/TingYun Studio/updates/manual-backups/local-0.3.17-20261020-161705-0b92c445`. See `activation.json`. No remote commit/push/release, no automatic replay, no application of the real Explore task, and no changes to its original clean checkout were performed. Test fixtures are disposable and cleaned by the harness; the real client/data directory was not used by smoke tests.

The old Explore task was isolated to recover a Windows sandbox ACL-preparation hang. This work does not claim to fix that underlying native permission preparation. It provides an explicit copy-back path for that legacy task, while new ordinary tasks use the original checkout by default. Copy-back is deliberately conservative: clean original and matching file preimages are required; it is a content-copy operation, not a general merge/permission-metadata synchronizer. Large changes (over 100 files, 2 MB per file, 20 MB aggregate) require manual review.

Next: in the old Explore task click “应用到原项目（编辑器可见）” and confirm; review the original editor Git changes and existing browser before acceptance. Do not rerun development merely to obtain visible files. Activation is complete; do not rerun `activate.ps1` against the already-running candidate.
