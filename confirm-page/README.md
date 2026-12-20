# Confirm page — answer an AI's questions on your phone

[中文版](README.zh-TW.md)

One offline HTML file. The AI fills it with questions; you answer them all on one screen and copy back a fixed-format reply.

Every question must come with:

1. a **recommendation** (listed first, never pre-selected),
2. **why**, and how sure the AI is (high / medium / low) with its basis,
3. **when the recommendation would be wrong**,
4. **what happens** if you pick each option.

Things that cannot be undone (delete, publish, send, pay) are marked red, and each one needs an explicit "I agree" tap. Not vetoing is not consent.

## Try it

Open [`example.en.html`](example.en.html) (English) or [`example.html`](example.html) (Chinese) in any browser, on your phone or computer. No install, no network, nothing leaves the device.

## Use it with an AI

1. Paste [`prompt.md`](prompt.md) into the AI's instructions (full field list: [`format.md`](format.md)). The AI can check its page data with `node tools/check.js data.json`.
2. Turn the data into a page, one of three ways:
   - **One link (easiest on a phone):** `python3 tools/make_link.py data.json` prints a link. Tap it and the page opens. The data sits after `#` in the link, and browsers never send that part to the web server.
   - **One file:** `python3 tools/make_page.py plansign-confirm.html data.json out.html`, then send `out.html`.
   - **Paste:** open `plansign-confirm.html` and paste the data.
3. Answer, tap **Copy reply**, paste the reply back to the AI.

Links work for text pages up to about 8,000 characters (a 6-question page is about 5,000). The tool warns and stops above that; use the file instead. Links need `plansign-confirm.html` hosted somewhere, by default this repo's GitHub Pages copy (`--base` to change it).

## Files

| File | What it is |
|---|---|
| `plansign-confirm.html` | The confirm page alone (v0.10, about 140 KB). Use this one for confirm pages |
| `Plansign.html` | The full file (about 375 KB): confirm page plus task mode. Empty page data = task mode, see [`../task-pack/`](../task-pack/) |
| `example.en.html` / `example.html` | Ready-made examples, English (4 questions) and Chinese (6 questions) |
| `format.md` / `format.zh-TW.md` | Data format `plansign-page/1` and the reply format |
| `acceptance-v0.10.zh-TW.md` | Test record (Chinese); older: `acceptance-v0.9.zh-TW.md` |
| `prompt.md` / `prompt.zh-TW.md` | Paste-ready instructions that teach any AI to write pages and read replies |
| `tools/` | Build script, checker (`check.js`), page maker (`make_page.py`), link maker (`make_link.py`), test suite, samples, evidence |

## Rebuild and test

```
cd tools
python3 build.py base/Plansign_v0.6.html /tmp/Plansign.html             # must be byte-identical to ../Plansign.html
python3 build_lite.py base/Plansign_v0.6.html /tmp/plansign-confirm.html # must be byte-identical to ../plansign-confirm.html
node test.js ../Plansign.html /tmp/out                                   # needs Node and Playwright
node test.js ../plansign-confirm.html /tmp/out-lite
```

GitHub Actions runs both on every push that touches `confirm-page/`. Last local run (2026-12-20, Chromium 158, 390×844 phone viewport): 27/27 groups, 474 checks passed; see `tools/evidence/results.json` for the file hash it was run against. Not yet tested on a real phone.

## Known limits

See the end of [`format.md`](format.md). The page cannot stop an AI from overstepping; it only records clearly what you agreed to.
