#!/usr/bin/env python3
"""Turn page data into one link that opens the confirm page. / 把頁面資料變成一個連結，點了就開確認頁。

Usage / 用法:
  python3 make_link.py <page.json> [--base URL]

The data goes after "#" in the link, so it is never sent to the web server.
資料放在連結的「#」後面，不會送到網站伺服器。
--base is where plansign-confirm.html is hosted. Default: the GitHub Pages copy of the repo
this file was cloned from (read from `git remote get-url origin`), or $PLANSIGN_BASE if set.
--base 是放 plansign-confirm.html 的網址。預設：從 git remote 推出本倉庫的 GitHub Pages 網址，或環境變數 PLANSIGN_BASE。
Prints the link, its length, and the same sha1 fingerprint as make_page.py.
"""
import sys, json, zlib, base64, hashlib, argparse, pathlib, os, re, subprocess


def default_base():
    if os.environ.get('PLANSIGN_BASE'):
        return os.environ['PLANSIGN_BASE']
    try:
        url = subprocess.run(['git', 'remote', 'get-url', 'origin'], cwd=pathlib.Path(__file__).parent,
                             capture_output=True, text=True, timeout=5).stdout.strip()
    except Exception:
        url = ''
    m = re.search(r'github\.com[:/]([^/]+)/([^/.]+)', url)
    if not m:
        return None
    repo = m.group(2)
    if repo.lower() == 'plansign':
        repo = 'Plansign'  # GitHub Pages paths are case-sensitive; a lowercase clone URL would give a 404 link
    return f'https://{m.group(1).lower()}.github.io/{repo}/confirm-page/plansign-confirm.html'


DEFAULT_BASE = default_base()
SAFE_LEN = 8000  # many chat apps and phones cut longer links / 很多聊天軟體會截斷更長的連結

ap = argparse.ArgumentParser()
ap.add_argument('page')
ap.add_argument('--base', default=DEFAULT_BASE)
a = ap.parse_args()
if not a.base:
    sys.exit('no --base and no GitHub remote found; pass --base <URL of plansign-confirm.html> / 找不到網址：請加 --base')
d = json.loads(pathlib.Path(a.page).read_text('utf-8'))
body = json.dumps(d, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
c = zlib.compressobj(9, zlib.DEFLATED, -15)  # raw deflate, read by the page's DecompressionStream('deflate-raw')
packed = base64.urlsafe_b64encode(c.compress(body) + c.flush()).decode('ascii').rstrip('=')
link = a.base.split('#')[0] + '#p=' + packed
print(link)
core = {k: v for k, v in d.items() if k != 'result'}
print('sha1:' + hashlib.sha1(json.dumps(core, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode('utf-8')).hexdigest(), file=sys.stderr)
print(f'length: {len(link)}', file=sys.stderr)
if len(link) > SAFE_LEN:
    print(f'warning: longer than {SAFE_LEN} characters; some apps may cut it. Send the HTML file (make_page.py) instead, '
          f'or remove embedded images. / 警告：超過 {SAFE_LEN} 字，有些軟體會截斷；改傳檔案（make_page.py）或拿掉內嵌圖。', file=sys.stderr)
    sys.exit(2)
