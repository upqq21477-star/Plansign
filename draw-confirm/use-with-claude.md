# Use the markup board with Claude / 在 Claude 裡用標記板

Two ways. A needs nothing installed. B makes the board work the way we use it ourselves: marks reach Claude by themselves, and Claude marks each one as handled.

兩種接法。A 什麼都不用裝；B 跟我們自己用的方式一樣：標記自動送到 Claude，Claude 改完會在每一筆標「已處理」。

## A. Hand the marks to Claude (no setup) / 標完交給 Claude（不用裝）

1. Open `markup-board.html` in any browser and mark what you want changed. 在任何瀏覽器打開 `markup-board.html`，照平常標。
2. Go back to the board's home screen. A blue box says how many marks are not handed over yet. 回到首頁，會看到藍框「有幾張、幾處標記還沒交出去」。
3. Tap **交給 Claude ↗**. A new Claude chat opens with the marks already filled in. Tap send. 按「交給 Claude ↗」，會開一個新的 Claude 對話，內容已經填好，按送出。
4. If there are too many marks for a link, the board copies them first and the new chat opens with a short line. Paste, then send. 標記太多塞不進連結時，會先幫你複製，新對話打開後，在輸入框最後貼上再送出。

Limit: Claude gets the text and the positions (as fractions of the picture), not your picture. If it needs to see the picture, attach the same image in that chat.
注意：Claude 只拿到文字和位置比例，看不到你的圖；要它看圖，在同一個對話附上同一張圖。

The link uses `claude.ai/new?q=…`, which fills in the message without sending it. This works on claude.ai today according to several public reports; it is not an official, documented API and may change. If the chat opens empty, use **複製** in the same box and paste.
連結用的是 `claude.ai/new?q=…`（打開時填好、不自動送出）。多個公開來源說現在可用，但不是官方文件寫的功能，可能會變；打開是空的就按同一框的「複製」再貼上。

## B. Install it inside Claude (marks sync) / 裝進 Claude（標記自動同步）

Needs a Claude plan where Claude can publish artifacts that keep data (a database). We use it this way ourselves; we have not checked every plan.
需要 Claude 能發布「有資料庫的 artifact」。我們自己這樣用；不是每種方案都確認過。

1. Download `markup-board.html` from this folder. 下載這個資料夾裡的 `markup-board.html`。
2. Open a new Claude chat, attach the file, and paste this whole block: 開新的 Claude 對話，附上這個檔案，貼上下面整段：

```
Publish the attached markup-board.html as an artifact exactly as it is. Do not rewrite or rebuild it.
It needs a database (collections "marks" and "sources") and file uploads; turn both on.
Send me the link. After that:
- When I say "done marking", read every record in "marks" that is not done: "where" is the source,
  each item in "strokes" is one spot (position as fractions 0-1 of the picture, plus my text), "note" is my comment.
- Change what each spot asks for. Then write done: true and a one-line "reply" on that record, so the board shows it as handled.
- If I add a web page source (status "wait") and you cannot capture that page, tell me, and I will add a screenshot with "+ 圖片" instead.
```

```
請把附件 markup-board.html 原封不動發布成 artifact，不要改寫、不要重做。
它要用資料庫（集合 marks、sources）和上傳檔案，兩個都幫它開。
發布好給我連結。之後的用法：
- 我說「標好了」，你讀 marks 裡還沒處理的每一筆：where 是哪個來源，strokes 每一項是一處（位置是圖上的比例 0 到 1，加上我寫的字），note 是我的說明。
- 照每一處改。改完在那一筆寫 done: true 和一句話的 reply，板子上就會顯示「已處理」。
- 我加「網頁」來源（狀態 wait）而你拍不到那個網頁時，跟我說，我改用「＋ 圖片」放截圖。
```

3. Open the link Claude gives you. Add an image, a video or a web snapshot, tap **暫停 (Pause)** top-right, and mark. 打開 Claude 給的連結，加圖片、影片或網頁快照，按右上「暫停」開始標。
4. When you are done, say "done marking" (標好了) in the same chat. 標完在同一個對話說「標好了」。

Success: Claude's reply lists each of your marks, and they show **已處理 (handled)** in the board's 結算 list.
If Claude says it cannot use a database here, your plan or app does not have that feature: use A.

成功：Claude 回覆裡逐一列出你的標記，板子「結算」清單裡顯示「已處理」。
失敗：Claude 說這裡不能用資料庫，代表你的方案或 app 沒有這個功能，改用 A。
