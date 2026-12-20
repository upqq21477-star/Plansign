# 01 Purpose

[中文](../01_概念與目的.md)

## Goal
Let people who cannot code hand work to AI safely: the AI first lists what it will do, the person understands and approves it, the AI does the work, and the result comes back to be checked.

## Why this does not work today
1. The AI starts working right away. The person finds out the direction was wrong only afterwards, and everything is redone.
2. Asking one question at a time in chat: people skip answers, contradict themselves, and cannot find what they answered before.
3. Handoffs rely on "read the whole conversation". Switch AI or chat and earlier decisions are lost.
4. Existing tools of this kind (spec-first coding tools) are made for engineers at a computer, not for ordinary people on a phone.

## Method, and which cause each part removes
| Method | Removes |
|---|---|
| Confirm intent first, then the whole flow, then each step | 1 |
| Ask everything on one page; every question comes with a recommendation, the reason, and when it would be wrong | 2 |
| Answers become fixed-format text that can be saved and compared | 2 |
| Approved steps become task packs that can be read on their own | 3 |
| Phone first, one offline file, data stays on the device | 4 |

## Why the order is intent → flow → step
The flow is derived from the intent. If you approve a flow before the intent is settled, a change of intent forces you to redo the whole flow.

## Principles
- Ask the important things first, all at once. Asking is cheaper than redoing.
- Separate doing from checking: the AI proposes, a person approves, and the result is checked again when it comes back.
- Small reversible things: the AI just does them and lists them with a Veto button. Anything that cannot be undone stops and waits for a person.
