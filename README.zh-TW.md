# Plansign

**讓 AI 先問再做，而且問得好。在手機上回答。**

[English](README.md) · MIT 授權 · 狀態：早期（v0.11），還沒有外部使用者實測

AI 需要你做決定時，Plansign 把問題做成一頁，手機就能答。每一題都必須附：**建議、理由、把握多少、這個建議什麼情況會錯、每個選項選了會怎樣**。不能撤回的事標紅，而且每件都要你明確同意，沒否決不算同意。你複製一段固定格式的回覆貼回去，AI 讀得準。

核可過的工作可以打成**任務包**：能單獨看懂的交接單，另一個 AI 不用讀前面的對話就能接手。

## 十秒試用

**手機直接開：**[線上中文範例](https://upqq21477-star.github.io/Plansign/confirm-page/example.html)（不會傳送任何資料，答案留在頁面裡，直到你複製）。

或下載 [`confirm-page/example.html`](confirm-page/example.html)（中文）或 [`confirm-page/example.en.html`](confirm-page/example.en.html)（英文），用任何瀏覽器打開。不用安裝、不用帳號、不連網。

## 資料夾

| 資料夾 | 是什麼 | 狀態 |
|---|---|---|
| [`confirm-page/`](confirm-page/) | 確認頁：一個離線網頁檔，加上資料格式 `plansign-page/1` | 可用；模擬手機測試通過 |
| [`task-pack/`](task-pack/) | 把確認頁和回覆變成任務包，交給另一個 AI 接手（`plansign-pack/1`） | `tools/make_pack.js`，只讀確認頁的產出檔 |
| [`draw-confirm/`](draw-confirm/) | 畫圖確認板：在圖或影片畫面上圈問題、自動編號，AI 出圖前先回述意圖和可行性（綠黃紅） | 早期（v2）；在 Claude artifact 裡可直接分析，其他瀏覽器可離線標記 |
| [`docs/`](docs/) | 為什麼要做、從真實失敗學到的規則（[英文](docs/en/)） | — |

## 搭配你的 AI 使用

1. 把 [`confirm-page/prompt.zh-TW.md`](confirm-page/prompt.zh-TW.md) 貼進 AI 的指示。它告訴 AI 什麼時候該問、頁面怎麼寫、你的回覆怎麼讀。
2. AI 給你一個連結或檔案。在手機上答完，按「複製回覆」，貼回去。

各部分怎麼接：[ARCHITECTURE.md](ARCHITECTURE.md)（英文）。

## 為什麼不直接聊天就好？

- 聊天裡問題一題一題來，會漏答，之後也找不回來。
- 自由文字的回答，下一個 AI 很難讀對。
- 規格先行的工具（Spec Kit、OpenSpec）是給工程師在終端機用的；Plansign 是給要做決定的人，在手機上用的。

## 已知限制（老實列出）

- 回覆還是要自己貼回給 AI。開頁已經可以一點就開：AI 給連結（`confirm-page/tools/make_link.py`）。
- 這個頁面擋不住 AI 做超出範圍的事；真正的擋法在執行 AI 的工具本身。
- 確認頁有英文和繁體中文介面（頁面資料寫 `"lang": "en"` 就是英文）。任務模式目前只有中文。

## 授權

[MIT](LICENSE)
