# Confirm page data format — `plansign-page/1`

[中文版](format.zh-TW.md)

A confirm page is one page with many questions. The person answers them all at once, taps **Copy reply**, and pastes the text back into the AI chat.

The screen is always the same file: `plansign-confirm.html` (confirm page only) or `Plansign.html` (full, v0.10). Everything on it comes from one JSON object. Change the data, not the code.

## Putting data into the page

Four ways, same result:

1. Tool: `python3 tools/make_page.py plansign-confirm.html page-data.json out.html`. It prints the fingerprint.
2. By hand in the file: put the JSON between `<script id="pagedata" type="application/json">` and `</script>`. Write every `<` inside the JSON as `\u003c`.
3. In the page: open `plansign-confirm.html` and paste the JSON (in the full `Plansign.html`: top-right menu → confirm page mode).
4. Link: `python3 tools/make_link.py page-data.json [--base URL]` prints `<base>#p=<data>`. The data is the JSON (UTF-8), compressed with raw DEFLATE, then base64url without padding. The page reads it after `#`, so it never reaches the web server. A cut or broken link shows an error page instead of a partial page. The tool stops above 8,000 characters.

If the data block is empty, the page opens in task mode instead (step-by-step approval and task packs, see [`../task-pack/`](../task-pack/)).

## Top-level fields

| Field | Required | Meaning |
|---|---|---|
| `format` | yes | Always `plansign-page/1` |
| `lang` | no | `en` = English interface and English reply words; `zh` or left out = Traditional Chinese (0.10) |
| `kind` | yes | `start` (before work starts), `deliver` (work delivered), `intent` (confirm the intent sentence by sentence), `blind` (blind test, no recommendation shown) |
| `title` | yes | Page name. Appears in the first line of the reply |
| `round` | yes | Round number, integer ≥ 1 |
| `version` | no | Version label, e.g. `draft 3`. Appears in the last line of the reply |
| `replyHead` | no | First words of the reply. Default `Plansign reply` (`en`) or `Plansign 回覆` (`zh`) |
| `intent` | yes, except `blind` | `{text, because}`: "I understand you want X, because Y". The person can press "I was misunderstood" |
| `outcome` | yes for `deliver` | `{text, items[]}`: one-line result and a list, shown at the top |
| `questions` | yes | At least one question, no upper limit |
| `decisions` | no | Things the AI already decided on its own: `[{id, text, reason, irreversible}]`. Each has a **Veto** button |
| `todo` | no | Things this round will do: plain strings, or `[{id, text, reason, irreversible, input, output, acceptance}]`. Each has a **Veto** button. `input` (what it uses), `output` (what it hands back) and `acceptance` (how to tell it is done) are shown under the item, so the person approves them too; a task pack needs `output` and `acceptance` for every item (0.11) |
| `steps` | no | Task steps: `[{title, status, goal, cause, method, principle, advice}]`; `status` is `done`, `doing` or `todo` |
| `progress` | no | The wider series of tasks, same shape as `steps`, plus `current: true` on the active one |
| `related` | no | Earlier decisions and quotes this page touches: `[{ref, text, quote}]` |
| `plan` | no | Model and plan advice: `{label, suggest, why, current, choices[]}`. If the person changes it, the reply gets one extra line |
| `labels` | no | Rename sections: `{decisions, todo, steps}` |
| `showReason` | no | `true` shows the recommendation, its reason and "when it would be wrong" without tapping. Default folded |
| `result` | no | Present = already answered; the whole page becomes read-only |

## Each question

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | `Q1`, `Q2`… (letters, digits, `_`, `-`, 1–16 chars). Unique on the page |
| `short` | no | Short name shown in the reply (`Q1 name: …`) |
| `title` | yes | The question |
| `background` | no | Background |
| `difference` | no | What difference the answer makes to the person |
| `options` | yes (except sentence questions) | At least three `{label, effect}`. `effect` = what happens if chosen; required except on `blind` pages |
| `recommend` | no | Must equal one option's `label` exactly. Hidden on `blind` pages |
| `confidence` | yes if `recommend` | `high` / `medium` / `low`, or `高` / `中` / `低` |
| `basis` | yes if `recommend` | Why the AI is that confident |
| `wrongIf` | no | When this recommendation would be wrong |
| `why` | no | `{goal, cause, change}` |
| `images` | no | `[{src, alt, caption}]`; `src` must be an inline `data:image/…`; `alt` required |
| `allowOther` | no | Default `true`: adds an "Other" option that needs text |
| `quote` | yes on `intent` pages | The sentence to confirm. A question with `quote` and no `options` becomes a sentence question: keep / edit / delete |
| `group`, `n` | no | Groups sentence questions: `group: {id, label, mark}` plus sentence number `n` |
| `type` | no | `style` = pick a visual style; each option needs `image: {src, alt}` |

`irreversible: true` items are marked red ("cannot be undone"). Since 0.10, each one needs its own **I explicitly agree** tap (or a Veto) before the reply can be copied. Not vetoing is not consent.

## The reply text (fixed format)

English pages (`lang: "en"`):

```
Plansign reply｜<title>｜Round <round>
Q1 <short>: <chosen option text>
Q2 <short>: <option text the person adjusted> (edited)
Q3 <short>: Other: <the person's own text>
Least liked Q4: <text>
Note Q1: <extra note>
Consent｜<section> T3 (<first 60 chars>) cannot be undone. Go ahead.
Veto｜<section> A1 (<first 60 chars>): do not do it. Reason: …; Change to: …
Plan changed: <old> → <new>
Version｜<version>｜sha1:<40-char fingerprint>
```

Sentence questions answer `Right`, `Change: <text>` or `Delete`. "Not what I meant" gives two lines: `Misunderstood: <text>` and the version line. The `｜` separator is the same full-width bar in both languages.

Chinese pages (default):

```
Plansign 回覆｜<title>｜第 <round> 輪
Q1 <short>: <chosen option text>
Q3 <short>: 其他：<the person's own text>
補充 Q1：<extra note>
明確同意｜<section>第T3件（<first 24 chars>）不能撤回，照做。
否決｜<section>第A1件（<first 24 chars>）不要。原因：…；改成：…
版本｜<version>｜sha1:<40-char fingerprint>
```

- One line per question, in data order.
- Notes, explicit consents, vetoes and plan changes never start with a question id, so a parser cannot mistake them for answers.
- One `明確同意｜…` line per irreversible item the person explicitly agreed to (0.10).
- If the person pressed "I was misunderstood", the reply is only two lines: `理解有誤：<text>` and the version line.

## Fingerprint

The page computes it: drop `result`, serialize the JSON with sorted keys and no spaces, UTF-8, SHA-1.

```python
hashlib.sha1(json.dumps({k: v for k, v in d.items() if k != 'result'},
             sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode()).hexdigest()
```

The fingerprint tells you **which version of the page** was answered. It does not prove who answered and cannot stop anyone from editing a reply.

## Answered pages (`result`)

```json
"result": {
  "at": "Round 1 answered",
  "answers": {"Q1": {"choice": "option text", "edit": "edited text", "note": "note"}},
  "vetoes": {"A1": {"why": "reason", "edit": "do this instead"}},
  "consents": ["T3"],
  "next": "what happens next",
  "done": ["what was done because of the answers"]
}
```

## Invalid data

The page refuses to open a broken page and lists every problem: duplicate ids, a recommendation that is not an option, fewer than three options, a missing `effect`, an inline image that is not valid image data, two sentence questions with the same `n` in one group, an answered page (`result`) that misses an answer, and so on.

## Local draft

Half-finished answers are saved on the device (`localStorage`, key `plansign-page-<fingerprint>`). If saving fails the page still works and says so. The page never sends data anywhere.

## Known limits (v0.10)

- Fixed in 0.10: irreversible items used to count as approved unless vetoed; the validator used to accept a missing `effect`, broken inline images, duplicate `n` in a group and an empty `result.answers`.
- "At least three options" is still required. Some questions really have only two sensible answers; this rule is under review.
- Interface and reply come in Traditional Chinese and English (`lang`). The task mode (task packs) is still Chinese only.

## Samples

`tools/samples/` has nine sample pages. `example.html` is the 6-question Chinese sample and `example.en.html` the English one (`sample_en_start.json`), both ready to open.
