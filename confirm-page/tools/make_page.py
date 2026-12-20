#!/usr/bin/env python3
"""把一份頁面資料放進 Plansign 固定頁，產生可直接開啟的確認頁。
用法：python3 make_page.py <Plansign_v0.9.html> <頁面資料.json> <輸出.html>
印出的指紋和頁面「複製回覆」最後一行的 sha1 相同。
"""
import sys, json, hashlib, pathlib
shell, data, out = (pathlib.Path(p) for p in sys.argv[1:4])
d = json.loads(data.read_text('utf-8'))
html = shell.read_text('utf-8')
mark = '<script id="pagedata" type="application/json"></script>'
assert html.count(mark) == 1, '固定頁裡找不到空的頁面資料區塊'
body = json.dumps(d, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
out.write_text(html.replace(mark, mark[:-9] + body + '</script>'), 'utf-8')
core = {k: v for k, v in d.items() if k != 'result'}
print('sha1:' + hashlib.sha1(json.dumps(core, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode('utf-8')).hexdigest())
