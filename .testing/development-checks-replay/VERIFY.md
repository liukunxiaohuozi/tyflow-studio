# 0.3.16 Windows local verification and activation

Date: 2026-10-20. Outcome: scoped automated verification and two packaged UI journeys passed; local client activated. Public-release gate remains **INCOMPLETE / REVIEW_REQUIRED** because R3 independent human review is outstanding. No claim of macOS execution or production integrations.

## What was fixed

0.3.15 required an Agent's lint command to match a CLI regex before comparing historical quality debt. The actual explore task returned either `ESLint.lintText 对比 HEAD 与当前文件` or a failed old check with no command evidence. Both skipped the independent comparison and blocked recovery.

Studio now uses a fixed ESLint API adapter over every supported changed source file, independent of Agent command wording. Raw reported checks remain stored. Narrow unchanged comparable diagnostics become advisory with hashed proof; real new/replaced/fatal/unknown failures remain blocking. Missing tools/configuration/baseline is incomplete with a concrete reason. Clean reruns supersede stale reports only with real tool evidence. Legacy/aggregate/clean proof is checked before startup/acceptance. Required focused behavioral regression proof is unchanged; no manual-success bypass was added.

## Frozen identities

- Source snapshot: `source-final-snapshot.json`, 112 files including relevant uncommitted source/tests, new captured fixture and package/lock. HEAD `5335001de8d111c24a091d4d25e4e8a0049c0a52`. Snapshot unchanged through final Jest run, packaging, UI verification and activation.
- Confirmed contract and hypotheses: `PLAN.md`; required cases R1–R9: `execution-plan.json`, SHA256 `05939d2976bf0fac1a6d6cb2f9dc8b64459895494c7fd8ed12c30d725db51b9f`.
- Standards: `standards-snapshot.json`; target React/Electron/Jest/i18n conventions take precedence over generic Umi layout. No visual style change. TYF-CODE/I18N/EVIDENCE and B-02/B-07/B-12 apply.
- Windows x64; Node 24.14.0, Electron 44.4.1, project ESLint 9.39.5, real explore ESLint 8.57.1, installed Chrome 154.0.8037.98.

## Executed evidence

| Cases | Execution and result | Evidence |
| --- | --- | --- |
| R1 | Exact captured fixtures matched actual persisted failed-run checks. Read-only production comparator on real explore TSX: baseline 17, current 17, no new diagnostics, both report formats recognized. Actual onModeChange executed against mocked form: 8 metric/name/aggregation retention transitions pass; frozen old source fails same independent metric-retention oracle. | `test-results/development-checks-replay/real-project.json` |
| R2–R3 | 23 installed-tool/logic cases pass: inline/no-command reports, equal-count replacement, second-file new error, fatal syntax, mixed tools, missing tool/config, cancellation, scope/byte guards, new-file empty baseline, installed tool identity and command-injection text never executed. | Full frozen Jest results and `development-checks-replay-unit-expanded.json` |
| R4–R5 | Actual report service recovery, persisted history, no assessment/reimplementation, unchanged source, valid/tampered/clean/aggregate proof before delivery, stale source rejects startup, check-only source mutation rejected. Real Git and fixed tool adapter; Agent is a controlled fixture; SCM push is mocked for delivery guard cases. | `test-results/development-checks-replay-full-frozen.json` |
| R6 | Real packaged Electron/IPC/UI: incomplete, genuine failure, history warning, check-only recovery, stale-proof rejection/recovery, persistence through restart, no startup replay, missing-tool incomplete. Screenshots visually reviewed. | `test-results/development-checks-replay-ui/result.json` and screenshots |
| R7 | Real packaged Electron + isolated actual Chrome: start text task with auto-test off, one fixture developer call, live checkout change, already-open page observes update, no dependency installation/browser-login/startup ceremony; explicitly opt into one targeted test, existing page preserved. | `test-results/quick-flow-0.3.16-packaged-ui/result.json` |
| R8 | Lint, typecheck/production build and real i18n scan pass (703 calls, 632 translated keys, no untranslated English). Entire final-source Jest run: **32 suites passed; 360 tests passed; 2 existing platform-conditional skips; 362 total**, 554.936 seconds. No source edits during or after this run. | `test-results/development-checks-replay-full-frozen.json` |
| R9 | Standard portable build, ASAR/executable integrity/ZIP content match source; normal local replacement, no force kill; desktop/start-menu shortcuts updated and new client responding. | `test-results/local-0.3.16-package-source.json`, `activation.json` |

Existing platform skips are POSIX SIGTERM escalation and macOS ditto extraction/rollback; no new required skip/only or assertion weakening was introduced.

## First failures and retests retained

- `test-results/development-checks-replay-first-failure.json`: both real report patterns fail the original comparator. Same cases pass after fixed independent comparison.
- `test-results/development-checks-replay-service.json`: first integration execution hit fixture polling timeouts; an old delivery-only case subsequently passed without product change. Added real tool integration uses a documented 60s per-stage polling budget and 120s case bound, matching bounded Git preparation plus 30s ESLint rather than 15s synthetic-provider polling. Original assertions remain. Final frozen full run passed all service cases (411.941s suite). No original timeout evidence was erased.
- `test-results/development-checks-replay-ui/packaged-first-failure.json`: restarted smoke package intentionally reset its disposable project path via existing `STUDIO_SMOKE` safety hook. All preceding recovery cases passed, but the next missing-tool case stopped earlier at environment validation. Test harness now asserts that safety hook is active and restores only its disposable path through the public settings API, as the pre-existing quick-flow harness does. Original incomplete expectation retained; no product source change; complete packaged rerun passes.
- Quick-flow runner initially lacked `playwright/test` on its local resolution path; resolved using the read-only bundled dependency location, not an installation or product dependency/config change. Both packaged journeys passed after setup.

## Package and user-data preservation

- Activated executable: `release/build-0.3.16-local-lint-replay-20261020/win-unpacked/TingYun Studio.exe`, version 0.3.16, PID 14508 at activation, responding.
- ASAR SHA256: `66d03b56ebf657e7ba7cfd82e35cbb1f42f00afe84cd66fe5918782ef6dda4cb`.
- Executable SHA256: `20752e590fa235aa5ff066773ea9ae9538ebc997f15e9d6e6aa158b77b065219`; embedded ASAR integrity matches builder-generated headers.
- ZIP: `release/TingYun-Studio-0.3.16-Windows-x64-portable.zip`; SHA256 `be5f64653acb343cda94289606a7eb44e499a127d6cadc15dc6b33ab171bea7a`. Streamed ZIP app.asar matches the verified candidate.
- Backup: `C:/Users/tingyun/AppData/Roaming/TingYun Studio/updates/manual-backups/local-0.3.16-20261020-151247-9a35f7e1`.
- Post-start independent read-back: **all 14 task records exactly unchanged; settings exactly unchanged; encrypted credential bytes unchanged; zero active tasks**. Previous 0.3.15 executable and shortcuts backup retained. No relevant TingYun taskbar pin existed; unrelated Visual Studio Code pin untouched.
- Actual explore source/state was read-only during real replay. Its existing failed status remains as historical execution evidence. No automatic reimplementation, acceptance, merge, Git push or remote release occurred. The same task can explicitly use `重新执行开发检查` under 0.3.16.

## Cleanup and limitations

Owned UI/browser/server sessions closed; quick-flow temporary repository removed by its cleanup. Other uniquely named fixture inputs and proof files retained as isolated debugging evidence. No company browser/session, business repository, production group or external data was modified. Unrelated existing dirty documents/source were preserved.

Skill-driven changes: diagnose required captured-result reproduction before implementation; frontend-test required independent before/after oracles, new-error and missing-evidence guards, final source freeze, packaged verification and retained first failures. R3 human review remains pending; `test-results/development-checks-replay/gates/b2b-gates.json` correctly reports public-release REVIEW_REQUIRED, not blanket production readiness. Real macOS launch, real corporate notification delivery and real production GitLab writes were not tested. Browser acceptance of the explore business page is still a user action, not inferred from mocked-form assertions.
