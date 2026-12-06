# explore execution recovery — 2026-10-20

## Confirmed failure and minimized feedback loop

Latest original run: 11:20:58–11:27:36 Asia/Shanghai, task `ac01ddc6-d45a-489c-a3e1-5328305a1744`, development checkpoint. Studio's durable logs report local reads and even Get-Location/cmd failing to return; the process ended with IDLE_TIMEOUT. No direct connection-loss signature occurred in this run. Separate enterprise WeChat delivery warning did not cause the development failure.

The native Codex sandbox log independently records every attempted command reaching sandbox setup and stopping at `granting write ACE to D:\C-Drive-Offload\Desktop\project\explore`. CLI is 0.163.0-alpha.10.2. The PowerShell snapshot warning does not establish the cause.

Offline probes use the actual installed CLI and a native elevated sandbox with network disabled. No model or business test is called by these probes. Only the standalone child's inherited Desktop package identity is removed, as production already does. No full-access or unelevated fallback is used.

| Probe | Result |
| --- | --- |
| Original checkout, read-only, cmd cd | Passed, 892 ms |
| Small disposable checkout, workspace-write, same command | Passed, 799 ms |
| Original checkout, workspace-write | No output, stopped after 25 seconds |
| Canonical D: checkout, same writable permissions | Same stall, stopped after 25 seconds |
| Separate writable setup attempt, original checkout | Still stalled; bounded attempt stopped after approximately 135 seconds including termination |
| New isolated worktree, same writable permissions | Passed, 1062 ms |

These comparisons locate the failure in original-directory writable sandbox preparation, independently of model networking, project branch selection and shell choice. Exact low-level ACL/filesystem cause is not established. Original node_modules has 2522 .pnpm entries; this is an observed size clue, not proof of causation. Standard native sandbox setup may manage its normal ACLs; no manual blanket ACL command, global Codex config, proxy change, dependency deletion or security bypass was performed.

## User-authorized recovery

The user explicitly chose to move this task into an isolated worktree. The original checkout was verified clean at its frozen commit `1aa85ccff034f1a6663e1fe780cb4cbd8426b59e`, branch `test/v2.5.0`, before transfer. Its environment fingerprints matched the original baseline.

- Worktree: `%APPDATA%\TingYun Studio\workspaces\ac01ddc6-d45a-489c-a3e1-5328305a1744`
- Branch: `codex/explore-recovery-ac01ddc6`
- Task ID, original requirement, plan, screenshots and three failed run records retained.
- User ignored local runtime configuration carried by the existing production `prepareWorkspace` implementation, content hashes verified without printing secrets.
- Studio gracefully closed with no active tasks; state and encrypted credentials backed up before mutation. See `migration.json` for exact backup path.
- Migration used production Store, WorkflowEngine and EvidenceStore. Old workspace/Agent/dependent checkpoints invalidated; a real command-proof recovery checkpoint recorded. No old result relabelled successful.
- All 14 task IDs, other task records, settings and encrypted credentials preserved.
- The real packaged 0.3.14 client was reopened; the public renderer taskAction API issued one authorized retry at 11:44:08. No fake Agent, replacement credentials or raw state.json text rewrite was used.
- One-session loopback DevTools connection used to invoke the public API; no startup shortcut or persistent debug setting changed. Diagnostic connection was disconnected after the call; client process remains running normally with that session-only port until its next exit.

At 11:47:02 dependency preparation completed (pnpm, 2m52.8s). At 11:47:17 the actual production Codex child successfully returned AGENTS.md and PROJECT_KNOWLEDGE.md; subsequent real git status, rg and source reads returned normally. At 11:47:34 the Agent identified explicit metric-clearing assignments in the detection-mode switch handler and announced its minimal patch. This verifies that the original command-read stall is no longer blocking this task. Actual business repair/check completion is not yet claimed. Automation remains disabled as originally configured. No Git commit, push, merge, task acceptance or business-server/browser startup is authorized or performed by the recovery scripts.

At approximately 11:48:33 the native filesystem helper also completed its preparation; independent `git diff --stat` in the isolated worktree confirmed an actual modification to `src/pages/Alarm/Policy/Edit/components/PolicyStandardConfig.tsx` (one insertion/four deletions). The resumed task is therefore beyond both initial source reading and the actual write step, not merely relabelled running. Its remaining checks and human acceptance are not implied by this recovery proof. The original checkout remains separate and has not been merged into.

## Evidence

`sandbox-offline-*.json`, `sandbox-isolated-workspace.json`, `prepared-workspace.json`, `migration.json`, `resume.json`. First invalid CLI invocation reports are retained but are not counted as reproductions. Helper scripts in this folder are task-specific recovery artifacts, not a shipped Studio feature or a general frozen-snapshot editing API.

## Follow-up: different failure after actual repair

At 11:49:08 the resumed Agent completed but reported a failed single-file ESLint check, causing DEVELOPMENT_CHECK_FAILED. This is not the earlier IDLE_TIMEOUT; real source reads/writes completed and git diff --check passed. Browser regression was explicitly unexecuted in accordance with the task's disabled automation setting.

Read-only differential verification used the installed project's ESLint API, same configuration and actual filePath, fix:false/cache:false. The frozen original content was supplied directly from git show to lintText, without checking out or overwriting any business file. Modified content was separately linted with the same API. Both produced exactly 17 errors/zero warnings. Rule, severity, message, node type, column and source-line multiset matched exactly, ignoring the three-line offset caused by removed lines. Business file hash was unchanged by the probe. See `eslint-before-after.json` and `compare-eslint.cjs`.

Conclusion: this failed check consists of pre-existing no-case-declarations diagnostics, not additional diagnostics introduced by this patch. Studio currently stops on any failed Agent check without distinguishing established baseline findings. This evidence does not establish browser acceptance, waive existing findings or authorize unrelated business cleanup, task acceptance or merge. No retry or source change was made during this follow-up diagnosis.
