# Architecture in one minute / 一分鐘看懂架構

```
AI ──writes──▶ page data (JSON, plansign-page/1)
                 │  tools/check.js     checks it (same rules as the page)
                 │  tools/make_link.py → one link (data after #, never sent to a server)
                 │  tools/make_page.py → one offline HTML file
                 ▼
Person ──opens on phone──▶ plansign-confirm.html ──answers──▶ fixed-format reply (+ sha1 fingerprint)
                                                        │ copy & paste back
AI ◀──reads reply (prompt.md explains how)──────────────┘
```

**Two builds from one source.** `confirm-page/plansign-confirm.html` (confirm page only, about 140 KB) and `confirm-page/Plansign.html` (confirm page plus task mode, about 375 KB) are build outputs, never edited by hand. `tools/build_lite.py` takes the shared helpers and styles straight out of the base file at build time (no second copy), adds `additions.js`, `additions.css` and `lite.js`. For the full file, `tools/build.py` takes the fixed base `tools/base/Plansign_v0.6.html` (SHA-locked), applies `tools/patches.txt` (each patch must match exactly once) and injects `tools/additions.js` and `tools/additions.css`. GitHub Actions rebuilds both on every push, fails if either differs from the committed file, then runs `tools/test.js` (Playwright, phone-size Chromium) on both.

**One set of rules.** The page, `check.js` and the tests all use `pgCheck` in `additions.js`. The format document (`format.md`) describes the same rules.

**Two modes, one file.** Page data present → confirm page mode. No page data → the old task mode (full build only, format `plansign/2`).

**Task packs read files, not the page.** `task-pack/tools/make_pack.js` takes the page data and the reply text, checks the fingerprint, parses the reply with the page's own code (`additions.js`), rebuilds the reply and refuses if it differs, then writes `page.answered.json`, `pack.json` (`plansign-pack/1`) and `handoff.md`. The two tools share only files and one code file, so the confirm page stays small.

## Verified / not verified (2026-12-20)

| Verified | How |
|---|---|
| Rebuild is byte-identical to the shipped file | CI on every push |
| 28 test groups pass on both builds (486 checks full, 482 confirm-only) | `tools/test.js`, Chromium 158, 320–430 px widths; results bound to the file's SHA-256 in `tools/evidence/results.json` |
| Irreversible items need explicit consent; bad data is refused | test groups C24, C25, C11 |
| Link mode, English interface | test groups C26, C27 |
| Task pack from a real reply; refused when the fingerprint or the text is wrong | test group C28, `task-pack/tools/test_pack.js` (272 checks) |

| Not verified | Why it matters |
|---|---|
| Real phones (Android/iOS browsers) | Only emulated so far |
| Outside users | No data yet that pages beat plain chat |
| Other AIs writing valid page data from `prompt.md` | The prompt is new; only tested by its author |
| Chat apps keeping 5,000+ character links intact | Link mode depends on it |
| Task mode in English | Not translated |
| A real handoff: a second AI does the work from `handoff.md` alone | The point of task packs; only tested with demo data |
| Link mode on GitHub Pages | Repository is private, Pages not enabled |
