# Browser test preparation — local 0.3.9 preview

## Scope and result

Implements the user's confirmed test-preparation workflow in `SPEC.md`, without changing the approved RUM requirements or waiving browser cases. The original task, its worktree, evidence and checkpoints were not executed or edited by these fixture verifications. No remote push or release was performed.

Functional checks below passed. This is a local internal preview, not a declaration that the user's RUM application passed its seven browser cases. Formal release/security review and macOS real-device testing remain outstanding. One Firefox action timeout was observed during concurrent heavy regression; two subsequent isolated full Chrome/Firefox runs passed. The initial failure is retained and is a FLAKY/OBSERVE item, not silently counted as a clean first-attempt pass.

## Delivered workflow

1. At the test stage, open **测试准备 / 手动登录** in the original task. Drawer content padding is 16px on all four sides.
2. Start the project from the task worktree shown in the drawer. Enter the resulting local/non-production URL, allowed application/data scope and restoration instructions. Confirm source identity yourself; Studio does not independently prove which checkout serves an arbitrary external URL.
3. Open the required dedicated Chrome and Firefox browsers. Everyday browser profiles are not imported. Log in manually in each browser; Studio has no password field and does not export cookies or storage.
4. If a direct deep link returns 404, use **从首页进入**, then navigate to the target page in the browser. Only confirm after the real target page is usable. A 404 probe is not treated as a failed business assertion.
5. Confirm non-production use, task source and permitted interactions. Cross-origin backend requests require explicitly allowed non-production origins. Natural-language application/data scope remains a user/Agent constraint, not a row-level authorization mechanism; use a restricted test account and disposable/restorable data.
6. Choose **开始/继续验证**. Preparation is checked before expensive engineering commands. Only pending/invalidated checkpoints run; the requirement and development stages are not repeated solely for browser preparation.
7. The test-only Codex subprocess receives a private, short-lived MCP connection to these exact browser contexts. Pause/abort/completion revokes access. Global Codex configuration is unchanged.
8. Cases need actual registered machine assertions, matching case, browser, approved plan, source and evidence hash. Screenshots, navigation, login confirmation and HTTP 200 alone do not pass a case. Firefox cannot be replaced by Chrome. Missing conditions stay incomplete; actual assertion failures stay failures.

## Evidence and coverage

| Layer | Outcome / evidence |
| --- | --- |
| Deterministic regression | `test-results/browser-flow-full.json`: 27 suites, 286 passed, 2 pre-existing platform skips, 0 failed. Final policy/MCP affected-suite rerun: 7 passed in `browser-flow-policy-final.json`. |
| Service recovery | `browser-flow-service-final.json` and `browser-flow-recovery-final.json` (5 passed): preparation blocks before engineering, same-task retry, no repeated analysis/development, scoped tool injection/release and ephemeral-secret redaction. Reopening/reconfirming a new browser session invalidates page evidence without rerunning valid source-only commands. |
| Real browsers | `browser-flow-real/result.json`: branded Chrome and actual Playwright Firefox, deep-link 404/home recovery, manual fixture login, source drift rejection, write consent, real save/read-back/request assertions, assertion-file tamper rejection, changed-plan rejection, cross-browser matrix enforcement, wrong-origin/destructive-control rejection, false-assertion precedence and pause revocation. |
| Real Codex CLI | `browser-flow-real/real-codex-result.json`: production Agent provider, real locally logged-in CLI, actual `studio_browser.browser_snapshot` call; 27.765 seconds. This is connectivity proof, not the business acceptance run. |
| Real Electron UI | `browser-preparation-ui/result.json` and final `browser-preparation-packaged-ui/result.json`: IPC, native dedicated Chrome, original-task continuation, 16px computed padding, registered assertion and zero page errors. The latter runs the actual 0.3.9 portable executable, not development Electron. Frozen fixture expected value was explicitly set to `Fixture saved: controlled`, not copied from observed output. |
| Visual review | `browser-preparation-ui/ready-desktop.png`: reviewed actual drawer screenshot, existing PreviewDrawer/AntD wrapper, scoped project theme/controls. |
| Prior artifact gate | `test-artifacts-ui/result.json`: rerun of the existing artifact/incomplete-test recovery regression, using an explicitly command-only fixture. No real browser case was reclassified or waived. |
| Machine gates | Typecheck, ESLint, production build passed. i18n scan: 701 calls, 629 translated keys, zero untranslated English. |
| Standards | `browser-flow-standards.json` freezes applicable sources. `browser-flow-audit.json` has zero hard violations; candidate-only INCOMPLETE output retains raw heuristic review findings. I18n candidates use multiline I18nT calls and passed the real locale scan; the Drawer candidate is the existing project wrapper requested by the user. Older unrelated video/style candidates are not silently cleared. |

## Negative controls and retained failures

- Tampered registered assertion, changed approved plan, missing Firefox proof, wrong origin, deletion control, absent write consent, login page, source drift, revoked authorization and false assertions were deliberately rejected. They are required negative controls, not business failures.
- First Codex connectivity fixture lacked a Git repository and correctly failed trust checks. The disposable fixture now has a Git repository; no trust check, sandbox or execution policy was disabled.
- A Firefox click timed out once at 8 seconds while the full test suite ran concurrently. Subsequent standalone Chrome/Firefox executions passed, including browser-matrix enforcement. Cause is not conclusively isolated; retain `browser-flow-real/failure-*.json`. The verifier was corrected so an optional Firefox failure can never leave `passed: true` in the final report.
- The prior-artifact UI fixture reached its assertions but timed out capturing the animated background page twice. It now explicitly brings the fixture page forward and disables animations for the screenshot; the full fixture passed afterwards. Failure JSON is retained, rather than counting those attempts as passes.
- Packaged smoke intentionally rewrites fixture project paths to an unconfigured placeholder. The first packaged UI run correctly stopped at that placeholder. The verifier now configures only its disposable repository through settings IPC before starting; the final packaged flow passed. No production smoke safeguard was removed.
- Raw assertion evidence is retained under `browser-flow-real/artifacts/`; temporary fixture servers, contexts and owned temp directories are closed/removed in finally blocks. Actual user worktrees and ordinary browsers are untouched.

## Boundaries and next action

- These controls reduce accidental tool misuse; browser-origin/method/locator controls are not a complete browser-network security sandbox or semantic proof of test/data scope. Use restricted non-production accounts and data. No production safety claim is made.
- Only narrowly declarative tools are exposed; no arbitrary evaluate/shell, cookie export or profile import tool is supplied to the test Agent.
- Manual login confirmation is session-local. Browser closure, source changes or Studio restart can require reopening/reconfirmation. URL/scope/origins may persist; readiness, passwords, cookies and stage bearer tokens do not.
- If approved tests require deleting generated data and safe cleanup cannot be completed, the result remains incomplete; this implementation does not authorize destructive cleanup.
- No original-project merge/change-visibility feature is included. That remains the separately agreed later modification.
- Next business action is manual: prepare the original task's correct worktree URL, log in and confirm the required browsers, then continue. Do not infer that its old blocked T1–T7 cases passed from these Studio fixture results.

Implementation followed frontend-developer-skill, frontend-test and tingyun-interaction-skill: reuse the existing drawer, keep the frozen case oracle, separate environment prerequisites from business failures, and preserve actual evidence. Codex MCP and browser APIs were checked against official documentation: https://learn.chatgpt.com/docs/extend/mcp, https://learn.chatgpt.com/docs/config-file/config-reference, https://playwright.dev/docs/browsers, https://playwright.dev/docs/auth.

## Packaged delivery

- Final executable: `release/build-0.3.9-local-browser-flow-final-20261015/win-unpacked/TingYun Studio.exe`. An earlier 0.3.9 build is retained but is not the desktop target.
- ZIP: `release/TingYun-Studio-0.3.9-Windows-x64-portable.zip`, 192919818 bytes, SHA256 `1c81e979f0396ff44ac2cb4ae63088fe3bb3d868314d0aa3d94706546464c61d`.
- Native packaged startup passed: visible, non-minimized main window and bootstrap from the final app.asar. Evidence: `D:/UserData/tingyun/Temp/tyflow-visible-smoke-2134024f-fbdc-4a77-bf14-e85ad43e7fb7/smoke.json`.
- Packaged Playwright CLI exists physically in `app.asar.unpacked` and returned version 1.62.1. Final packaged Electron browser-preparation/save/assertion flow passed, proving the packaged core is loadable. Firefox execution is proven by the production-provider real-browser fixture; macOS packaged execution is not claimed.
- `test-results/portable-update.json`: actual final ZIP streamed, hash/platform/ZIP checked, extracted natively, version and bundled skills checked, side-by-side activation/rollback and user-data preservation verified against a fixture network.
- Before local switching, all 9 tasks were inactive (draft/failed/stopped); no task was paused or force-killed. Old client closed normally. Desktop shortcut now targets the final 0.3.9 executable; PID 22328 was responding with a visible main window.
- Windows Computer Use accessibility refresh confirmed the actual desktop renderer path and displayed `v0.3.9`. One native screenshot-helper capture timed out; refreshed text inspection succeeded. No user authentication or business-task input was automated.
- Backup: `C:/Users/tingyun/AppData/Roaming/TingYun Studio/updates/manual-backups/local-0.3.9-20261015-183536`, including state, encrypted credentials, notification receipts, repository-sync metadata and previous shortcut. All 9 task IDs preserved, credential bytes unchanged, old executable retained. Original business task was not automatically retried.
- No Git commit, push, tag, GitHub release or macOS distribution was performed by this request.
