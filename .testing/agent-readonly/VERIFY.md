# Studio read-only assessment recovery — 0.3.7

## Scope and confirmed behavior

User-authorized fix and local Windows client update only. No remote publication, automatic business-task execution, system ACL/proxy changes, credential copy, rule bypass or unrestricted sandbox fallback.

Confirmed defect: the real native Codex child rejected Get-Content and git ls-tree before execution. The same failure occurred in a disposable Git repository, proving it was independent of business source or branch selection. A schema-valid blocked plan incorrectly appeared assessment-ready and its passed Agent checkpoint could be reused after environment repair.

Independent invariants: evaluation may read the selected tree but must not write it; only a source-aware approved plan permits development. Repaired tasks retain identity, request and history, and must not silently begin development. Execution-policy denials must not be reported as completed source assessment. Existing managed and explicit deny rules remain effective.

## Fix and review

- Explicit read-only non-interactive execution policy. On Windows, explicitly select the elevated native sandbox backend because --ignore-user-config otherwise discards its user configuration. No auto-fallback to unelevated/full-access; setup failures remain blocking. CLI documentation confirms elevated is a backend name; child commands are not granted administrator rights.
- Drop CODEX_WINDOWS_SANDBOX_PACKAGE_FAMILY only from the standalone Codex child. Studio is not the signed Codex Desktop package and must not inherit its package identity. This removed the reproduced helper_sandbox_lock_failed error without changing folder ACLs. Parent environment and canonical CODEX_HOME/auth sharing remain intact.
- Actual failed command events and router policy/sandbox errors produce environment / AGENT_READ_BLOCKED, stop at analysis:agent and supply same-task recovery guidance. Narrative claims alone do not trigger this detector. Network/cancellation/timeout errors retain their separate handling.
- Old ready plans containing blockers show an explicit blocked heading and a no-new-information reassessment button. Blocked plan results are not reused on reassessment. The existing development gate remains closed until blockers are resolved and the user confirms.
- Basic CLI checks explicitly state that login/model/source-read capabilities are not yet verified; no hidden model call/token cost is added to routine detection.

## Evidence and limits

- test-results/agent-readonly-before.json: real Electron/production-provider read and git commands both rejected by policy.
- test-results/agent-readonly-explicit-approval-only.json: approval setting alone did not repair the missing Windows sandbox backend.
- test-results/agent-readonly-command-proof.json: after backend and child environment correction, actual file read and git-tree output succeeded; probe initially compared shell CRLF literally. The harness now normalizes surrounding shell whitespace only, against a fresh unpredictable file token not disclosed to the model.
- test-results/agent-readonly-real.json: real Electron + production provider + installed Codex 0.162.0-alpha.17.2 returned actual file token/tree name. Native read-only write attempt independently failed with access denied and no sentinel file. One subsequent diagnostic request hit NETWORK_LOST; network availability is not claimed fixed or guaranteed by this source-access change.
- test-results/agent-readonly-contract-before.json: production-boundary regression failed before explicit invocation settings.
- test-results/agent-readonly-focused.json: seven targeted cases passed (53 deselected, not full coverage).
- test-results/agent-readonly-ui/result.json: real Electron/IPC + controlled CLI, policy rejection → same-task retry → blocked-plan reassessment → ready. Three analysis calls, no development snapshot, clean Git, no page errors. This proves UI recovery, not real-provider compatibility; the independent live probe supplies that evidence.
- TypeScript, ESLint, production build, i18n scan passed (659 calls, 590 translated keys, zero untranslated English). Existing Electron/React/Jest/I18nT conventions take precedence over company Umi business-app directory conventions.

Final full-suite, artifact identity and local activation results are appended after completion. Risk R3 (Agent execution boundary). Self-review completed for isolation, environment precedence, approval preservation, actual denial classification, checkpoint reuse and no auto-development. Human review and macOS real-device acceptance remain pending: local repair evidence is not blanket production release approval or completion of the business requirement.

## Final Windows verification and activation

- Full regression: 24 suites passed, 255 tests passed / two platform-conditional skipped / 257 total; 366.357 seconds. test-results/agent-readonly-full.json. No production source changes during this final run.
- Production source hashes: agent-execution.ts 0F381CFDC78A7EC84CB4643129FB3A1BD99E93E013E41411A639A7AFE5F940D4; providers/agent.ts DAF428AFAD8DB0E236F980E4720E87D5DDA4661AED325BE7B95467760A93125E; service.ts 39841F48A1591E1FC1155D616F6BEF7F3818FFDD85E8AAD6ECE1D955B05B9EC7; TaskEditor.tsx BCD8D9CCC20A14259B1D0ABEC15FBC2AA75171B382F6D0F45F391AE08903328F.
- Windows portable ZIP: release/TingYun-Studio-0.3.7-Windows-x64-portable.zip, 175176707 bytes, SHA-256 68df6eb556f25b9eea51225cc948435d2fa5fad4dbdd0d0024e84460a5bb3668. Stream/hash/ZIP/native extraction/version/side-by-side/rollback/user-data tests passed; test-results/portable-update.json. Previous 0.3.6 artifact test report retained separately.
- Actual packaged smoke: ready/bootstrapServed/visible true, minimized false. D:/UserData/tingyun/Temp/tyflow-visible-smoke-320e7416-d484-43a0-8d6d-03eb77bb2b0c.
- Activation at 2026-10-15 14:17 UTC+8: verified no queued/running tasks; backed up state, encrypted credentials, notification journal and shortcut under userData/updates/manual-backups/local-0.3.7-20261015-141749; gracefully closed 0.3.6; pointed desktop shortcut at release/build-0.3.7-local-readonly-recovery-20261015/win-unpacked/TingYun Studio.exe and launched it. Process 32088 had a responsive main window. All nine task IDs and credential ciphertext hash unchanged. Previous client retained. No business-task rerun or remote commit/push/tag/release performed.
- Standards snapshot/audit saved as test-results/agent-readonly-standards.json and agent-readonly-audit.json. Heuristic token candidates in unrelated untracked third-party ffmpeg documentation are not findings against this change; no CSS/token changes were made. Scoped self-review found no confirmed blocker. Formal cross-platform release remains REVIEW_REQUIRED pending human review and macOS device evidence.

Official semantics consulted: https://learn.chatgpt.com/docs/windows/windows-sandbox and https://learn.chatgpt.com/docs/agent-approvals-security . Applicable baseline: web-skills/tyflow/baseline/观云 知识库/knowledge-base-entry.md and engineering/quality-and-delivery.md; frontend-test change/integration evidence and B-01/B-02/B-03/B-07/B-08/B-12 principles.
