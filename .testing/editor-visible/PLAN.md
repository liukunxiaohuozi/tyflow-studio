# Editor-visible development

Confirmed request: ordinary Studio tasks edit the configured project checkout so the editor's Git changes and existing dev-server hot reload see the changes. Isolated worktrees remain an explicit parallel-task choice, not a consequence of selecting standard assessment.

Ranked causes: (1) standard/design mode resets workspaceMode to isolated; (2) old recovered tasks retain a worktree; (3) completion has no safe apply-to-original action. The first two are confirmed at TaskEditor and the persisted Explore task; the third is confirmed in RunView/API.

Scope: current-checkout defaults without automatic branch switching; explicit isolated-task application after development checks, as unstaged files only. Keep task branch, execution snapshot, source HEAD/index, evidence and acceptance semantics intact. Never silently apply the user's Explore task or undo its revert. Application requires clean original checkout, matching Git common directory, safe regular file paths, expected base content, bounded scope and backup. Conflicts or unknown state refuse application. Queue reservation prevents competing Studio source tasks; repeated identical application is idempotent. No automatic Git commit/push or acceptance.

Risk R3 (local source writes). Tests: real Git fixtures exercising update/add/delete, CRLF and binary, branch/HEAD/index preservation, dirty/conflicting originals, aliases, unsafe paths/symlinks, changed task state, idempotency and queue exclusion. Renderer browser test covers defaults and apply success/error/loading. Run affected Jest suites, lint/type/build/i18n and packaged smoke. Preserve failures and exact results. Windows local validation is not macOS release certification; human review remains required before broad release.
