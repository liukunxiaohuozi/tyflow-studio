# Confirmed test-preparation workflow

Source: user request on 2026-10-15 to implement the discussed browser test flow, not to change the business requirement or waive failed cases.

- R1: Task-level test preparation drawer, 16px content padding, safe prefilled/editable URL and visible worktree identity.
- R2: Dedicated Chrome and Firefox contexts; manual login, no credential fields in Studio and no cookies/password export. The source binding is explicitly user-attested, not represented as machine verification.
- R3: Open the actual browser rather than relying solely on an HTTP probe. On deep-link 404 offer an explicit home-entry action; allow manual navigation to the application before login confirmation.
- R4: Confirm non-production use, exact worktree and allowed test data before agent interactions. Only approved origins, write consent, bounded declarative tools; no arbitrary JavaScript, credential access, deletion, publishing or deployment tools.
- R5: The production Codex subprocess receives an authenticated, per-task/per-stage MCP browser connection. No global Codex config mutation. Pause/abort/completion revokes access; scopes and log redaction are retained.
- R6: Required browser families come from the unchanged approved plan. Missing Firefox remains a prerequisite, with an explicit download/cancel/retry path into the current user's cache. Chrome cannot satisfy Firefox cases.
- R7: Preparation failures occur before expensive engineering/Agent checks. Original task and valid checkpoints remain reusable; no business task starts without the user's Continue action.
- R8: Passed browser cases must reference actual registered machine assertions with matching case, browser, source, plan and file hash. Screenshots/navigation/login/HTTP 200 alone cannot pass. False assertions cannot be overwritten by model prose; failed evidence is retained.

Excluded: original-project automatic merge, code-change visibility backlog, production testing, automatic login, importing everyday browser profiles, arbitrary shell/JS browser tools, deleting test data without explicit authority, and implicit test waivers. Test cleanup/restoration remains required by the approved plan; missing safe cleanup stays incomplete.

Verification layers: deterministic policy/MCP tests, service preparation/retry integration, real Chrome/Firefox local fixture browser execution, real Electron drawer/IPC tests, production build/i18n and packaged startup/runtime checks. Browser fixture outcomes do not prove RUM business behavior. Formal security/human review is a separate release gate.
