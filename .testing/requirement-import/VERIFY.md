# Requirement import — 0.3.11 local candidate

## Confirmed issue and fix

The actual `C:/Users/tingyun/Desktop/AI 可观测.zip` reproduced `No HTML page was found in the design package` through the production AssetManager. It contains six Markdown documents and eight PNG design images, not an HTML prototype. The diagnosis did not modify the original ZIP, create a business task, or call an external Agent.

The importer now distinguishes HTML prototypes from document/image requirement sources; preserves all relative entries; decodes UTF-8 and legacy GB18030 Chinese ZIP names; accepts loose Markdown/TXT; and persists an optional backward-compatible source manifest. Text intake has a source upload area, document/image counts, inventory/preview/removal, source-derived title, and document-only assessment. An accidental design-entry upload routes to standard text intake without changing the automation checkbox. Actual prototype import and isolation remain supported.

Context now carries the physical content root plus a bounded inventory (80 entries, explicit omitted count and directory enumeration instructions), not just the first archive entry. Static images do not masquerade as interactive prototypes. Documents remain untrusted evidence, scripts are not executed, and ambiguous business interactions must be reported rather than invented. Text previews escape all source markup and retain the existing network-isolated preview window. No PDF/Office parsing or live Figma access is advertised.

## Independent oracle / scope

The user's upload requirement and defect are the oracle in SPEC.md (Q1–Q6). New metadata fields are optional; task kinds and persisted existing task snapshots are not rewritten. Existing Field/dropzone/asset-card/file-list components and current theme are reused without a new UI dependency. No company's business code or user browser/profile is changed.

Lightweight review covered extraction containment, duplicate names, symlinks/special/encrypted entries, size/count limits, unsupported/nested archives, safe text display, document-only validation, source prompt completeness, L1 compatibility and explicit test authority. No confirmed new critical/high finding. Standards snapshot/audit are in `test-results/requirement-import-{standards,audit}.json`; audit has zero hard violations and retains INCOMPLETE heuristic candidates (including generated coverage styles). This is not a formal team release/human security review.

## Executed evidence

- Original-package production-import reproduction failed before the fix; after the fix imports as requirements, six documents/eight images, with Chinese entry names intact. Read-only original input; isolated scratch storage.
- `test-results/requirement-import-red.json`: three expected failures (MD unsupported, document/image ZIP requires HTML), one negative control passed. This is the preserved original failure.
- `requirement-import-green.json`: two prompt-path assertions failed because JSON escaped Windows backslashes. Kept as first regression evidence. Added raw content-root/first-file lines without weakening existing path assertions.
- `requirement-import-green-final.json`: six selected import/service/Chinese-path/legacy-image scenarios passed.
- `requirement-import-regression.json`: four suites, 95 tests passed, zero failed/skipped; includes the full service, import, core and L1 tests. This is not the entire repository suite.
- TypeScript, ESLint, production build and i18n scan passed. Scan: 725 literal I18nT calls, 653 translated keys, zero untranslated English. Packaging rebuild freezes final dist.
- `requirement-import-ui/result.json`: actual Electron + IPC + production service with disposable Git/source inputs and deterministic fixture CLI. ZIP upload, persisted source counts, escaped Markdown preview, blank-description draft save, all source filenames in assessment prompt, accidental OpenDesign upload rerouting, removal disabling readiness, and unchanged automation selection passed.
- UI fixture first needed the bundled Playwright NODE_PATH, then exposed a missing fixture-only control.json. These setup failures are not product failures. Their failed runs remain under `requirement-import-ui/failure-*.json`; the harness was fixed, production Agent/schema/safety checks were not relaxed. Fixture app/data were closed/removed; no business task was touched. Screenshots manually inspected.

## Final packaged verification and activation

- Windows portable packaging completed. `release/TingYun-Studio-0.3.11-Windows-x64-portable.zip`: 192928804 bytes, SHA256 `0f724f08b635426500702eb661be15cdf228dcdb31a730fdb309de94f926a7ea`. Runtime production dependency contract unchanged.
- `test-results/requirement-import-package-source.json`: all 10 dist files match app.asar byte-for-byte; all five runtime manifest fields match. Packaged app.asar SHA256 `eca0c1e6ad0264573d1775f4e347ebf1d9869341dcfdbbabd57dca1ddeec118a`.
- `requirement-import-packaged-ui/result.json`: the actual final executable passed the same upload, escaped preview, draft persistence, assessment source-manifest, automatic source routing, removal and automation-choice checks. Business userData/task/Agent untouched by QA; fixture app/data removed. This proves deterministic orchestration, not real model comprehension of the company requirement.
- User explicitly confirmed current content is saved and restart is allowed. Local activation completed at 2026-10-16 14:28 UTC+8: running `release/build-0.3.11-local-requirement-import-20261016/win-unpacked/TingYun Studio.exe`, PID 43800, responding true. All 11 task identities preserved, credential bytes unchanged, old executable retained, original tasks not retried. Desktop shortcut updated. Inactive state rechecked before normal close; no forced process termination.
- Backup: `C:/Users/tingyun/AppData/Roaming/TingYun Studio/updates/manual-backups/local-0.3.11-20261016-142838`.
- No remote push/release or macOS-device verification is authorized or claimed this turn. Existing optional source-manifest metadata remains backward-compatible; formal team/security review is outside this local preview verification.
