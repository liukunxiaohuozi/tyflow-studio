# Confirmed L1 flow, 2026-10-16

Source: user's explicit request to remove compulsory test/browser/login ceremony for small copy edits and small bugs, preserving their already-running project's hot reload.

- Q1: New text/bug tasks default to an explicit L1 quick mode, current project directory/current branch, automated testing off. Design/standard flow and isolated parallel tasks remain selectable. Existing frozen tasks are not migrated or merged automatically.
- Q2: Clicking Start modification authorizes one development Agent call; no separate assessment, no remote fetch/fast-forward/checkout, no dependency installation, no professional test provider or browser preparation unless expressly requested.
- Q3: Preserve dirty user work and existing dirty-work confirmation. Never silently switch the branch serving the developer's browser. Serialize same-directory tasks; separate isolated tasks still support concurrency.
- Q4: Development keeps focused source/i18n/type/lint feedback and honest unexecuted runtime results. No automatic build/full suite/browser scan, no fabricated test pass. Missing dependencies are reported without installing them automatically in quick mode.
- Q5: Unchecked testing goes directly to Development complete / awaiting manual review, including non-quick text tasks. The normal view tells the user to inspect their existing browser. No required startup, open-page, manual-login or dedicated-browser drawer. Formal testing remains an explicit optional action and retains its evidence gates.
- Q6: Quick-mode prompts contain a concise L1 boundary and exact user request, not an instruction to reload the full workflow. Complex permissions/contracts/shared infrastructure work must stop for a standard plan rather than expand a quick task.
- Q7: Preserve snapshots, actual diff review, evidence, retries, Git-delivery authority and standalone workflow capability. The quick record is an implementation-scope record, not falsely represented as a reviewed L2 plan or formal release verification.

Testing: service with real disposable Git repositories and deterministic CLI subprocess, policy/store/workflow regression, Electron UI for new-task defaults/current-directory modifications/hot reload/manual finish/explicit test opt-in, typecheck/lint/i18n/build and packaged local activation only after inactive-task check. No user business task will be run by verification.
