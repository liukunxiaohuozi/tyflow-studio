# Retire incomplete ZenTao integration

Oracle: user's explicit 2026-10-16 request to remove the feature and configuration until needed again. This is a source change, not authorization to publish or restart an installed client.

Required outcomes:
1. No association block in text, design or Bug task intake, including legacy enabled settings.
2. No ZenTao settings tab, form, credentials, project mappings, catalog loading, or external-navigation action.
3. Renderer/preload/main IPC contracts retire catalog/navigation together; direct legacy connection attempts fail without requests.
4. New tasks cannot acquire links. Existing task links and history survive ordinary edits and persisted reloads. Existing configuration is inert, disabled on normal save, not deleted; obsolete URL values cannot block unrelated settings.
5. Updates, repositories, local execution, notifications and appearance remain usable. Unsupported previous settings tab falls back to Developer rather than a blank page.

Execution: change profile, target Jest render/source-contract tests, isolated real Store read-back, typecheck/lint/production build/i18n scan, Chromium mock desktop API with legacy enabled input, browser tab/task-kind journey and screenshot. Real company ZenTao access and external writes are neither required nor authorized. No CSS or visual-token changes; existing components/styles are reused.

Review boundary: this retires internal same-bundle IPC and legacy configuration, not a public SDK. No external write, role/tenant change, package upgrade or release matrix is in scope. Installed-client/native macOS acceptance and publication remain outside this change check.
