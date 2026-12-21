#!/usr/bin/env python3
"""build_board.py v1.2：畫圖確認板 v3（通用標記板）建置。
把 board.src.html 和標記層 snap_mark.js（整份塞進去，不改它的程式）組成一頁。
用法：python3 -I build_board.py --src <board.src.html> --snap <snap_mark.js> --out <輸出.html> [--old <舊版頁>] [--public]
      python3 -I build_board.py --snap <snap_mark.js> --export-snap <輸出.js>     只輸出公開版標記層
  --old：首頁最下面「舊版」連結指到哪（預設 draw-confirm.html）。
  --public：通用版——畫面文字的「Claude」換成「AI」（@@CLAUDE@@ 標的入口除外），標記層開頭的內部改版說明換成一段通用說明；程式碼不動。
頁首註解記標記層版本和雜湊，對得出是哪一版。"""
import hashlib, pathlib, re, sys

HEAD = """/* snap_mark.js %s — pause-and-mark layer / 暫停標記層（MIT, part of Plansign）
   Add this one file to any web page. A "Pause" button freezes the screen; then circle, draw arrows, or lift a block and drag it,
   with a note beside each mark; "Save" stores coordinates and text (no screenshots, no AI). Video on the page is paused and its time recorded.
   整份貼進任何網頁的 <script> 就能用：按「暫停」定格，圈、拉箭頭、摳一塊拖到別處，每一處旁邊寫說明；存的是座標和文字，不產生圖、不用 AI。
   Settings (all optional): window.SNAP_CFG = {page, ver, coll, where:()=>'', heads, blocks, side:'right|left', chips:[], moveChips:[], extra:(mark)=>({}), onDone:(marks)=>''}
   Storage: this device (localStorage); inside a claude.ai artifact with a database it also writes <coll>/<id>. Otherwise use "Copy all". */"""

def arg(a, k, d=None):
    if k in a:
        i = a.index(k); v = a[i + 1]; del a[i:i + 2]; return v
    return d

def public_snap(js, ver):
    js = re.sub(r'Claude(?![A-Za-z])', 'AI', js)
    return re.sub(r'^\s*/\*.*?\*/', lambda m: HEAD % ver, js, count=1, flags=re.S)

def main():
    a = sys.argv[1:]
    pub = '--public' in a
    if pub: a.remove('--public')
    snap, src, out, old, exp = arg(a, '--snap'), arg(a, '--src'), arg(a, '--out'), arg(a, '--old', 'draw-confirm.html'), arg(a, '--export-snap')
    if not snap or not (exp or (src and out)):
        sys.exit(__doc__)
    js = pathlib.Path(snap).read_text(encoding='utf-8')
    if '</script' in js.lower():
        sys.exit('✗ snap_mark.js 裡有 </script，不能直接塞進頁面')
    ver = (re.search(r'snap_mark\.js (v[\d.]+)', js) or [None, '?'])[1]
    if exp:
        pathlib.Path(exp).write_text(public_snap(js, ver), encoding='utf-8'); print(f'OK {exp}（公開版標記層 {ver}）'); return
    if pub:
        js = public_snap(js, ver)
    sha = hashlib.sha256(js.encode()).hexdigest()[:12]
    page = pathlib.Path(src).read_text(encoding='utf-8').replace('/*@@SNAP@@*/', js).replace('@@OLD@@', old)
    if pub:
        page = re.sub(r'Claude(?![A-Za-z])', 'AI', page)
    page = page.replace('@@CLAUDE@@', 'Claude')  # 「交給 Claude」入口：公開版也保留 Claude 這個名字
    page = page.replace('<!-- @@VERSION@@ -->', f'<!-- 畫圖確認板 v3.2 通用標記板{"（公開版）" if pub else ""}｜標記層 snap_mark.js {ver} sha {sha} -->')
    pathlib.Path(out).write_text(page, encoding='utf-8')
    print(f'OK {out}（{len(page.encode()):,} 位元組；標記層 {ver} {sha}{"；公開版" if pub else ""}）')

if __name__ == '__main__':
    main()
