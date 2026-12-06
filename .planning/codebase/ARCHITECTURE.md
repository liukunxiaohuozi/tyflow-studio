# Architecture

**Analysis Date:** 2026-10-12

## Pattern Overview

**Overall:** Secure local Electron orchestrator with a React presentation layer, typed IPC boundary, central workflow state machine, and adapter-style integrations for Codex, Git, ZenTao, assets, and the operating system.

**Key Characteristics:**
- Renderer isolation: `src/renderer/` has no direct Node access and communicates only through the typed bridge in `src/main/preload.ts`.
- Main-process ownership: filesystem, processes, Git, credentials, network calls, previews, notifications, and persistence remain in `src/main/`.
- Explicit staged workflow: tasks move through analysis, development, test, startup/review, and acceptance using statuses and actions from `src/shared/contracts.ts`.
- Evidence-first delivery: plans, requirement traceability, changed-file review, checks, test execution, snapshots, logs, and delivery commits remain attached to each task.
- Local-first operation: no application backend or database is required; Codex CLI and project toolchains execute on the developer machine.

## Layers

**Renderer Presentation Layer:**
- Purpose: Task intake, plan review, run monitoring, evidence display, project configuration, records, demo content, and user confirmations.
- Location: `src/renderer/`
- Contains: React views, shared UI components, localization access, theme helpers, CSS, and media assets.
- Depends on: `src/shared/contracts.ts` and the `window.studio` API exposed by preload.
- Used by: End users through the Electron BrowserWindow or limited Vite preview mode.

**Shared Contract Layer:**
- Purpose: Defines the stable data model and complete renderer-to-main API surface.
- Location: `src/shared/contracts.ts`
- Contains: Tasks, plans, requirements, test cases, evidence, repository metadata, settings, environment status, actions, and `StudioAPI`.
- Depends on: No runtime module.
- Used by: `src/main/`, `src/renderer/`, and tests.

**IPC/Security Boundary:**
- Purpose: Exposes narrowly scoped capabilities and validates sender, origin, argument shape, and returned errors.
- Location: `src/main/preload.ts`, `src/main/index.ts`
- Contains: `contextBridge` API, IPC channel binding, Zod parsing, window policies, preview sandboxing, dialogs, notifications, and lifecycle setup.
- Depends on: Electron, Zod, shared contracts, and main services.
- Used by: Renderer calls and main-process event delivery.

**Workflow Orchestration Layer:**
- Purpose: Owns the task state machine and coordinates repository, Agent, validation, test, startup, acceptance, and retry behavior.
- Location: `src/main/service.ts`, `src/main/validation.ts`, `src/main/notifications.ts`
- Contains: Action dispatch, stage execution, task snapshots, three gates, result schemas, supplement/retry handling, history recording, local server lifecycle, and milestone notifications.
- Depends on: Store, vault, assets, Codex resolver, Git adapter, process runner, and ZenTao adapter.
- Used by: IPC handlers in `src/main/index.ts`.

**Infrastructure Adapter Layer:**
- Purpose: Encapsulates privileged and external operations.
- Location: `src/main/git.ts`, `src/main/codex.ts`, `src/main/process.ts`, `src/main/zentao.ts`, `src/main/imports.ts`, `src/main/images.ts`, `src/main/bundle.ts`, `src/main/vault.ts`
- Contains: Shell-free process execution, CLI discovery, Git operations, ZenTao login/catalog parsing, safe ZIP import, image normalization, bundle path resolution, and OS encryption.
- Depends on: Node.js APIs, Electron APIs, `yauzl`, and external local executables/services.
- Used by: `StudioService` and main-process IPC/lifecycle code.

**Persistence Layer:**
- Purpose: Persists tasks/settings safely and restores interrupted work consistently.
- Location: `src/main/store.ts`
- Contains: Initial settings, schema-versioned state, atomic JSON writes, task CRUD, immutable snapshot enforcement, bounded logs, and interrupted-status recovery.
- Depends on: Node filesystem/path/OS APIs and shared contracts.
- Used by: `StudioService` and application bootstrap.

**Portable Workflow Assets:**
- Purpose: Supplies Tyflow process guidance, engineering baselines, project lessons, and automated frontend verification to machines without separate installations.
- Location: `portable-bundle/tyflow/`, `portable-bundle/skills/frontend-test/`
- Contains: Workflow/trust/security documents, design and engineering baselines, skills, schemas, reference guides, and verification scripts.
- Depends on: Resolved bundle paths from `src/main/bundle.ts`.
- Used by: Codex prompts assembled by `src/main/service.ts` and packaging in `scripts/pack-portable.cjs`.

## Data Flow

**Requirement/Design Development Flow:**

1. `src/renderer/TaskEditor.tsx` collects a design package, text requirement, attachments, target project, branch configuration, optional ZenTao item, and automatic-test preference.
2. `src/main/index.ts` validates the IPC call and `src/main/store.ts` persists the draft.
3. `src/main/service.ts` synchronizes repository metadata without replacing user work, resolves the exact target commit, and invokes Codex read-only to generate a structured plan and test cases.
4. Traceability checks connect requirement IDs to plan steps and test cases before the task reaches `ready`.
5. After user confirmation, Git prepares or checks out the selected branch; the service freezes the project, branch, plan, description, asset hashes, and base commit in `Task.snapshot`.
6. Codex executes the authorized development stage in workspace-write mode and returns structured checks.
7. The diff gate compares actual changed files with declared plan ranges and linked tests.
8. Automatic or manually triggered verification produces a versioned `TestRequest`/`TestExecution`, verifies evidence, and refuses stale result reuse when source or plan hashes differ.
9. The startup stage runs the configured project command only when necessary, waits for the configured local URL, and opens it for human review.
10. Human acceptance triggers a final repository/snapshot/diff check, creates a local commit, and pushes the selected development branch. It does not merge, deploy, or publish.

**Direct Bug Repair Flow:**

1. `src/renderer/TaskEditor.tsx` saves a Bug with reproduction details/evidence and invokes the `fix` action.
2. `src/main/service.ts` synchronizes the selected target, creates a minimal traceable Bug plan internally, prepares the branch, and calls Codex directly without a separate plan-approval checkpoint.
3. Required development checks and change-review gates run after modification.
4. The task enters `waiting-review` unless testing is explicitly forced; the developer chooses Studio startup or validates against an already running project.
5. During an active Bug repair, `src/renderer/RunView.tsx` can invoke `pause`; the main process aborts the child process while preserving source changes, snapshot, logs, and task context.
6. Supplement text/files are recorded separately and `retry` resumes the same stage with the additional evidence in the Codex prompt.

**State Management:**
- `Store` in `src/main/store.ts` is the authoritative persisted state; renderer state is a UI projection received through bootstrap and `studio:task` events.
- `StudioService` allows one active command pipeline at a time and publishes every meaningful transition.
- Snapshots freeze execution-sensitive configuration after development starts; only launch script/URL are mutable for startup retries.
- Active local servers are tracked in memory and stopped with the application.

## Key Abstractions

**Task:**
- Purpose: Aggregate root for requirement input, status, plan, evidence, checks, snapshots, runs, supplements, and delivery.
- Examples: `Task`, `TaskInput`, `TaskStatus`, and `TaskAction` in `src/shared/contracts.ts`.
- Pattern: Persisted state-machine entity with immutable execution snapshot and append-like evidence history.

**Plan and Traceability:**
- Purpose: Binds requirement items to plan steps and test cases before code changes are authorized.
- Examples: `Plan`, `RequirementItem`, `PlanStep`, and `TestCase` in `src/shared/contracts.ts`; validators in `src/main/validation.ts`.
- Pattern: Structured Agent output plus deterministic local gate validation.

**Execution Snapshot:**
- Purpose: Prevents silent drift between assessment, implementation, testing, and acceptance.
- Examples: `Task.snapshot` in `src/shared/contracts.ts`; creation and assertions in `src/main/service.ts`.
- Pattern: Frozen project/branch/plan/input/base-commit record checked at later transitions.

**Evidence and Checks:**
- Purpose: Separates claims from verifiable commands, logs, screenshots, DOM traces, coverage, and manual evidence.
- Examples: `Evidence`, `CheckResult`, `TestRequest`, `TestExecution`, and `ChangeReview` in `src/shared/contracts.ts`.
- Pattern: Versioned verification contract with source/plan hashes and explicit conclusions.

**StudioAPI:**
- Purpose: Defines the only renderer-accessible privileged interface.
- Examples: Interface in `src/shared/contracts.ts`, implementation in `src/main/preload.ts`, handlers in `src/main/index.ts`.
- Pattern: Typed façade over validated Electron IPC.

## Entry Points

**Electron Main:**
- Location: `src/main/index.ts`
- Triggers: `electron .` or a packaged application loads `dist/main/index.cjs` from `package.json`.
- Responsibilities: Configure data migration, construct windows/services, bind IPC, enforce sender and navigation rules, deliver notifications, and handle shutdown.

**Preload Bridge:**
- Location: `src/main/preload.ts`
- Triggers: Main BrowserWindow preload configuration.
- Responsibilities: Expose the narrow `window.studio` contract through `contextBridge`; never expose generic IPC or Node APIs.

**React Renderer:**
- Location: `src/renderer/main.tsx`
- Triggers: Vite-built `index.html` loaded by the main window.
- Responsibilities: Mount `src/renderer/App.tsx`, bootstrap UI state, route between workspace/editor/run/settings/records/demo views, and subscribe to task updates.

**Workflow Service:**
- Location: `src/main/service.ts`
- Triggers: Validated IPC actions from `src/main/index.ts`.
- Responsibilities: Run all task transitions and privileged orchestration.

**Build and Packaging:**
- Location: `scripts/build.cjs`, `scripts/pack-portable.cjs`, `.github/workflows/desktop.yml`
- Triggers: npm scripts and GitHub tag/manual workflow runs.
- Responsibilities: Bundle source, inject Tyflow/test assets, package native applications, smoke check artifacts, and publish verified releases.

## Error Handling

**Strategy:** Fail closed at trust and state boundaries, preserve user work, persist recoverable context, and show sanitized actionable errors.

**Patterns:**
- Parse all IPC inputs with Zod in `src/main/index.ts` and domain validation in `src/main/validation.ts`.
- Wrap IPC errors with secret redaction before returning them to the renderer.
- Spawn executable plus argv with `shell: false` in `src/main/process.ts`; terminate process trees on abort/timeout.
- Convert unfinished tasks to `stopped` on application restart in `src/main/store.ts`.
- Record each stage as passed/failed/stopped and retain checks/error in `Task.runs`.
- Preserve local commits after push failure so retry does not create duplicate commits in `src/main/git.ts` and `src/main/service.ts`.
- Support paused/failed-stage supplements and controlled retry without discarding existing changes.

## Cross-Cutting Concerns

**Logging:** Task-scoped, stage-tagged, bounded, persisted, secret-redacted logs from `src/main/service.ts`; renderer display/export in `src/renderer/RunView.tsx` and `src/main/index.ts`.

**Validation:** Zod schemas at IPC and Agent-result boundaries plus deterministic repository, traceability, evidence, and diff gates in `src/main/validation.ts` and `src/main/service.ts`.

**Authentication:** Delegated to local Codex login, Git/OS credentials, and ZenTao login; secrets use OS-bound Electron safeStorage in `src/main/vault.ts`.

---

*Architecture analysis: 2026-10-12*
