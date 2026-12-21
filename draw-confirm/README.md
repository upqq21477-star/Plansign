# Draw-confirm board / 畫圖確認板

Circle problems on an image or a video frame, get a numbered note for each, and let the AI say what it understood **before** anything is generated. Image generation costs far more than analysis, so lock the intent first.

在圖片或影片畫面上圈出問題，每圈自動編號、寫備註，讓 AI 在出圖**之前**先回述它理解的意圖。出圖比分析貴得多，所以先把意圖鎖定。

![Explanation tab](screenshot-explain.png)

*Screenshot: a made-up picture, three circles, and a sample AI reply (mocked) on the explanation tab. 截圖：自製示範圖、三個圈、示範用的 AI 回覆。*

## New: markup board (v3) / 新：通用標記板（v3）

Try it: open `draw-confirm/markup-board.html` on this repository's GitHub Pages site (same address as the links in the main README, plus `draw-confirm/markup-board.html`).

`markup-board.html` — point at what needs changing on **any web page, image or video**, without screenshots. Open a source, tap **暫停 (Pause)** top-right, then circle a spot, draw an arrow, or lift a block and drag it where it should go. A note box opens right beside each mark; after you confirm, only the mark and its number remain. **儲存 (Save)**, then **啟動 (Resume)**. **結算 (Wrap up)** lists every sheet and mark. Resuming with unsaved marks warns you first.

`markup-board.html`：在**任何網頁、圖片、影片**上直接指出要改的地方，不用截圖。打開一個來源，按右上角「暫停」，圈、拉箭頭、或把一塊摳起來拖到要放的位置；每一處旁邊直接打說明，確認後只剩標示和編號。「儲存」後「啟動」恢復，「結算」看全部。沒存就啟動會先警告。

What gets saved is **coordinates and text, not pictures**: for a web snapshot, which block you marked (its stable id and text) and where inside the picture (as fractions, so phone and desktop agree). An AI reading the marks needs no image at all for most of them; for photos and video frames it only needs a small crop around each mark (`tools/board_read.py --crop`).
存的是**座標和文字**：網頁快照會記你標到哪一塊（固定編號和上面的字）、在圖上的幾成位置，手機電腦換算一致。讀標記的 AI 多半不用看圖；照片和影片只切標記附近一小塊。

| Source / 來源 | How / 怎麼放 | What is recorded / 記什麼 |
|---|---|---|
| Image 圖片 | ＋ 圖片, pick a file | position in the picture |
| Video 影片 | ＋ 影片, pick a file; pause where needed | the second, position in the frame (inside a Claude artifact also a small still of that frame) |
| Web page 網頁 | ＋ 網頁 → pick a snapshot: `snap.jpg` + `elements.json` from `tools/board_snap.js`, or just a full-page screenshot | the block (id + text) and position; screenshot only: position |

Limits (verified from the platform rules, not by trying every site): a page cannot embed other sites or YouTube, so web pages come in as snapshots and YouTube as a screen recording or screenshot. Outside a Claude artifact, marks stay on the device: use **複製全部 (Copy all)** in 結算 and paste into any AI chat.
限制：頁面不能嵌入別的網站和 YouTube，所以網頁用快照、YouTube 用錄影或截圖。不在 Claude artifact 裡時標記只存在這台裝置，用結算裡的「複製全部」貼給任何 AI。

**Use it with Claude / 接 Claude**: outside Claude, the home screen shows **交給 Claude ↗** once you have marks; it opens a new Claude chat with the marks filled in. To make marks sync by themselves, have Claude publish the board as an artifact: steps and a paste-in prompt in [`use-with-claude.md`](use-with-claude.md).
不在 Claude 裡時，有標記首頁就會出「交給 Claude ↗」，開新對話、內容填好；要標記自動同步，請 Claude 把板子發布成 artifact，步驟和整段可貼的話在 [`use-with-claude.md`](use-with-claude.md)。

- `snap-mark.js`: the marking layer on its own. Add it to any page of yours with one `<script>`; settings are listed at the top of the file. 標記層本身，一個 `<script>` 就能裝進你自己的網頁。
- `tools/board_snap.js <page.html|url|screenshot> <out-dir> [--open]`: phone-width snapshot + element table (Node + Playwright). `--open` expands collapsed sections first.
- `tools/board_read.py <dir> [--crop]`: turns saved marks into one line per mark (source, block, position, note).
- `tools/build_board.py`, `tools/test_board.js`: rebuild and test (CI checks the rebuild is byte-identical; 52 checks in phone-size Chromium, mocked cloud). Not yet verified on a real phone: video stills and uploads inside an artifact. A real Android phone has saved a mark to an artifact database.

The older board below (`draw-confirm.html`, circle → ask the AI → lock the intent before generating images) is unchanged; the new board links to it.
下面是舊版（`draw-confirm.html`，圈圖→問 AI→出圖前鎖意圖），沒有改，新板子首頁最下面有連結。

## How it works / 怎麼用

1. Load an image, or a video and grab a frame. 放圖；影片停在某一格按「抓這一格來畫」。
2. Tap **畫筆** (pen) to draw. Pen is off by default so scrolling never draws. 預設不能畫，按「畫筆」才畫，避免滑動誤畫。
3. Each circle gets a number. Tap a number to edit its note or delete it. 每圈自動編號；點編號改備註或刪除。
4. **請 Claude 分析**: a quick model first rates the difficulty, then a normal or stronger model answers (short for easy, detailed for hard). 先用快速模型判難度，簡單的快答、難的細答。
5. The explanation tab shows the image on top with numbers coloured by feasibility — green high, yellow hard / may deform, red difficult. Tap a number to see its close-up, what the AI saw, its judgement, plan, confidence and likely failures. 說明分頁：上方是圖，編號綠黃紅；點編號才展開那一號的特寫和說明。
6. Correct anything it got wrong and re-analyse, then **鎖定意圖** (lock). The page gives copy-ready text and a generation brief. 寫修正再分析；對了就鎖定，可複製出圖指示。

## Where it works / 在哪裡能用

- **Inside a Claude artifact** (claude.ai): the page asks Claude directly (`sample` capability, max 4 images per call: one full image plus a sheet of close-ups) and can save locks to the artifact database. 放在 Claude 的 artifact 裡：頁面直接問 Claude，鎖定可存雲端。
- **Any other browser**: drawing, numbering and notes work offline; analysis falls back to "copy text + long-press to save the marked image" so you can paste both into any AI chat. 一般瀏覽器：畫圈、編號、備註都能用；分析改成複製文字加存圖，貼給任何 AI。

## Status / 狀態

- Verified in a phone-size Chromium (Pixel 7): pen toggle, numbering, tap-to-edit/delete, empty-note warning, 4-image limit, explanation tab, video frame grab, offline fallback. Claude replies were mocked in tests.
- Real Claude analysis on a phone: first round tried by the owner (v1); v2 not yet re-tried.
