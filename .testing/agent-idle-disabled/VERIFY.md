# Remove Agent idle auto-stop — 0.3.18 local candidate

## Result and scope

The 115-file frozen source snapshot passes the scoped Windows change profile: 33 non-service Jest suites, 307 passed and 2 existing platform skips, plus 12 selected service scenarios passed. 319 distinct cases passed. The remaining 61 unrelated service cases were intentionally outside this delta's run; their last complete baseline was 0.3.17. This is not a claim of a new complete service-suite or macOS run.

`npm run lint`, `npm run typecheck`, `npm run build`, `npm run scan`, and changed-file `git diff --check` passed. I18n: 716 calls, 645 translated keys, no untranslated English. The source is unchanged from `source-final-snapshot.json`. All 10 built distribution files match ASAR, and the executable's embedded integrity matches the archive.

## Contract proved

- Agent invocation no longer installs an idle-kill timer, even with a missing legacy setting, persisted 180000 ms, or another positive legacy value. Old load/save/reopen configuration is normalized to zero. The separate configured total deadline is unchanged (30 minutes by default, including waiting).
- A 60-second idle notice remains. Calling the notice at exactly 180000 ms does not stop the process or report fake Agent activity. Studio's own notice log no longer advances the last actual Agent-output timestamp.
- A delayed real fixture child survives the former scaled idle window and completes with one development call, no retry. This is a scaled runtime regression and an exact provider-options assertion, not a claim of a live 180-second network outage test.
- Manual pause, stopping one parallel task, frozen-workspace resumption after a configured total timeout, missing login, real transport failure and explicit proxy environment still behave correctly. Actual failures are not hidden or promoted to successful completion.
- Packaged Electron/IPC verifies migration of an actual seeded 180-second setting, removal of the idle timeout input, visible waiting/no-auto-stop status, retained total limit of 30 minutes, normal completion, manual pause and no page errors. A manual pause may legitimately retain an interrupted/CANCELLED checkpoint, but its task is stopped, not execution-failed.
- No automatic retry, real business task execution, source application, acceptance, commit, push or remote release was performed.

## Evidence

- `test-results/agent-idle-disabled-red.json`: pre-fix real subprocess reproducibly failed with IDLE_TIMEOUT solely because it was quiet.
- `test-results/agent-idle-clock-red.json`: pre-fix Studio notice incorrectly advanced the last-output timestamp.
- `test-results/agent-idle-disabled-nonservice.json`: 307 passed, 2 platform skips; 704.656 s.
- `test-results/agent-idle-disabled-service-final.json`: 12 selected cases passed; 79.571 s.
- `test-results/agent-idle-disabled-packaged-ui/result.json`, `idle-disabled-settings.png`, `waiting-without-idle-deadline.png`.
- `test-results/local-0.3.18-package-source.json`.
- `test-results/agent-idle-disabled/results.json`, `execution-plan.json`, `standards-snapshot.json`, `code-review.json`, and `gates/b2b-gates.json`.

## Retained diagnostic failures

All first failures remain. The first new provider unit assertion omitted the logger's optional second `undefined` argument, although the correct waiting message was present; the assertion was corrected without changing its required message or idle policy. One service assertion inspected idle metadata after a later policy checkpoint legitimately replaced it; it now checks metadata while the Agent is actually executing and separately requires successful completion. The preserved red failures above are product regressions; these argument/lifecycle fixes are test mechanics.

Early UI harness attempts used a too-short observable window, treated a valid interrupted pause checkpoint as an execution failure, and hit the initial 30-second harness budget. The harness now selects the task before starting, explicitly controls a 12-second quiet fixture, requires stopped/not-failed semantics, retains last-state diagnostics and uses a 90-second environment budget. No business expectation, product timeout, required assertion or error guard was weakened. During those attempts the machine had about 3 GB free of about 48 GB RAM: an unrelated Explore Umi build used about 16 GB and its dev server about 7 GB. No user project processes were stopped. Final packaged UI passed on its first packaged attempt after the fixture corrections. The development harness failures remain timestamped in `test-results/agent-idle-disabled-ui/`.

## Artifact and activation

Candidate: `release/build-0.3.18-local-agent-idle-20261020/win-unpacked/TingYun Studio.exe`.

Portable ZIP: `release/TingYun-Studio-0.3.18-Windows-x64-portable.zip`, SHA256 `e1240b81eb0a89e97b9eb9c08f1bec9c01dbddc644f460fd5a28d16aafc702b3`.

ASAR SHA256 `0285ff959ed920caaceaf4d8927e3faf5382fef86f35e16f07a122dccd679461`; executable SHA256 `5b0e12e51e1ef10cd3a4bf23490c186f06dce17b4975d432235e3583ab66d9e5`.

After the user's separate 0.3.18 save/restart confirmation, activation completed at 2026-10-20 17:20:51 +08:00 (PID 41612, responding window). All 15 complete task records and encrypted credential bytes are preserved; settings match the backup except for the intended retired idle-stop value becoming zero. Desktop and Start Menu shortcuts point to 0.3.18. No active task was restarted. The prior executable remains available. Backup: `C:/Users/tingyun/AppData/Roaming/TingYun Studio/updates/manual-backups/local-0.3.18-20261020-172049-3e88fb7a`. See `activation.json`. Do not rerun the activation script against the already-running candidate.

After activation, use the original failed task's “直接重试”. Existing IDLE_TIMEOUT history is intentionally retained, not silently reclassified. This does not repair the network, Codex's own retry/exits or native Windows sandbox provisioning. A genuinely exited Agent still requires normal recovery. No broad release approval is implied for the earlier R3 copy-back feature; this report covers only the idle-policy delta.
