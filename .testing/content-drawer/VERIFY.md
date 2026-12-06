# Content previews as Ant Design drawers

## Confirmed scope

User requested that the pictured test-case modal become an Ant Design drawer, with 16px spacing on every side of the drawer content. Same-family previews included: development plan and frozen execution requirement. Content, plan revision, case IDs/steps/expected results and workflow actions must not change. Destructive/launch/dirty-worktree confirmations, supplemental editing and demo-video presentation remain unchanged. No real user task is stopped, retried or advanced; no installed client or remote release is changed for this request.

## Interaction contract and implementation

- Real `antd@6.6.6` Drawer (React >=18 peer support verified against the project's React 19.3.0); exact dependency and lockfile retained. No global reset stylesheet.
- Opens from the right, up to 840px wide, bounded by viewport width. Body/header/footer padding is 16px via the supported semantic styles API. First/last child exterior margins do not add to the body padding.
- Header remains stationary while long content scrolls in the body. Narrow windows must not overflow horizontally. Top-right localized close button, Escape and mask click close display-only previews. Keyboard focus is trapped while open and restored to the trigger on close.
- Existing PlanDialog content reused by TaskEditor and RunView; execution requirement uses the same PreviewDrawer wrapper. Native confirmation Modal is untouched.
- Drawer dependency is lazy-loaded on first preview with a localized loading state. Existing project colors/typography and i18n are retained rather than introducing a second page theme. No APIs, storage, permissions, task state machine, Agent execution or test evidence meanings are changed.

## Evidence

- TypeScript, ESLint and production build passed. i18n scan: 660 calls / 591 translated keys / zero untranslated English.
- Four affected logic/demo/schema/theme suites: 36 passed, no skipped tests (test-results/content-drawer-unit.json). This is not a claim of a new full backend regression run.
- Electron/IPC browser verification uses disposable Git/user-data and a deterministic CLI, not the real business request. Required assertions: actual Ant Design dialog, 18 preserved cases, four 16px body paddings, 16px header padding, right-edge anchoring, independent body scroll, stationary header, Escape/button/mask close, focus return/trap, 640px window fit and no horizontal overflow or page errors. Screenshots: test-results/content-drawer-ui/test-cases-desktop.png and test-cases-narrow.png, visually inspected.
- Final expanded Electron run passed: both TaskEditor and RunView preserve all 18 cases in the Drawer; stopped fixture's frozen requirement opens and closes in the same Drawer; supplemental editing still uses its native dialog and closing it leaves task status unchanged. Final test-results/content-drawer-ui/result.json records these assertions, with no real business task touched. Test locators were corrected to match the existing waiting-test/stopped action availability; no product workflow was changed to make these tests pass.
- Harness corrections retained: geometry was initially asserted before opening motion finished; it now waits for the panel to reach the right edge. Full-page Electron capture timed out; viewport capture with disabled motion succeeds. Expanded workflow fixture originally supplied a plan result for development and omitted notification milestone defaults; these test mechanics were corrected without changing production expectations. Existing snapshot entry is only available in failed/stopped state, so its fixture is stopped explicitly before exercising that entry. Prior failure.json remains separate from final result.json.
- Build observation: main JS 362.73KB / 110.65KB gzip, lazy Drawer chunk 198.00KB / 70.57KB gzip. Compared with pre-drawer main JS 360.79KB / 109.78KB gzip, the new library is not loaded with the initial workbench bundle. This is a bundle observation, not a runtime latency budget claim.
- Standards snapshot/audit retained under test-results/content-drawer-ui/. Heuristic audit is INCOMPLETE by itself and includes unrelated third-party documentation; it is not a product pass/fail Oracle. Applicable project conventions override Umi business-app directory rules. Source hashes: ContentDrawer.tsx 7DAA551B268ACF9D99F23E823CDCE243F5393FDD5231B28E770B1521A342241F; components.tsx 1CA5DF31BF28E62C6003F70E2AFFC67EF91A75FC68CB67DFC128E2784C1EC038; App.tsx 933103508E560C50A6078FD3EDE81ABB3E22E6E92687D66C65AE6C06E1AF3B2E; styles.css E6C220CD1D29025A5A3B5A02319DC09F77B7A0C1342D98B2057699E0F10E8640.

## Boundaries

Lightweight self-review covers component reuse, scoped CSS, no workflow mutation, locale, focus lifecycle, narrow sizing and dependency lazy loading. Real macOS/device verification and packaged-client update were not performed. Current installed 0.3.7 remains unchanged to avoid interrupting the user's running work. Official API checked using Context7 and https://ant.design/components/drawer/ . No global skill memory was modified.
