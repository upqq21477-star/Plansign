# 03 Lessons learned (real failures turned into rules)

[中文](../03_使用心得.md)

Every rule below comes from something that actually went wrong.

| # | Rule | What happened |
|---|---|---|
| 1 | Pages are always generated from data, never written by hand | Hand-written pages looked different three times; the person did not recognise them as pages to answer |
| 2 | If a person must decide, show a page; never ask in plain chat | Happened 7+ times; it has to be a gate, not a good intention |
| 3 | Keep pages short: the first question within 3 phone screens, one topic per page | Pages once grew to 15–19 phone screens |
| 4 | Content cannot change while being answered; every page carries a version fingerprint | After edits nobody knew which version an answer referred to |
| 5 | Plain language, no codes; explain any internal term the first time; let another model test-read the page | Pages full of codes were unreadable |
| 6 | Every question has four parts: recommendation, why, when it would be wrong, what each option leads to | With options alone, people did not know what would happen |
| 7 | Each question must stand alone (no unexplained "this"); never ask the same thing twice | Repeated questions made the person feel unheard |
| 8 | Don't ask about small things: do them, list them, add a Veto button | Too many questions led to fatigue and careless answers |
| 9 | After answering, show the result at the top of the same page | People could not find where the result went |
| 10 | Approved content is never rewritten; changes go through a proposal and the old version is kept | Summaries of summaries drifted from the original meaning |
| 11 | Estimate cost from real past records, not from the AI's guess | AI cost estimates were 2–4× too low |
| 12 | Never paste the same "what this changes" text under several questions | Copy-pasted explanations explain nothing |
| 13 | The recommended option is listed first but never pre-selected | Pre-selection makes people submit without reading |
| 14 | Fixed reply format: page name and round first, one line per question with its short name, version last | Programs must be able to tell which page and question a reply belongs to |
