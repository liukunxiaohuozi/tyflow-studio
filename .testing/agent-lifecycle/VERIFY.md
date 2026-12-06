# Follow Codex lifecycle — 0.3.19 local Windows candidate

## Outcome

Scoped R2 change profile VERIFIED: 327 distinct cases passed. Non-service evidence combines 32 unchanged suites from the full matrix with the corrected Agent suite's final 10-case run (314 passed, 2 existing platform skips). The 13 selected service cases passed. The other 61 service cases are intentionally out of scope; this is not a fresh full service-suite or macOS certification.

Lint, typecheck, i18n scan (715 calls, 644 keys, zero untranslated English), production build, changed-file whitespace check, package/source identity and embedded ASAR integrity passed. All 10 distribution files match the packaged archive. The actual packaged Electron/IPC regression passed with disposable data/repository and deterministic fixture subprocesses; its screenshots were visually inspected. No real Codex service outage was simulated or claimed.

## Proved behavior

- Every Agent invocation explicitly disables the process total deadline and idle termination, regardless of raw positive legacy settings. Store load/save/reopen normalizes both retired fields to zero; the UI no longer offers either timeout control.
- Other subprocesses retain default/explicit budgets. A null-deadline subprocess installs no fallback total timer, completes normally and remains manually cancellable.
- Codex `error` followed by `turn.completed`, valid output and normal exit succeeds. An unresolved error, explicit `turn.failed`, abnormal exit or invalid/missing output still fails closed. A result file cannot override a failed turn. Studio adds no retry loop.
- A delayed real fixture child exceeds scaled legacy deadlines and completes exactly once. Studio notices do not counterfeit the last real output time. Manual pause, parallel cancellation isolation, authentication checks and failure recovery remain.
- Existing code/test/evidence gates remain. No user task was replayed, applied, accepted, committed, pushed or remotely released.

## Preserved failures and source identity

`test-results/agent-lifecycle-red.json` preserves six pre-fix product failures: deadlines still forwarded, old settings retained and a successful reconnect still rejected.

The first broad matrix (`agent-lifecycle-nonservice.json`) exposed a test-authoring mistake: the additional nonzero-exit test was nested inside a parameterized test, so four cases were rejected by Jest. It was moved to top level without changing any expectation. `agent-lifecycle-agent-final.json` proves all ten cases pass. The 32 unaffected suites all passed; the reporter validates their individual assertions, not the failed matrix's overall flag. Existing platform skips appear as Jest suite status `focused`, not a `.only` selection; their assertion statuses are preserved.

`source-final-snapshot.json` preserves the initial 115-file matrix identity. `source-verified-snapshot.json` is the final identity. The reporter requires that their sole difference is `tests/agent-idle.test.ts`; all product sources are unchanged. The execution plan and its original source hash are retained, with the test-only amendment explicitly recorded in `test-results/agent-lifecycle/results.json`.

## Evidence and artifact

- `test-results/agent-lifecycle-service.json`: 13 selected service scenarios, including successful reconnect, terminal failure, manual pause and no duplicate call.
- `test-results/agent-lifecycle-packaged-ui/result.json`: actual packaged settings/migration/completion/pause, no page errors; disposable fixtures cleaned up.
- `test-results/local-0.3.19-package-source.json`: source, ASAR and executable integrity.
- `test-results/agent-lifecycle/`: frozen plan, standards hashes, lightweight review, aggregate results and deterministic B2B gates.

Package: `release/TingYun-Studio-0.3.19-Windows-x64-portable.zip`.

ZIP SHA256: `10e68d0f20275295bb316912baf9def6163fabf2856df06f620555b79b121845`.

ASAR SHA256: `084da52b522007960e8e03bce920647f9cfdcfd8d88ddb09b16cce284bfc7444`.

Executable SHA256: `50eaba4eaf18c6afd7b45b19315a3be9d0f16c0b4dd14db3bd2a7e25d519a7bf`.

After the user's separate save/restart confirmation, activation completed at 2026-10-20 17:50:10 +08:00 (PID 15180, responding window). Desktop and Start Menu shortcuts target 0.3.19. All 15 complete task records and encrypted credential bytes are preserved; settings match the backup except for retiring the total deadline to zero (idle remains zero). No task was replayed. Prior executable retained; backup: `C:/Users/tingyun/AppData/Roaming/TingYun Studio/updates/manual-backups/local-0.3.19-20261020-175009-98e17e8b`. See `activation.json`. Do not rerun activation against the already-running candidate. No broad release approval is implied for unrelated earlier changes. Network connectivity and native Windows sandbox provisioning are not repaired by removing Studio deadlines.
