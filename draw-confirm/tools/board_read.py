#!/usr/bin/env python3
"""board_read.py v1.1：讀畫圖確認板（通用標記板）的標記，印成「哪個來源、標到哪一塊、在圖上幾成位置、寫了什麼」；
要看圖時只切標記附近一小塊（--crop），不必看整張圖。純程式、不用 AI。
用法：python3 -I board_read.py <資料夾> [--crop]
  <資料夾> 放 marks.jsonl（每行一筆標記；也收 {"id","data"} 包起來的）、sources.jsonl、frames.jsonl（沒有的可省）；
  要切圖就把來源圖或影片那一格放 <資料夾>/img/<asset id>.jpg。
換算：每筆標記的 geo 記了圖在畫面上的位置（x,y,w,h），幾成位置＝(點 − 圖左上) ÷ 圖寬高，跟螢幕大小無關。
沒有 geo 時退回：圖從畫面頂端 58px 開始、寬＝畫面寬（板子 v3 的版面）。"""
import json, pathlib, sys

def load(p):
    out = {}
    if not p.exists():
        return out
    for ln in p.read_text(encoding='utf-8').splitlines():
        ln = ln.strip()
        if not ln.startswith('{'):
            continue
        o = json.loads(ln)
        d = o.get('data', o)
        out[o.get('id') or d.get('id')] = d
    return out

def main():
    a = sys.argv[1:]
    if not a:
        sys.exit(__doc__)
    D, crop = pathlib.Path(a[0]), '--crop' in a
    marks, srcs, geo, frames = (load(D / f'{n}.jsonl') for n in ('marks', 'sources', 'geo', 'frames'))
    if crop:
        from PIL import Image
        (D / 'crop').mkdir(exist_ok=True)
    for mid, m in sorted(marks.items(), key=lambda kv: kv[1].get('at', '')):
        if m.get('done'):
            continue
        sid = m.get('src') or (m.get('hash') or '').replace('#s=', '')
        s = srcs.get(sid, {})
        g = dict(m.get('geo') or geo.get(mid) or {}) or {'x': 0, 'y': 58, 'w': m['view'][0], 'h': None, 'guess': True}
        if not g.get('h') and s.get('w') and s.get('h'):
            g['h'] = g['w'] * s['h'] / s['w']
        fr = lambda x, y: [round((x - g['x']) / g['w'], 3), round((y - g['y']) / g['h'], 3)] if g.get('h') else None
        vt = (m.get('video') or [{}])[0].get('t') if m.get('video') else None
        print(f"■ {mid}｜{s.get('kind', '?')}「{s.get('title', sid or '沒有來源')}」｜{m.get('where', '')}" + (f'｜影片 {vt} 秒' if vt is not None else '') + ('｜位置是估的' if g.get('guess') else ''))
        img = None
        if crop:
            aid = s.get('asset')
            if s.get('kind') == 'video' and vt is not None:
                cand = [f for f in frames.values() if f.get('src') == sid]
                cand.sort(key=lambda f: abs(f.get('t', 0) - vt))
                aid = cand[0]['asset'] if cand else None
            p = D / 'img' / f'{aid}.jpg' if aid else None
            img = Image.open(p) if p and p.exists() else None
        for st in m.get('strokes', []):
            ar = st.get('around') or {}
            key = (ar.get('id') or ar.get('in') or '').replace('e-', '', 1)
            say = '、'.join(st.get('tags') or []) + ((('；' if st.get('tags') else '') + '「' + st['text'] + '」') if st.get('text') else '')
            b = st.get('box') or [0, 0, 0, 0]
            f0, f1 = fr(b[0], b[1]), fr(b[0] + b[2], b[1] + b[3])
            pos = f'圖上 {f0}–{f1}' if f0 else ''
            if st.get('kind') in ('arrow', 'move'):
                t = st.get('to') or {}
                tk = ((t.get('block') or t.get('el') or {}).get('id') or '').replace('e-', '', 1)
                tt = ((t.get('block') or t.get('el') or {}).get('text') or '')[:30]
                print(f"  第{st['n']}處 {'箭頭' if st['kind'] == 'arrow' else '摳搬'}：把［{key}］「{ar.get('text', '')[:30]}」搬到［{tk}］「{tt}」的{st.get('to_half') or '旁邊'}｜{say}｜{pos}")
            else:
                print(f"  第{st['n']}處 標示［{key or '沒有塊'}］「{ar.get('text', '')[:30]}」｜{say}｜{pos}")
            if img is not None and f0:
                W, H = img.size
                x0, y0, x1, y1 = f0[0] * W, f0[1] * H, f1[0] * W, f1[1] * H
                px, py = max(40, (x1 - x0) * .3), max(40, (y1 - y0) * .3)
                c = img.crop((int(max(0, x0 - px)), int(max(0, y0 - py)), int(min(W, x1 + px)), int(min(H, y1 + py))))
                c.thumbnail((480, 480))
                out = D / 'crop' / f"{mid}_{st['n']}.jpg"
                c.convert('RGB').save(out, quality=75)
                print(f'    切圖 {out}')

if __name__ == '__main__':
    main()
