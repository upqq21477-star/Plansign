#!/usr/bin/env python3
"""產生精簡確認頁（只有確認頁模式，約完整版三分之一大小）。
共用的工具函式和樣式在建置時從 base/Plansign_v0.6.html 取出，不另存一份，所以只有一個來源。
用法：python3 build_lite.py base/Plansign_v0.6.html <輸出.html>
"""
import sys, hashlib, pathlib, json
here = pathlib.Path(__file__).parent
src_path, out_path = sys.argv[1], sys.argv[2]
BASE_SHA = '80b086e3cc7d799fd49078dd5b03831426259a4f83390e8fa5c1d30b01e6572c'
raw = pathlib.Path(src_path).read_bytes()
assert hashlib.sha256(raw).hexdigest() == BASE_SHA, '基準檔不是驗收通過的 v0.6'
base = raw.decode('utf-8')

def one(text, a, b, name, limit=None):
    # 只認第一次出現；limit 有給時必須落在 limit 之前（底板的程式裡另有一份頁面字串，不能取到那份）
    i = text.find(a); assert i >= 0 and (limit is None or i < limit) and (limit is not None or text.count(a) == 1), name + '：開頭定位失敗'
    j = text.find(b, i); assert j >= 0, name + '：結尾找不到'
    return text[i:j]

S0 = base.find('<script>', base.find('<script id="embedded"'))
head = one(base, '<!doctype html>', '<style>', '頁首', S0)
css = one(base, '<style>', '</style>', '樣式', S0)[len('<style>'):]
header = one(base, '<header>', '</header>', '頁首列', S0) + '</header>'
main_js = base[S0 + len('<script>'):]
helpers = one(main_js, "'use strict';", '// Goal and reason belong to the plan.', '共用工具')
# 共用工具裡兩處中文字給英文頁用（中文頁照舊）
for old, new in [("btn('close',ic('close'),'icon','','aria-label=\"關閉\"')", "btn('close',ic('close'),'icon','',`aria-label=\"${T('關閉')}\"`)"),
                 ("${esc(b||'尚未提供')}", "${esc(b||T('尚未提供'))}")]:
    assert helpers.count(old) == 1, '共用工具定位失敗：' + old
    helpers = helpers.replace(old, new)

def sample(name):
    return json.dumps(json.loads((here / 'samples' / name).read_text('utf-8')), ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
js = (here / 'additions.js').read_text('utf-8').replace('<<SAMPLE>>', sample('sample_6題_開工前.json'))
lite = (here / 'lite.js').read_text('utf-8').replace('<<SAMPLE_EN>>', sample('sample_en_start.json'))
add_css = (here / 'additions.css').read_text('utf-8')
ver = '0.10'
head = head.replace('<title>Plansign 0.6 · 任務確認</title>', f'<title>Plansign {ver} · 確認頁</title>')
header = header.replace('<span class="version">0.6</span>', f'<span class="version">{ver}</span>')
assert f'Plansign {ver} · 確認頁' in head and f'>{ver}</span>' in header, '版號替換失敗'
body = f'''<body>
{header}
<div id="intro" class="frame intro"></div>
<div id="track"></div>
<main class="frame" id="main"></main>
<div id="foot"></div>
<div id="toast" role="status" hidden></div>
<dialog id="dlg" aria-labelledby="dt"><div id="dh"></div><div id="dc"></div><div id="err" hidden role="alert"></div><div id="df"></div></dialog>
<script id="pagedata" type="application/json"></script>
<script>
{helpers.rstrip()}
{js.rstrip()}
{lite.rstrip()}
</script></body></html>
'''
html = head + '<style>' + css.rstrip('\n') + '\n' + add_css.rstrip('\n') + '\n</style>\n</head>\n' + body
pathlib.Path(out_path).write_bytes(html.encode('utf-8'))
print('ok', len(html.encode('utf-8')), hashlib.sha256(html.encode('utf-8')).hexdigest())
