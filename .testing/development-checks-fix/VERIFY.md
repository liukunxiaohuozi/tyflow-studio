# Local client 0.3.15 verification

Completed 2026-10-20. Scope: development-completion classification and check-only recovery, followed by local Windows client replacement. No remote push, release, business acceptance, merge, or automatic task replay.

## Result and independent oracles

- A written patch is not development completion: successful requirement-covered focused regression command evidence is mandatory. Syntax/lint/diff alone stays incomplete.
- Real failed assertions remain blocking. Unexecuted required checks remain incomplete. Explicitly deferred manual runtime acceptance does not manufacture automated proof.
- Historical quality debt is not marked passed. Only Studio's bounded same-project ESLint comparison of frozen baseline/current text may annotate narrowly recognized unchanged diagnostics. Replaced/increased/fatal/unknown/incomparable diagnostics remain blocking. Agent-supplied historical annotations are stripped.
- Historical evidence is content-hashed and checked against base revision, current source and quality environment before reuse/start/accept. Stale proof blocks delivery and gives a recheck path.
- Check-only recovery skips assessment/reimplementation and rejects source mutation without discarding user code. No bypass-to-success UI exists.
- Isolated worktree messages identify the real modified directory and do not promise original-browser hot reload.

## Test evidence

First failures were retained, not erased: the original single-file integration had an inappropriate default 5-second test budget; its real bounded Git/Node subprocess test now uses 45 seconds. Two legacy fixtures lacked the newly required regression/manual-purpose contract and were corrected without removing their original assertions.

- `test-results/development-checks-full-final.json`: 32 suites passed, 338 tests passed, 2 platform skips, 497.395 seconds. This run began before the final start/accept historical-evidence gate and its two tests were added, so it is not represented as a fully frozen final-source run.
- `test-results/development-checks-final-boundaries.json`: final frozen source, 7 affected service tests passed (59 excluded by name selection), 46.906 seconds: actual failure classification, missing-proof recovery, check-only mutation protection, valid/tampered historical evidence before delivery, policy-only recovery and Git push recovery.
- `test-results/development-checks-delivery.json`: two delivery-proof cases passed on final gate code.
- Typecheck, lint and production build passed; the final standard portable packaging rebuilt the current source.
- `test-results/development-checks-ui/result.json`: actual packaged Electron/IPC/UI passed. Syntax-only cannot complete; failed task cannot accept; check-only recovery retains source; real installed ESLint baseline comparison; historical warning retains failed state; actual assertion failure stays blocked; no assessment/full-test/browser invocation. Disposable repositories and synthetic Agent fixtures only, not user business tasks. Screenshots visually inspected: incomplete recovery and completed-with-historical-warning states.

## Package identity and activation

- Normal packaging command: versioned `npm run pack:portable:win`, suffix `local-development-checks-final-20261020`. The unused experimental `finalize-package.cjs` was NOT executed; no manual archive/EXE-integrity manipulation.
- Final 111-file source snapshot: `source-final-snapshot.json`. Read-only verifier confirms snapshot unchanged, all 10 generated distribution files match the ASAR, version 0.3.15 matches manifest, embedded EXE ASAR-integrity entries match both archives.
- `test-results/local-0.3.15-package-source.json`: ASAR SHA256 `52f61667f2a08358a9f36f8f696e2629552bab5172edea48ac271b6b411015f6`.
- Final ZIP SHA256 `93d8f01db176ced5f6fe5e510dbbd8e70a4e6b7272a4b9332aa469c7438bf820`; streamed ZIP app.asar SHA matches the verified candidate.
- `activation.json`: side-by-side 0.3.15 launched normally and responding, PID 45372 at activation. Desktop/Start Menu shortcuts updated. All 14 task IDs and encrypted credential bytes preserved, 0 active tasks. Old executable and pre-update state/shortcut backup retained.
- Backup: `C:/Users/tingyun/AppData/Roaming/TingYun Studio/updates/manual-backups/local-0.3.15-20261020-143937-579f0d11`.
- Explore's historical failed state was not silently relabelled or automatically rerun. The new recovery action is available on that same task.

## Limits

R3 workflow/quality-boundary change: human review and real macOS execution are still outstanding. No claim of general company business correctness, browser acceptance, or public-production-release readiness. Historical lint recognition is intentionally narrow; unsupported cases remain blocking. Diagnostic/frontend-test skills drove independent baseline proof, scoped regression coverage and preserved failure evidence. Unrelated dirty documents and other existing edits were preserved.
