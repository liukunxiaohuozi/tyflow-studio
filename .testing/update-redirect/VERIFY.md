# 0.3.12 updater verification

Commit: `5dcaf4a908744570b42179c0909052e887bd1e84`.
Release run: https://github.com/liukunxiaohuozi/tyflow-studio/actions/runs/38875190326

## Local evidence

- Original runtime failure retained: `.codex_tmp/redirect-diagnostic.json` and `test-results/update-transport-electron-red.json`. Electron 44.4.1 `net.fetch` with manual redirects fails with `Redirect was cancelled`; the baseline does not claim a successful update check.
- New actual Electron fixture regression: `test-results/update-transport-electron.json`, passed. Two origins, multiple redirects, 2,097,520-byte ZIP with exact persisted bytes, per-origin token isolation, cookies omitted, HTTPS downgrade rejected, six-hop limit, equal-version current result, timeout and response cancellation with I/O closure. Fixture maps logical HTTPS hosts to isolated loopback HTTP only inside its injected request factory.
- Real public GitHub download: `test-results/update-transport-github.json`, Windows Electron 44.4.1 downloaded the then-latest 0.3.11 ZIP (192,929,935 bytes) and independently checked its persisted SHA-256. No activation performed.
- Manual-install downgrade regression reproduced with two failing tests before the selection fix; new tests now pass and preserve intentional rollback.
- Full current suite: `test-results/update-redirect-full.json`, 29 suites passed, 305 tests passed, two platform-specific skips, zero failures (358.239s).
- Lint, TypeScript/production build and i18n scan passed; zero untranslated English keys.
- Staged diff whitespace check and credential-pattern scan passed. Only 11 release/fix files were committed; unrelated documents and local evidence were not staged.

## Release gate

GitHub Actions run `38875190326`: both `build (macos-latest)` and `build (windows-latest)` succeeded, including full platform regressions, actual Electron updater regression and packaged launch smoke; release job succeeded. Public non-draft, non-prerelease `v0.3.12` published at `2026-10-16T08:49:54Z` and confirmed by `/releases/latest`. Release notes were updated from the committed document.

All three manifest platform entries matched the public asset name, byte size and GitHub SHA-256 digest:

- Windows x64: 192,932,237 bytes, `5cd585a3db0dcf509324eb703d9d97e8461c4c3693b4ca62e2f48afa729006e3`.
- macOS arm64: 414,274,826 bytes, `e03a0ea80382098eb304a67b8429120ee1eb964658c7abbe9b47f23790c03bb9`.
- macOS x64: 434,240,239 bytes, `ab72534148e47dc70e7f4fd8e1d45d70edbb6fd2203e8b682a23cacdc2a352b2`.

Post-publication actual Electron GitHub probe passed: `test-results/update-transport-github.json`, version 0.3.12, 192,932,237 downloaded bytes, independent persisted-file hash verified, activation false. The test-only download was cleaned without modifying business data.

## Boundaries

No business tasks, user configuration, user cookies, live update activation or system security settings were modified by verification. Loopback tests are not a real TLS/proxy certification. The public 0.3.12 download was verified on Windows; macOS network/runtime/packaged launch gates passed on the hosted runner. Customer Mac installation, Gatekeeper confirmation and a future-version in-place update remain user acceptance checks, not claimed as tested here.
