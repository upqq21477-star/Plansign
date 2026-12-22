# Changelog

## 0.13.2 — 2026-12-22 (draw board, first version)
- `draw-confirm/draw-confirm.html` no longer loads a font from Google. The page now makes no network request when opened and uses the phone's own Chinese font.
- 舊版畫圖確認板不再向 Google 載入字型；打開時不連任何網路，改用手機內建的中文字。

## 0.13.1 — 2026-12-21 (markup board: review fixes)
- Independent design and Chinese-wording review. Dark mode: the 交給 Claude button and grey text now meet 4.5:1 contrast. Shorter hint text; the URL button says 加入 (add), not 送出 (send).
- Marking layer v2.5: when marks are not sent yet, wrap-up makes **複製全部 (Copy all)** the main button and no longer shows a green tick; the discard option says marks will be dropped; quick reasons wrap instead of scrolling sideways; when everything was sent, 完成 closes directly.

## 0.13 — 2026-12-21 (markup board: Claude entry)
- Markup board home screen: when marks are not in a Claude artifact database, a box shows how many are pending and a **交給 Claude ↗** button that opens a new Claude chat with the marks filled in (`claude.ai/new?q=`; too long for a link → copied first, then paste). The wrap-up screen points to it.
- New `draw-confirm/use-with-claude.md`: no-setup hand-off, and a paste-in prompt that has Claude publish the board as an artifact with a database so marks sync and come back marked as handled.
- `build_board.py --public` keeps the name Claude on this entry (`@@CLAUDE@@`); tests 52 → 65.

## 0.12 — 2026-12-21 (markup board)
- New `draw-confirm/markup-board.html`: one board for images, videos and web-page snapshots. Pause, then mark (circle or tap), arrow, or lift a block and drag it; each mark has its note right beside it; save, resume (warns if unsaved), wrap up. Saves coordinates and text, not pictures.
- New `draw-confirm/snap-mark.js`: the marking layer as a single file for any page. Each mark keeps the marked block's stable key and its position inside that block, so it can be found again after the page changes or on another screen size.
- New tools: `board_snap.js` (phone-width snapshot + element table), `board_read.py` (marks to text, optional small crops), `build_board.py`, `test_board.js` (52 checks). CI rebuilds the board byte-identically and runs the tests.
- Web pages and YouTube cannot be embedded in a page (platform rule), so web pages come in as snapshots and YouTube as a recording or screenshot.

## 0.11.1 — 2026-12-21
- Task pack id now includes a hash of the answers (`P-<page>-r<round>-<answers>`). Before, the same page and round answered differently got the same id, so an old pack could be mistaken for a new one. Found by an outside review.
- `test_pack.js` passes `--base` to `make_link.py`, so it also passes in a copy with no git remote (a downloaded zip).
- README status says v0.11.
- README: "Use it with your AI" rewritten as 3 phone-only steps, including the paste-page-data path for chat AIs that cannot run code; how to run task packs; the old "task mode is Chinese only" note now points to task packs.
- Samples: the old-data question no longer offers "keep the old form", which contradicted the to-do item that clears it (a real-phone test answered both). All three options now back up first, then clear. Example pages and the built pages regenerated.

## 0.11 — 2026-12-20 (task pack)
- New `task-pack/tools/make_pack.js`: builds a task pack from the confirm page's output files only (page data + reply text; also a built `.html` or a link). It checks the fingerprint, parses the reply with the page's own code, rebuilds the reply and refuses if it differs, refuses missing consent for irreversible items, and makes no pack for "misunderstood".
- Output: `page.answered.json` (the record, opens read-only), `pack.json` (`plansign-pack/1`), `handoff.md` (what the next AI reads). Examples in `task-pack/`.
- Tests: `task-pack/tools/test_pack.js` (272 checks) and confirm-page group C28 (real browser reply → pack). 28 groups pass on both builds (486 / 482 checks). CI runs both.
- `plansign/2` (task mode inside the full page) is now the old format. The full page stays as a backup until a real cross-AI handoff has been tested.
- To-do items may carry `input`, `output` and `acceptance`; the confirm page shows them under the item, so the person approves them. A pack whose items lack `output` or `acceptance` is written with `ready: false` and a `missing` list (exit 4); the tool never fills them in. Samples and `prompt.md` updated.
- New `draw-confirm/`: draw-confirm board. Circle problems on an image or video frame, auto-numbered notes, difficulty triage before analysis, explanation tab with green / yellow / red numbers, lock intent and copy a generation brief.

## 0.10 — 2026-12-20
- Confirm-only build `plansign-confirm.html` (about 140 KB, 37% of the full file): shared helpers and styles are taken from the base file at build time, so there is still one source. Examples and links now use it. All 27 test groups pass on both builds.
- `prompt.md` / `prompt.zh-TW.md`: paste-ready instructions for any AI. `tools/check.js`: checks page data without a browser, using the page's own rules. `ARCHITECTURE.md`: one-minute overview with a verified / not-verified list.
- Removed `archive/` (old versions and internal notes). They remain in git history.
- Irreversible items need an explicit "I agree" tap each; consents are written into the reply (`明確同意｜…`). Not vetoing is no longer consent.
- Page data validation now matches the spec: missing `effect`, invalid inline images, duplicate sentence numbers in a group, and answered pages missing answers are rejected.
- Build and test files renamed (`build.py`, `test.js`, …); GitHub Actions rebuilds and runs all tests on every change to `confirm-page/`.
- One link opens a page: `tools/make_link.py` puts the compressed page data after `#` in the link (never sent to the server). Cut links show an error, not a partial page.
- English interface: `"lang": "en"` in the page data switches every label, help text, error message and the reply words to English. Chinese pages are unchanged. New `example.en.html`.
- 27 test groups, 474 checks pass (Chromium, phone-size viewport). GitHub Actions run green.

## 0.9 restructure — 2026-12-20
- Repository split into `confirm-page/`, `task-pack/`, `archive/`; bilingual READMEs; MIT license.
