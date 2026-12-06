# 0.3.16 real-result recovery regression

Confirmed defect: 0.3.15 only independently reconciles an ESLint failure if an Agent command exactly matches a CLI pattern. Actual explore runs at 2026-10-20 14:41/14:43 reported an inline lintText comparison or no command evidence; both remained blocked despite focused regression passing.

Expected behavior (user requirement and confirmed defect, not current UI): independent current/frozen-baseline lint checks must not depend on Agent command wording. Preserve raw reported checks. Compare every changed supported source file; only comparable unchanged narrow historical quality debt may become advisory. Newly introduced, replaced, fatal and unsupported correctness/security diagnostics remain blocking. Missing tools/config/baseline is verification incomplete, not automatically successful or a fabricated code failure. Focused behavioral proof remains required. No auto-accept, merge, push, requirement reassessment or source edits during checks-only recovery.

Ranked hypotheses and probes:
1. Result-format coupling: replay the two captured actual checks through real installed ESLint at the production reconciliation boundary; standard-command control succeeds while actual descriptions fail before fix.
2. Tool/config subprocess failure: execute the fixed production comparator against the real explore workspace in an isolated evidence directory; retain actual before/after fingerprints and hashes, never alter business source/state.
3. New diagnostics or incomplete scope: fixed fixtures introduce same-count replacement/new second-file errors, missing baseline/tools, source/config changes, cancellation, clean current result and forged metadata. All must retain correct blocking/incomplete behavior.

Scope: comparator and proof validity; provider/service regression tests; packaged Electron UI recovery and persistence/read-back; final frozen full Jest/type/lint/scan/build; normal versioned packaging and local idle-only activation with task/config/credentials backup. No remote release. No paid signatures or Mac compatibility claims.

Risk R3 quality/workflow boundary; existing React/Electron/Jest/i18n conventions; TYF-CODE/I18N/EVIDENCE and B-02/B-07/B-12. Human review remains an explicit release limitation. Source/package identity and all required results must be frozen together; final tests cannot be reused after dependent source changes.
