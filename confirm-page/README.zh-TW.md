# 確認頁：在手機上回答 AI 的問題

[English](README.md)

一個離線網頁檔。AI 把題目放進去，你在同一頁答完，複製固定格式的回覆貼回給 AI。

每一題都必須附：

1. **建議**（排第一，但不預選）；
2. **為什麼**，以及把握高／中／低和依據；
3. **這個建議什麼情況會錯**；
4. **每個選項選了會怎樣**。

不能撤回的事（刪除、公開、對外送出、付費）標紅，而且每件都要你按「我明確同意」。沒否決不算同意。

## 試用

用任何瀏覽器打開 [`example.html`](example.html)（中文）或 [`example.en.html`](example.en.html)（英文），手機或電腦都可以。不用安裝、不連網、資料不離開裝置。

## 搭配 AI 使用

1. 把 [`prompt.zh-TW.md`](prompt.zh-TW.md) 貼進 AI 的指示（完整欄位看 [`format.zh-TW.md`](format.zh-TW.md)）。AI 可以用 `node tools/check.js 資料.json` 先自己檢查頁面資料。
2. 把資料變成頁面，三種方法選一種：
   - **一個連結（手機最方便）：** `python3 tools/make_link.py 資料.json` 印出一個連結，點了就開頁。資料放在連結的 `#` 後面，瀏覽器不會把這段送到網站伺服器。
   - **一個檔案：** `python3 tools/make_page.py plansign-confirm.html 資料.json 輸出.html`，把輸出的檔傳過去。
   - **貼上：** 打開 `plansign-confirm.html`，貼上資料。
3. 作答、按「複製回覆」、貼回給 AI。

連結適合純文字頁，約 8,000 字以內（6 題的頁約 5,000 字）；超過工具會警告並停下，改用檔案。連結要有地方放 `plansign-confirm.html`，預設是本倉庫的 GitHub Pages（用 `--base` 換）。

## 檔案

| 檔案 | 是什麼 |
|---|---|
| `plansign-confirm.html` | 只有確認頁的精簡版（v0.10，約 14 萬位元組）。出確認頁用這個 |
| `Plansign.html` | 完整版（約 37 萬位元組）：確認頁加任務模式。沒放頁面資料就是任務模式，見 [`../task-pack/`](../task-pack/) |
| `example.html`／`example.en.html` | 做好的範例：中文 6 題、英文 4 題 |
| `format.zh-TW.md`／`format.md` | 資料格式 `plansign-page/1` 和回覆格式 |
| `acceptance-v0.10.zh-TW.md` | 驗收紀錄；舊版 `acceptance-v0.9.zh-TW.md` |
| `prompt.zh-TW.md`／`prompt.md` | 可以直接貼給任何 AI 的指示：教它出頁、讀回覆 |
| `tools/` | 建置程式、檢查程式（`check.js`）、產頁程式（`make_page.py`）、產連結程式（`make_link.py`）、測試、樣本、證據 |

## 重建與測試

```
cd tools
python3 build.py base/Plansign_v0.6.html /tmp/Plansign.html             # 要跟 ../Plansign.html 逐位元相同
python3 build_lite.py base/Plansign_v0.6.html /tmp/plansign-confirm.html # 要跟 ../plansign-confirm.html 逐位元相同
node test.js ../Plansign.html /tmp/out                                   # 要有 Node 和 Playwright
node test.js ../plansign-confirm.html /tmp/out-lite
```

每次推送改到 `confirm-page/`，GitHub 會自動跑這兩步。最近一次本機跑（2026-12-20，Chromium 158，模擬 390×844 手機）：27／27 組、474 項通過，測的是哪個檔看 `tools/evidence/results.json` 裡的指紋。真手機還沒測。

## 已知限制

看 [`format.zh-TW.md`](format.zh-TW.md) 和 [`format.md`](format.md) 結尾。這個頁面擋不住 AI 做超出範圍的事，只負責把你同意了什麼記清楚。
