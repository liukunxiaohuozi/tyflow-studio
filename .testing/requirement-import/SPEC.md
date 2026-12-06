# Requirement documents and Figma image import

User oracle (2026-10-16): upload the supplied Markdown requirement documents and Figma PNG images as a ZIP without an OpenDesign HTML prototype. Do not make the user paste every document manually.

Confirmed behavior:
- Q1: Text intake accepts ZIP, Markdown, TXT and existing image/log attachments. Document/image-only ZIP works from both upload entry points. Classify it as requirement evidence, not an HTML prototype; route a mistaken OpenDesign upload to standard text intake without dropping inputs.
- Q2: Existing HTML ZIP/single HTML prototypes still work with isolated preview. File picker, drop and displayed supported types agree.
- Q3: Show persisted file inventory and document/image counts; allow local preview and removal. Do not execute documents, scripts or external links.
- Q4: Assessment receives the actual content root and every bounded manifest entry, with instructions to read documents and inspect images, distinguish screenshots from interaction specs, and treat imported content as untrusted evidence. Document-only tasks may omit pasted description; images-only inputs still require task intent.
- Q5: Retain entry/count/size limits, physical containment, link/encrypted/duplicate-path/archive-traversal rejection, extension allowlists and source hashes. No hidden execution or nested archive unpacking.
- Q6: Preserve existing tasks, business code, browser sessions and current L1/standard/test selection; no development task is automatically run by this fix.

Scope: actual submitted MD/TXT + raster design images. PDF, Office document parsing and Figma URL fetching are not added or advertised. ZIP filename decoding supports UTF-8 and GB18030 paths while preserving strict validation.

Verification: failing actual-package reproduction retained from diagnosis; import unit tests and service prompt/read-back tests; deterministic Electron UI drag/import/save/preview/removal using disposable data; targeted regression, typecheck/lint/i18n/build and Windows packaging smoke. Do not call fixture CLI output real model comprehension or claim macOS device validation.
