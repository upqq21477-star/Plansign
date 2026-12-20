#!/usr/bin/env python3
"""從驗收通過的 v0.6 產生現行版（0.10）。只做「恰好出現一次」的定位替換，定位不到就停。
用法：python3 build.py base/Plansign_v0.6.html <輸出.html>
"""
import sys, hashlib, pathlib, json
here = pathlib.Path(__file__).parent
src_path, out_path = sys.argv[1], sys.argv[2]
BASE_SHA = '80b086e3cc7d799fd49078dd5b03831426259a4f83390e8fa5c1d30b01e6572c'
raw = pathlib.Path(src_path).read_bytes()
assert hashlib.sha256(raw).hexdigest() == BASE_SHA, '基準檔不是驗收通過的 v0.6'
html = raw.decode('utf-8')
sample = json.dumps(json.loads((here / 'samples' / 'sample_6題_開工前.json').read_text('utf-8')), ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
js = (here / 'additions.js').read_text('utf-8').replace('<<SAMPLE>>', sample)
css = (here / 'additions.css').read_text('utf-8')

def blocks(text):
    out, cur = [], None
    for line in text.split('\n'):
        if line.startswith('@@@'):
            if cur: out.append(cur)
            head = line[3:].strip().split(' ', 1)
            cur = {'kind': head[0], 'name': head[1] if len(head) > 1 else '', 'old': [], 'new': [], 'side': 'old'}
        elif cur is None:
            continue
        elif line == '===' and cur['side'] == 'old':
            cur['side'] = 'new'
        else:
            cur[cur['side']].append(line)
    if cur: out.append(cur)
    return out

errors = []
for b in blocks((here / 'patches.txt').read_text('utf-8').rstrip('\n')):
    old, new = '\n'.join(b['old']), '\n'.join(b['new'])
    if b['kind'] != 'rep': errors.append('不認得的指令 ' + b['kind']); continue
    n = html.count(old)
    if n != 1: errors.append(f"{b['name']}: 找到 {n} 處"); continue
    html = html.replace(old, new.replace('<<JS>>', js.rstrip('\n')).replace('<<CSS>>', css.rstrip('\n')))
if errors:
    print('\n'.join(errors)); sys.exit(1)
pathlib.Path(out_path).write_bytes(html.encode('utf-8'))
print('ok', len(html.encode('utf-8')), hashlib.sha256(html.encode('utf-8')).hexdigest())
