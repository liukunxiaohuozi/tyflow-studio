# Follow Codex lifecycle (0.3.19 local candidate)

Scope: retire both Studio Agent deadlines; preserve manual cancellation, Codex terminal failures, structured-output and code/evidence gates. Do not change non-Agent command budgets, sandbox permissions, task source, acceptance or remote publication.

Observed causes: agent.ts still forwards a 30-minute total deadline; process.ts always installs a fallback deadline; settings retain the total-limit control; a recoverable error event sticks even after turn.completed.

Regression boundary: provider options and persisted migration; real subprocess delayed completion/cancellation; successful recovery versus terminal failure; actual Electron settings and task flow using isolated deterministic fixtures.

Risk: R2 execution timing/configuration change. Freeze source, run typecheck/lint/i18n scan and focused regressions, build versioned package, verify packaged sources and actual Electron IPC/UI. No production tasks replayed. No broad release-ready claim from scoped tests.

Official contract reviewed: https://learn.chatgpt.com/docs/non-interactive-mode (JSONL error, turn.failed, turn.completed, output-last-message). A transient error is only cleared by a later completion; an explicit turn.failed is never cleared by a result file or exit code zero.
