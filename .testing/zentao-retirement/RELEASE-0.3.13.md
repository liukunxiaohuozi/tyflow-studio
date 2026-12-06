# 0.3.13 release verification

User authorized publication after the removal change and explanation of client-side updating.

- Commit: `5335001de8d111c24a091d4d25e4e8a0049c0a52`.
- Tree: `6cccc00118207493a502a603027ecdcf93a2232c`.
- Annotated tag: `v0.3.13`, object `fe436369819091d8b9c7e2fe2ca57352a8c1a094`.
- Actions: https://github.com/liukunxiaohuozi/tyflow-studio/actions/runs/38880116691
- Exactly 17 intended files committed; unrelated dirty document generators, local artifacts and helpers were excluded.
- Lint, TypeScript/production build, i18n scan passed locally. Related six suites: 58 tests passed, one platform-specific skip. Targeted service/persisted reload tests passed in the preceding change verification.
- Actual Electron 44.4.1 updater redirect/download fixture passed. Production updater files are unchanged from v0.3.12.
- HTTPS Git smart-transport suffered repeated TLS/connect errors through the configured local proxy and direct route. API access worked. The GitHub Git database API uploaded the exact existing tree, commit and annotated tag objects, each SHA checked against local Git before any ref change. Main advanced with `force:false`, preserving history; no global network/proxy/security configuration was changed. Remote main/tag were reread and origin/main synchronized locally to the confirmed identical commit.

Completed: both hosted platform build jobs and the release job succeeded. Each platform passed full regression, actual Electron updater fixtures, portable packaging and packaged launch smoke. Public non-draft/non-prerelease v0.3.13 published at `2026-10-16T09:32:31Z`; latest-release endpoint confirmed v0.3.13 with all three platform ZIPs and the update manifest. Notes updated from the committed release document.

Public manifest matched all three uploaded asset sizes and GitHub SHA-256 digests:

- Windows x64: 192,925,779 bytes, `b4d8055431ce6b475f7f4823672e9bf7b15e196d7056ec7b6a1a96f25794ed75`.
- macOS arm64: 414,266,208 bytes, `75f33f87555dcd63f14cc040163dfdb593ceb172ea1741925b29bd64b4ade6a2`.
- macOS x64: 434,231,628 bytes, `b63de39f2edf0b8f7f2ff8cef65b59271985e968d920c49c58c31ab3733842f9`.

`test-results/release-0.3.13-from-0.3.12.json`: real Windows Electron 44.4.1 using 0.3.12 as the installed version checked and downloaded v0.3.13 successfully, 192,925,779 bytes, independent persisted-file hash verified. Updater implementation and Electron pin are identical to v0.3.12 (Git diff confirmed). No package activation or running-client replacement was performed. User must initiate the installed client's check/download/restart themselves; actual customer Mac activation is not claimed.
