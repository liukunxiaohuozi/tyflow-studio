# ZenTao retirement: scoped change verification

Source: HEAD `5dcaf4a908744570b42179c0909052e887bd1e84` plus the uncommitted change snapshot `b9d9fff835136564055f5666d2902dd54e8e1c2a346ffd0880f323313b5c32f5` (SHA-256 of scoped Git diff and the new retirement test). Oracle: SPEC.md, user's explicit removal request. No release or installed-client replacement was requested.

## Checks executed

- TypeScript, production build, ESLint: exit zero on final source. Build bundle reduced to 364.81kB main JS (observation, not an approved performance budget).
- Actual i18n scan: 695 wrapped calls, 626 translated keys, zero untranslated English. Obsolete ZenTao-only translations removed by the existing scan command.
- `test-results/zentao-retirement.json`: 4 suites / 35 tests passed, zero skipped. Includes eight retirement render/internal-contract tests plus core settings/store, schema and demo regression.
- `test-results/zentao-retirement-service.json`: both targeted service tests passed. Other 59 service cases were excluded by testNamePattern, not executed or claimed as passed. New associations rejected, connection target rejected, existing links preserved on edits, unrelated settings save despite inert obsolete URL, fresh Store read-back preserves task linkage and disabled configuration, retired credential writes rejected.
- Chromium browser mock-mode journey with legacy enabled settings: three task kinds, five remaining settings tabs, zero legacy catalog calls, zero pageerrors, no horizontal overflow. Mock desktop API proves UI behavior only, not real ZenTao connectivity. No real ZenTao requests or writes performed.
- Screenshot `test-results/zentao-retirement-settings-verified.png` visually reviewed: remaining settings tabs and forms display normally. An earlier screenshot tool returned an unrelated blank page; that image is excluded from evidence. The verified screenshot was captured in a dedicated page, with URL/title checked in the same operation.
- Whitespace check and changed-file mojibake/suppression scan passed. Lightweight source review found no new request, listener, permission, CSS/token or notification behavior. Both ends of retired internal IPC removed together; private persisted legacy fields retained intentionally.

## Standards and limitations

`test-results/zentao-retirement-standards.json` freezes knowledge-base and project/theme identities. `test-results/zentao-retirement-audit.json` reports no hard violations and no changed-source review candidates. Its 91 review candidates are local generated reports/artifacts outside this change, so its generic INCOMPLETE result is not evidence of a product failure or a full-project certification. Existing project styles take precedence; no new typography/token choice was introduced.

Initial expected-red render/IPC tests demonstrated the old visible feature. Two test-fixture errors were repaired without weakening outcomes: explicit TaskInput instead of spreading an entire Task, and reopening the actual isolated `store.directory` rather than its parent. The latter failure remains in `test-results/zentao-retirement-service-fixture-failure.json`. Final required scoped tests passed deterministically.

No full service suite, native Windows/Mac installer matrix, formal human release review, package activation or real customer acceptance is claimed. Historical user docs/assets and live app data were not touched. Temp service fixtures are removed by the existing afterEach cleanup; dedicated screenshot page was closed. Local preview server is stopped after verification. The source is implemented and scoped checks passed; remote publication and desktop-client replacement remain pending a separate request.

Subsequent publication was explicitly authorized by the user and completed as 0.3.13; see `RELEASE-0.3.13.md` for the full hosted CI/release and real download evidence. Installed-client replacement remains user-initiated.
