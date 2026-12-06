# External Integrations

**Analysis Date:** 2026-10-12

## APIs & External Services

**AI Execution:**
- Local Codex CLI - Reads repositories, produces structured plans/results, modifies workspaces, and runs task-specific development or verification.
  - Client: argv-based child-process execution in `src/main/codex.ts`, `src/main/process.ts`, and `src/main/service.ts`.
  - Auth: the currently logged-in Codex account in canonical `CODEX_HOME`; the application does not store an API key.
  - Isolation: analysis uses `--sandbox read-only`; write stages use `--approve-for-me`; sessions are `--ephemeral` and ignore user configuration.
  - Contract: JSON Schema files and `--output-schema` produce validated structured results in per-run directories.

**Source Control:**
- Git repositories/remotes - Synchronization, remote-branch discovery, branch preparation, diff inspection, commit, and push.
  - Client: system Git CLI wrapped without a shell by `src/main/git.ts` and `src/main/process.ts`.
  - Auth: system Git/SSH credential helpers, HTTPS token, or username/password as configured per project.
  - Safety: configured repository URL is normalized and compared with local remotes; branch/commit snapshots are checked before later stages.

**Work Management:**
- ZenTao/禅道 - Loads accessible products, projects, assigned tasks, and assigned bugs; opens linked items in the system browser.
  - Client: native `fetch` and HTML/JSON compatibility parsing in `src/main/zentao.ts`.
  - Auth: username plus password stored via `src/main/vault.ts`; login cookies remain in memory for the catalog request sequence.
  - Mapping: local project IDs map to ZenTao product/project IDs through settings defined in `src/shared/contracts.ts`.
  - Boundary: status write-back is not implemented; the integration is read/link oriented.

**Operating System:**
- Desktop notifications - Electron `Notification` announces selected workflow milestones using `src/main/notifications.ts` and `src/main/index.ts`.
- System browser - Electron `shell.openExternal` opens project target URLs and ZenTao items from `src/main/index.ts` and `src/main/service.ts`.
- File dialogs - Electron `dialog` chooses project directories, imports evidence/designs, and exports task records in `src/main/index.ts`.

## Data Storage

**Databases:**
- Not applicable. There is no database server or ORM.

**File Storage:**
- Local filesystem only under Electron `userData`, coordinated by `src/main/store.ts` and `src/main/imports.ts`.
- `state.json` stores schema-versioned settings and tasks using atomic temporary-file replacement.
- `credentials.json` contains only OS-encrypted ciphertext managed by `src/main/vault.ts`.
- `assets/` stores imported designs, screenshots, logs, and extracted safe archive contents.
- `runs/<task-id>/<run-id>/` stores generated schema and sanitized Agent output files.
- `repository-sync.json` records repository synchronization metadata used by the main service.

**Caching:**
- No network cache service.
- Repository synchronization promises are deduplicated in memory in `src/main/service.ts`.
- Task logs are capped at 2,000 entries and run history at 50 records by `src/main/store.ts` and `src/main/service.ts`.

## Authentication & Identity

**Auth Provider:**
- Custom local credential delegation.
  - Codex identity remains owned by the installed Codex CLI/account.
  - Git identity uses project auth settings and developer name/email from `src/shared/contracts.ts`.
  - ZenTao identity uses its login page and session cookies in `src/main/zentao.ts`.
  - Secret implementation uses Electron `safeStorage` in `src/main/vault.ts`; the renderer sees only `hasSecret` flags.

## Monitoring & Observability

**Error Tracking:**
- No external error-tracking service is detected.

**Logs:**
- Stage-scoped task logs are captured in `Task.logs` by `src/main/service.ts`, persisted through `src/main/store.ts`, rendered by `src/renderer/RunView.tsx`, and included in exported task JSON.
- Child stdout/stderr is streamed line-by-line with bounded buffers by `src/main/process.ts`.
- Errors and generated results are recursively redacted against stored secrets before persistence by `src/main/service.ts` and `src/main/validation.ts`.
- Test checks store command/log/screenshot/trace/DOM/coverage/manual evidence through contracts in `src/shared/contracts.ts`.

## CI/CD & Deployment

**Hosting:**
- GitHub Releases distribute portable Windows and macOS ZIP artifacts.
- The application is a local desktop client; no hosted backend is present.

**CI Pipeline:**
- GitHub Actions workflow `.github/workflows/desktop.yml` runs type checking, linting, tests, source scanning, native packaging, artifact upload, and tag-triggered release publication.
- Windows and macOS build on native GitHub-hosted runners.
- Tag builds require exactly three portable assets before publishing the draft release.

## Environment Configuration

**Required env vars:**
- None for normal installed-client operation; user-facing paths and credentials are configured in the desktop settings UI.
- `STUDIO_DEV_URL` is used only for the trusted local renderer development origin in `src/main/index.ts`.
- `STUDIO_TEST_DATA` and `STUDIO_SMOKE` isolate packaged smoke-test data in `src/main/index.ts`.
- `TYFLOW_DIR` and `TEST_SKILL_DIR` optionally override portable bundle sources in `scripts/pack-portable.cjs`.
- `CSC_IDENTITY_AUTO_DISCOVERY=false` is set in `.github/workflows/desktop.yml` for unsigned/ad-hoc portable builds.

**Secrets location:**
- OS-bound encrypted `credentials.json`, written only by `src/main/vault.ts`.
- Codex login credentials remain in the user's canonical Codex credential store and are not copied by the application.
- Git system credentials remain in the operating system or Git credential helper when system auth is selected.

## Webhooks & Callbacks

**Incoming:**
- None. The application exposes no HTTP API or webhook endpoint.

**Outgoing:**
- No webhook callbacks.
- Direct HTTP is limited to configured ZenTao requests in `src/main/zentao.ts` and local target readiness probes in `src/main/service.ts`.
- Imported design previews block network requests through an isolated Electron session in `src/main/index.ts`.

---

*Integration audit: 2026-10-12*
