# Draw-confirm board / 畫圖確認板

Circle problems on an image or a video frame, get a numbered note for each, and let the AI say what it understood **before** anything is generated. Image generation costs far more than analysis, so lock the intent first.

在圖片或影片畫面上圈出問題，每圈自動編號、寫備註，讓 AI 在出圖**之前**先回述它理解的意圖。出圖比分析貴得多，所以先把意圖鎖定。

![Explanation tab](screenshot-explain.png)

*Screenshot: a made-up picture, three circles, and a sample AI reply (mocked) on the explanation tab. 截圖：自製示範圖、三個圈、示範用的 AI 回覆。*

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
