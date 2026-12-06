# Codebase Structure

**Analysis Date:** 2026-10-12

## Directory Layout

```text
tyflow-studio/
├── .github/workflows/       # Native desktop CI packaging and GitHub Release publication
├── .planning/codebase/      # Generated current-state codebase maps
├── build/                   # Application icon sources
├── docs/                    # Product specifications, flow notes, reviews, verification, and rendered reports
├── portable-bundle/         # Bundled Tyflow workflow and frontend-test skill shipped with portable apps
├── scripts/                 # Development, build, packaging, scanning, smoke-test, and demo-media tooling
├── src/
│   ├── locales/             # Chinese and English string catalogs
│   ├── main/                # Electron main process, orchestration, persistence, and privileged adapters
│   ├── renderer/            # React UI, styles, components, views, and media
│   └── shared/              # Cross-process TypeScript contracts
├── tests/                   # Jest unit/service/integration tests and fake Codex fixture
├── index.html               # Vite renderer HTML entry
├── package.json             # npm scripts, dependencies, Electron metadata, package targets
├── tsconfig.json            # Strict TypeScript configuration
├── vite.config.ts           # Renderer build/dev configuration
└── jest.config.cjs          # Jest and ts-jest configuration
```

## Directory Purposes

**`src/main/`:**
- Purpose: All privileged desktop behavior and business workflow orchestration.
- Contains: Electron lifecycle/IPC, state service, validation, Git/Codex/process adapters, file imports, credential vault, ZenTao integration, images, notifications, and portable-bundle resolution.
- Key files: `src/main/index.ts`, `src/main/service.ts`, `src/main/store.ts`, `src/main/validation.ts`, `src/main/git.ts`, `src/main/codex.ts`, `src/main/process.ts`.

**`src/renderer/`:**
- Purpose: User interface only; do not add filesystem, process, credential, Git, or network access here.
- Contains: Workspace shell, task intake, branch selection, run/review UI, settings, records, demo, components, styles, and bundled video assets.
- Key files: `src/renderer/App.tsx`, `src/renderer/TaskEditor.tsx`, `src/renderer/RunView.tsx`, `src/renderer/SettingsView.tsx`, `src/renderer/Records.tsx`, `src/renderer/styles.css`.

**`src/shared/`:**
- Purpose: Maintain the renderer/main data contract and preload API type.
- Contains: `src/shared/contracts.ts` only.
- Key files: `src/shared/contracts.ts`.

**`src/locales/`:**
- Purpose: Store full Chinese/English UI catalogs used by renderer localization helpers.
- Contains: `src/locales/zh-CN.json`, `src/locales/en-US.json`.
- Key files: Both locale files must remain key-compatible.

**`tests/`:**
- Purpose: Verify state transitions, validation, Git behavior, Codex selection, process safety, assets, storage, themes, releases, ZenTao, and service integration.
- Contains: `*.test.ts` suites plus `tests/fixtures/fake-codex.js`.
- Key files: `tests/service.test.ts`, `tests/core.test.ts`, `tests/git.test.ts`, `tests/imports.test.ts`, `tests/release-workflow.test.ts`.

**`portable-bundle/`:**
- Purpose: Supply standalone Tyflow and testing capabilities in packaged applications.
- Contains: Workflow rules, trust/security guidance, engineering/design baseline, project lessons, Agent skills, schemas, and scripts.
- Key files: `portable-bundle/tyflow/shared/WORKFLOW.md`, `portable-bundle/tyflow/shared/VERIFICATION.md`, `portable-bundle/skills/frontend-test/SKILL.md`.

**`scripts/`:**
- Purpose: Keep build/development/distribution operations outside runtime source.
- Contains: Vite/Electron dev coordination, esbuild bundling, portable packaging, static scanning, smoke checks, and demo media generation.
- Key files: `scripts/dev.cjs`, `scripts/build.cjs`, `scripts/pack-portable.cjs`, `scripts/scan.cjs`, `scripts/smoke-windows.ps1`.

**`docs/`:**
- Purpose: Hold product/design/flow/verification documentation and generated management artifacts.
- Contains: Markdown specifications and reviews plus PDF/image outputs.
- Key files: `docs/SPEC.md`, `docs/PLAN.md`, `docs/ARCHITECTURE.md`, `docs/VERIFY.md`, `docs/TEST_CASES.md`, `docs/FLOW_0.2.0.md`.

## Key File Locations

**Entry Points:**
- `src/main/index.ts`: Electron application entry, IPC binding, windows, security policy, and lifecycle.
- `src/main/preload.ts`: Context-isolated bridge implementing `StudioAPI`.
- `src/renderer/main.tsx`: React renderer mount.
- `src/renderer/App.tsx`: Application shell and renderer-level view routing/state.
- `index.html`: Vite HTML entry.

**Configuration:**
- `package.json`: Runtime/build scripts, dependencies, packaging metadata, and platform artifact names.
- `tsconfig.json`: Strict compiler settings shared by source and tests.
- `vite.config.ts`: Renderer output and local dev server.
- `eslint.config.mjs`: Lint rules.
- `jest.config.cjs`: Test runner configuration.
- `.github/workflows/desktop.yml`: Windows/macOS build and release pipeline.

**Core Logic:**
- `src/main/service.ts`: Task state machine and orchestration.
- `src/main/validation.ts`: Settings/task/result validation and workflow gates.
- `src/main/store.ts`: Atomic local persistence and task lifecycle invariants.
- `src/main/git.ts`: Repository synchronization, branch preparation, diff, commit, and push.
- `src/main/codex.ts`: Compatible Codex CLI discovery and capability checks.
- `src/main/process.ts`: Safe child-process execution, PATH construction, timeout, and process-tree termination.
- `src/main/imports.ts`: Imported design/evidence storage and secure archive extraction.
- `src/main/zentao.ts`: ZenTao authentication and catalog ingestion.
- `src/main/vault.ts`: OS-encrypted secret storage.

**Testing:**
- `tests/service.test.ts`: End-to-end service state transitions using a fake Codex executable.
- `tests/core.test.ts`: State/action and validation rules.
- `tests/git.test.ts`, `tests/git-remote.test.ts`: Git repository/remote semantics.
- `tests/process.test.ts`, `tests/codex.test.ts`: Executable resolution, environment, and CLI compatibility.
- `tests/imports.test.ts`, `tests/schema.test.ts`, `tests/vault.test.ts`, `tests/zentao.test.ts`: Boundary adapters and data safety.

## Naming Conventions

**Files:**
- React views/components use PascalCase: `TaskEditor.tsx`, `RunView.tsx`, `BranchSelection.tsx`.
- Main-process modules use lowercase capability names: `service.ts`, `git.ts`, `codex.ts`, `zentao.ts`.
- Tests mirror capabilities using `*.test.ts`: `service.test.ts`, `git.test.ts`.
- Documentation uses uppercase semantic filenames when authoritative: `SPEC.md`, `PLAN.md`, `VERIFY.md`.

**Directories:**
- Runtime layers use lowercase names: `src/main/`, `src/renderer/`, `src/shared/`.
- Portable skill directories match their tool identities: `portable-bundle/skills/frontend-test/`.
- Generated outputs are isolated from source: `dist/`, `release/`, `artifacts/`.

## Where to Add New Code

**New Workflow Feature:**
- Primary orchestration: `src/main/service.ts`.
- State/action/data contracts: `src/shared/contracts.ts`.
- Runtime validation and action eligibility: `src/main/validation.ts`.
- IPC capability: add a narrow typed method to `src/shared/contracts.ts`, implementation to `src/main/preload.ts`, and validated handler to `src/main/index.ts`.
- Renderer UX: the closest view under `src/renderer/`, usually `TaskEditor.tsx`, `RunView.tsx`, or `SettingsView.tsx`.
- Tests: `tests/service.test.ts` for transitions plus a capability-specific `tests/*.test.ts` suite.

**New Component/Module:**
- Reusable renderer component: `src/renderer/<PascalCase>.tsx`; global component styling belongs in `src/renderer/styles.css` unless a separate established stylesheet pattern is introduced consistently.
- Privileged/external adapter: `src/main/<capability>.ts`; keep it independent of React and call it from `StudioService` or `src/main/index.ts`.
- Shared type: `src/shared/contracts.ts`; avoid duplicating renderer/main shapes.

**Utilities:**
- Renderer-only display utilities: `src/renderer/components.tsx`, `src/renderer/theme.ts`, or a focused new renderer module.
- Process/CLI utilities: `src/main/process.ts`.
- Validation/redaction utilities: `src/main/validation.ts`.
- Build-only helpers: `scripts/` rather than runtime source.

**New Integration:**
- Credentials: store through `src/main/vault.ts` and expose only boolean presence to the renderer.
- Network/client implementation: focused adapter in `src/main/`; do not fetch from `src/renderer/`.
- Settings: extend `Settings`/`SettingsInput` in `src/shared/contracts.ts`, validation in `src/main/validation.ts`, defaults/migration in `src/main/store.ts`, and UI in `src/renderer/SettingsView.tsx`.

**New Test/Verification Provider:**
- Provider contract: `TestRequest`/`TestExecution` in `src/shared/contracts.ts`.
- Orchestration and evidence gates: `src/main/service.ts` and `src/main/validation.ts`.
- Portable implementation/reference: `portable-bundle/skills/<provider>/`.
- Coverage: `tests/service.test.ts`, `tests/schema.test.ts`, and focused provider tests.

## Special Directories

**`dist/`:**
- Purpose: Built renderer and bundled Electron main/preload output.
- Generated: Yes.
- Committed: No; build output should be regenerated from source.

**`release/`:**
- Purpose: electron-builder unpacked applications, installers, DMGs, and portable ZIP packages.
- Generated: Yes.
- Committed: No; GitHub Actions/release jobs publish selected artifacts.

**`portable-bundle/`:**
- Purpose: Source-controlled runtime bundle injected into portable applications.
- Generated: Partly synchronized by packaging seed commands, but treated as release input.
- Committed: Yes; CI explicitly requires its workflow and Skill entry files.

**Electron `userData`:**
- Purpose: Runtime state, credentials, imported assets, repository sync history, and Agent run outputs.
- Generated: Yes, outside the repository.
- Committed: No.

**`.planning/codebase/`:**
- Purpose: Current-state architecture maps consumed by planning and execution workflows.
- Generated: Yes.
- Committed: According to project planning policy; never place runtime secrets here.

**`docs/*-render*/` and `docs/*-final/`:**
- Purpose: Rendered PDF and page-image documentation artifacts.
- Generated: Yes.
- Committed: Present in the repository as product/report deliverables.

---

*Structure analysis: 2026-10-12*
