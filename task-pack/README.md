# Task pack — hand confirm-page answers to any AI

[中文版](README.zh-TW.md)

A **task pack** is one approved piece of work, written so that another AI (or a person) can do it **without reading the earlier chat**.

Why it exists: when work moves to a new chat or a different AI, earlier decisions get lost. Re-reading a whole conversation is slow and still misses things.

## How a pack is made (since 0.11)

A pack is built **only from the confirm page's output files**. It no longer lives inside the big page:

```
confirm page data (page.json) + the text from "Copy reply" (reply.txt)
        │  node task-pack/tools/make_pack.js page.json reply.txt out/
        ▼
out/page.answered.json   the answered page (opens read-only in the confirm page = the record)
out/pack.json            the pack, format plansign-pack/1
out/handoff.md           what the next AI reads (this file alone is enough)
```

`page.json` may also be a built confirm page `.html` or a link (`…#p=…`). Use `-` to read the reply from stdin.

The tool refuses (exit 2, writes nothing) when:

- the fingerprint on the reply's last line does not match the page (old page, new reply);
- the reply was edited by hand: the tool rebuilds the reply from what it parsed, **using the confirm page's own code**, and refuses if the text differs;
- a question is unanswered or a line is not understood;
- an item that cannot be undone has neither explicit consent nor a veto.

A "misunderstood" reply makes no pack (exit 3). Only the answered page is written, as the record; make a new page.

**Nothing is made up.** Each to-do item in the page data should have `output` (what to hand back) and `acceptance` (how to tell it is done). The confirm page shows both, so the person approves them. If either is missing, the pack is still written but marked `ready: false`, `missing` lists each item and field, the handoff opens with "NOT READY — do not make them up", and the exit code is 4. The AI that wrote the page fills the gaps; the person is asked only if a new decision is needed.

## What is in a pack (`plansign-pack/1`)

| Field | Meaning |
|---|---|
| `format`, `id`, `madeBy` | `plansign-pack/1`; id `P-<first 8 of fingerprint>-r<round>-<first 6 of answers hash>` (0.11.1: different answers, different id) |
| `ready`, `missing[]` | Whether it can be worked on as is; if not, which item lacks which field |
| `source` | Page title, round, version, kind, language, fingerprint |
| `intent` | "I understand you want X, because Y" |
| `answers[]` | Per question: question, final answer, own wording or own answer, note, followed the recommendation or not |
| `doNow[]` | Items to do now (vetoed ones removed), with `input`, `output`, `acceptance`; irreversible ones carry `consent: true` |
| `keepDecisions[]` | AI decisions that were not vetoed |
| `vetoed[]` | Vetoed items, reason, what to do instead |
| `plan` | Whether the plan changed |
| `steps[]` | Task steps from the page (context only) |
| `stopRules[]`, `report` | Stop rules and the report-back format |

Examples: [`example-pack.json`](example-pack.json), [`example-handoff.md`](example-handoff.md) (made from the answered sample `confirm-page/tools/samples/sample_已答.json` and its reply [`example-reply.txt`](example-reply.txt), Chinese demo data; rebuild with `tools/make_example.js`).

## Rules

1. Do only `doNow`. Anything else needs a new confirm page.
2. Vetoed items are forbidden.
3. Irreversible actions only where `consent: true`.
4. Report with pack id, item id and evidence. No evidence, no "done".

## For the AI taking over

Read `handoff.md` only. It opens with a short note saying the same thing. Do the items under "Do now", nothing else, and never the vetoed ones. If the file says NOT READY, stop and send it back; do not fill gaps yourself. If an answer cannot be done or looks wrong, stop and report, and do not swap in another option. For each item, report in the file's "Report back" format: pack id, item id, done or stopped, and evidence (file, link or output). No evidence, not done. The note follows the page language (Chinese page, Chinese note; English page, English note).

## Tests

`node task-pack/tools/test_pack.js`: nine sample pages × two answer patterns, replies produced by the confirm page's own code and parsed back, plus eight replies that must be refused and the command line with all three inputs. Confirm-page test C28 answers a page in a real browser, copies the reply and feeds it to this tool.

## Old format

`plansign/2` ([`example-package.json`](example-package.json)) is the old format of the task mode in the full `Plansign.html`, where steps are filled in again inside the big page and exported. Use the flow above for new work.

## Limits

The fingerprint catches **the wrong version**. It does not prove who answered and cannot stop an AI from going beyond the pack. Real enforcement belongs to the tool that runs the AI (its permission system).
