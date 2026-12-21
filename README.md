# Plansign

**Make AI ask before it acts — and ask well. Answer on your phone.**

[中文說明](README.zh-TW.md) · MIT License · Status: early (v0.11), not yet tested with outside users

When an AI needs a decision from you, Plansign turns it into one page you can answer on a phone. Every question must come with **a recommendation, the reason, how sure the AI is, when the recommendation would be wrong, and what each option leads to**. Things that cannot be undone are marked red and need an explicit "I agree" each — silence is not consent. You copy back a fixed-format reply the AI can read reliably.

Approved work can then be packed into **task packs**: self-contained handoffs another AI can pick up without reading the earlier chat.

## Try it in 10 seconds

**Open on your phone:** [live English example](https://upqq21477-star.github.io/Plansign/confirm-page/example.en.html) (nothing is sent anywhere; answers stay in the page until you copy them).

<img src="docs/img/confirm-page-en.png" width="300" alt="Plansign confirm page on a phone">

Or download [`confirm-page/example.en.html`](confirm-page/example.en.html) (English) or [`confirm-page/example.html`](confirm-page/example.html) (Chinese) and open it in any browser. No install, no account, no network.

## What's here

| Folder | What it is | Status |
|---|---|---|
| [`confirm-page/`](confirm-page/) | The confirm page: one offline HTML file (`plansign-confirm.html`, about 140 KB) plus its data format `plansign-page/1` | Works; tests pass in a phone-size browser |
| [`task-pack/`](task-pack/) | Turns a confirm page plus its reply into a task pack another AI can work from (`plansign-pack/1`) | `tools/make_pack.js`, reads only the confirm page's output files |
| [`draw-confirm/`](draw-confirm/) | Markup board (v3): mark what to change on any web page, image or video without screenshots; plus the draw-confirm board: circle problems on an image or video frame, numbered notes, the AI states its understanding and feasibility (green / yellow / red) before anything is generated | Early (v2); works inside a Claude artifact, offline fallback elsewhere |
| [`docs/`](docs/) | Why it exists and the rules learned from real failures ([English](docs/en/)) | — |

## Use it with your AI (phone only, 3 steps)

Nothing to install. This works with any chat AI, even one that cannot run code.

1. **Once:** copy everything below the line in [`confirm-page/prompt.md`](confirm-page/prompt.md) into your AI's instructions. A project's instructions (for example a ChatGPT or Claude project) fit it best; short personal-instruction boxes may be too small.
2. **When the AI needs a decision**, it gives you one of three things:
   - a link: tap it, the page opens;
   - an `.html` file: open it in your phone's browser;
   - a block of page data (text starting with `{"format":"plansign-page/1"`): copy it, open the [empty page](https://upqq21477-star.github.io/Plansign/confirm-page/plansign-confirm.html), paste it into the box and tap **Open this page**. Most chat AIs that cannot run code will do this.
3. Answer, tap **Copy reply**, and paste the reply back into the chat. The AI reads it and starts.

If the AI just asks in chat instead, say: "Ask me with a Plansign page."

**Task packs** (optional, needs a computer with Node 22): to hand approved work to another AI, run `node task-pack/tools/make_pack.js <page data> <reply> <out folder>` and give the new AI only `handoff.md`. See [`task-pack/`](task-pack/).

How the pieces fit: [ARCHITECTURE.md](ARCHITECTURE.md).

## Why not just chat?

- In chat, questions arrive one at a time, get skipped, and are hard to find later.
- Answers in free text are hard for the next AI to read correctly.
- Spec-first tools (Spec Kit, OpenSpec) are built for engineers at a terminal. Plansign is for the person who has to decide, on a phone.

## Known limits (honest list)

- You still paste your reply back to the AI by hand. Opening a page is one tap if the AI sends a link (`confirm-page/tools/make_link.py`).
- The page cannot stop an AI from overstepping. Real enforcement belongs to the tool running the AI.
- The confirm page and task packs speak English or Traditional Chinese (`"lang": "en"` in the page data). The old task mode inside the full page (`Plansign.html`) is Chinese only; use task packs instead.

## License

[MIT](LICENSE)
