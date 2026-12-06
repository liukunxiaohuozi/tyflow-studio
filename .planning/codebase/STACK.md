# Technology Stack

**Analysis Date:** 2026-10-12

## Languages

**Primary:**
- TypeScript 5.7 - Electron main process, preload bridge, React renderer, shared contracts, and Jest tests under `src/` and `tests/`.
- TSX/React JSX - Desktop UI views and components under `src/renderer/`.

**Secondary:**
- JavaScript/CommonJS - Build, packaging, scanning, and demo-generation scripts under `scripts/`.
- CSS - Application layout, theming, and component styles in `src/renderer/styles.css`.
- JSON - Localization catalogs in `src/locales/`, persisted application state, test schemas, and bundled workflow metadata.
- PowerShell/Python - Windows smoke checks and media/document generation in `scripts/` and `docs/`.

## Runtime

**Environment:**
- Node.js >=22.12.0; production main/preload bundles target Node 22 through `scripts/build.cjs`.
- Electron 44.4.1 provides the cross-platform desktop runtime.
- Chromium renderer hosts React without direct Node.js access.

**Package Manager:**
- npm, using scripts declared in `package.json`.
- Lockfile: present at `package-lock.json`; use `npm ci` for reproducible installs and CI.

## Frameworks

**Core:**
- Electron 44.4.1 - Desktop window lifecycle, IPC, safeStorage, notifications, dialogs, isolated previews, and system browser integration in `src/main/index.ts`.
- React 19.3.0 / React DOM 19.3.0 - Renderer UI in `src/renderer/`.
- Zod 3.24.x - Runtime validation of IPC payloads, settings, task input, Agent results, and test contracts in `src/main/index.ts`, `src/main/validation.ts`, and `src/main/service.ts`.

**Testing:**
- Jest 29.7.0 - Unit and service-level integration tests under `tests/`, configured by `jest.config.cjs`.
- ts-jest 29.2.x - TypeScript transformation for Jest.

**Build/Dev:**
- Vite 6.4.3 with `@vitejs/plugin-react` - Renderer dev server and production bundle through `vite.config.ts`.
- esbuild 0.25.x - Bundles Electron main and preload entry points via `scripts/build.cjs`.
- TypeScript compiler 5.7.x - Strict type checking from `tsconfig.json`.
- ESLint 9.x with typescript-eslint 8.x - Static analysis from `eslint.config.mjs`.
- Prettier 3.9.x - Formatting checks invoked by product workflows and project commands.
- electron-builder 26.15.3 - Windows NSIS and macOS DMG/ZIP packaging from `package.json`.

## Key Dependencies

**Critical:**
- `lucide-react` 0.468.x - UI icons across `src/renderer/`.
- `yauzl` 3.2.x - Defensive ZIP inspection and extraction in `src/main/imports.ts`.
- `zod` 3.24.x - Trust-boundary validation; keep all new IPC and Agent data validated before use.

**Infrastructure:**
- Local Codex CLI - AI assessment, development, repair, and verification execution selected by `src/main/codex.ts` and invoked by `src/main/service.ts`.
- Local Git CLI - Repository inspection, synchronization, branch preparation, commits, and pushes in `src/main/git.ts`.
- Bundled Tyflow and frontend-test assets - Portable workflow knowledge under `portable-bundle/tyflow/` and `portable-bundle/skills/frontend-test/`, resolved by `src/main/bundle.ts`.

## Configuration

**Environment:**
- Persistent user settings are stored through `src/main/store.ts` in Electron `userData/state.json`.
- Credentials are stored separately as OS-encrypted values through `src/main/vault.ts`; never place credentials in renderer state or source files.
- Optional build/runtime variables are consumed by scripts and main startup, including `TYFLOW_DIR`, `TEST_SKILL_DIR`, `STUDIO_DEV_URL`, `STUDIO_TEST_DATA`, and `STUDIO_SMOKE`.
- A `.env`-based configuration layer is not detected.

**Build:**
- `package.json` defines application metadata, scripts, packaging targets, artifact names, and runtime requirements.
- `vite.config.ts` builds the renderer to `dist/renderer` and binds development to `127.0.0.1:5178`.
- `scripts/build.cjs` builds `src/main/index.ts` and `src/main/preload.ts` to CommonJS bundles in `dist/main/`.
- `tsconfig.json`, `eslint.config.mjs`, and `jest.config.cjs` govern type checking, linting, and tests.
- `.github/workflows/desktop.yml` builds portable Windows and macOS artifacts and publishes tag releases.

## Platform Requirements

**Development:**
- Node.js >=22.12.0, npm, and Git.
- A compatible authenticated Codex CLI for real task execution.
- Project-specific Node/toolchain dependencies for managed frontend repositories.
- Use the native target OS for application packaging; Windows packages on Windows and macOS packages on macOS.

**Production:**
- Windows x64 and macOS arm64/x64 desktop targets.
- Local Git, Node.js, authenticated Codex CLI, Tyflow workflow, and frontend-test Skill remain required for the full AI-assisted workflow.
- macOS portable bundles use ad-hoc signing; formal external distribution requires Apple Developer signing and notarization.
- Windows installer/portable distribution is supported; formal enterprise rollout should add code signing.

---

*Stack analysis: 2026-10-12*
