# Test evidence classification and incomplete-test recovery — 0.3.8

## Confirmed scope

User-reported `TEST_CHANGED_BUSINESS` listed only generated evidence and a scan copy under `test-results/settings-copy-20261015/`. The required invariant is that isolated local evidence must not masquerade as a business edit, while real source/configuration mutations must remain blocked. Missing browser execution must never become a pass. Existing tasks, code, checkpoints and credentials must survive the local client update.

## Implementation

- One shared artifact policy recognizes only untracked regular files under the exact repository-root `test-results/` directory. Rejects tracked/staged files, traversal, symlinks/junctions, hard links and similarly named directories.
- Test policy still compares the complete before/after workspace state. Only qualifying artifacts are excluded from business-edit classification.
- Source fingerprints and change review exclude qualifying local artifacts; evidence hashes are independently revalidated before reuse. Artifact changes do not force repeated engineering checks.
- Delivery leaves local artifacts on disk instead of committing scan copies/reports. Tracked files under that root are still staged and reviewed. A retry may ignore unchanged local artifacts but rejects actual source drift and HEAD drift.
- Blocked/unexecuted cases produce `TEST_INCOMPLETE`, never VERIFIED. Confirmed failures take precedence. The run screen shows Validation incomplete, actionable recovery advice and no misleading Repair and retest button.

## Reproduction and verification

- `test-results/test-artifacts-red.json`: original production service/CLI/Git boundary reproduced 3 failures. Evidence triggered the business gate, masking blocked/unexecuted results. The three source/configuration-protection controls already passed.
- `test-results/test-artifacts-green.json`: 24 targeted tests passed; selected-test skips were deliberate filtering, not release waivers.
- `test-results/test-artifacts-push-red.json`: caught artifact-only dirty state preventing retry of an already-created commit; retained as first-failure evidence.
- `test-results/test-artifacts-scm-final.json`: final SCM and artifact suites, 31 tests passed. Includes real local bare-repository delivery, retained evidence, tracked-file staging, source-drift rejection and same-commit push retry.
- `test-results/test-artifacts-full.json`: 25 suites passed, 278 tests passed, 2 existing platform-specific skips, 0 failures. Final SCM refinement was additionally covered by the final affected-suite run above.
- `test-results/test-artifacts-ui/result.json`: real Electron + IPC + deterministic CLI fixture. Evidence generated without false policy failure; incomplete UI verified; same-task retry recovered; engineering command reused; development not repeated; no page errors; no real business task executed.
- `test-results/test-artifacts-ui/validation-incomplete.png`: reviewed screenshot of warning state and actionable recovery UI.
- Typecheck, lint, production build and i18n scan passed. Scan: 663 calls, 592 translated keys, zero untranslated English.
- Standards snapshot: `test-results/test-artifact-standards.json`. Static standards audit reports no hard violations; heuristic review candidates include older unrelated video-tool documentation and the previously verified drawer. It is not a substitute for the executed checks.
- Read-only comparison of the user's recorded 619 source files after verification: zero changes.

## Boundaries

The CLI fixture proves deterministic Studio orchestration, not the user's business-page behavior. The user's existing browser cases remain unexecuted until the necessary target/browser/auth conditions are available. No required cases were waived or promoted. No automatic retry, business commit, external push, production request or credentials edit was performed. macOS real-device validation and formal human release review are not claimed by this Windows local patch.

## Packaged Windows activation

- Version 0.3.8, package `release/TingYun-Studio-0.3.8-Windows-x64-portable.zip`, 190065257 bytes, SHA256 `07fbbcfb214575a99057e5c90f1da5d1d7487a624d4e7a9f00a44f06d3242606`.
- Packaged native startup smoke passed: visible/non-minimized TingYun Studio window and bootstrap served from the new app.asar. Evidence `D:/UserData/tingyun/Temp/tyflow-visible-smoke-8df4d196-722b-4055-b672-e24200fd96f5/smoke.json`.
- `test-results/portable-update.json`: actual ZIP streamed, hash/platform validated, natively extracted, versions checked, side-by-side activation and rollback identity verified; fixture network only.
- First activation safely declined because the user had started testing in the old client. User explicitly selected pause-and-switch. Read-only Windows Computer Use inspection then confirmed the task was already stopped with `CANCELLED`; no additional click or force termination was needed.
- Backup: `C:/Users/tingyun/AppData/Roaming/TingYun Studio/updates/manual-backups/local-0.3.8-20261015-153943`, containing saved local state, encrypted credentials, notification journal when present and the previous desktop shortcut.
- Old client closed normally; new client launched from `release/build-0.3.8-local-test-artifacts-20261015/win-unpacked/TingYun Studio.exe`. Verified PID 10888, visible main window, title TingYun Studio and responding state. Desktop shortcut updated to the new executable; old executable retained.
- All 9 task IDs preserved; credential-file hash unchanged. Original task remains stopped at test stage with its 20 checkpoints. No automatic business-task retry and no remote publication.
