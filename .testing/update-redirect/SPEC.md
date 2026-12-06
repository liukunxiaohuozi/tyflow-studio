# Update redirect compatibility — 0.3.12

Oracle: user cannot update 0.3.5 and confirmed publication of a repair. Actual Electron loopback repro retained at `.codex_tmp/redirect-diagnostic.json`: net.fetch manual rejects `Redirect was cancelled`, follow returns HTTP 200. 0.3.11 inherits the same transport wiring.

Requirements:
- Preserve existing manual HTTPS/hop/credential policies while exposing real Electron redirect responses to UpdateManager.
- Do not forward Authorization or session cookies across redirect origins; no global proxy or certificate/security setting changes.
- Stream binary bodies, cancel network I/O when a timeout/body cancellation occurs, fail incomplete/hash-mismatched downloads, bound queued data, and clean partial files.
- A redirect failure must not claim the client is current. Explain one-time manual installation for affected old clients.
- Add actual Electron redirect/check/download regression to Windows and Mac CI before packaging, independent of mocked-fetch unit tests.
- Publish 0.3.12 only after both platform gates pass, then verify public package sizes/digests against its manifest. Old clients cannot repair themselves through their broken updater; document a one-time manual install without deleting user data.

Layers: pure transport and UpdateManager units; actual Electron + two isolated loopback origins with logical HTTPS addresses mapped only inside the test request factory; checksum/ZIP/persistence checks; real public GitHub check/download on Windows when available; CI runtime checks on macOS and Windows. Loopback HTTP is not a TLS certificate/proxy test. No personal cookies/credentials, business tasks, update activation or system security settings are used by QA.
