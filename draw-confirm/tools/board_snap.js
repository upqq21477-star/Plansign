/* board_snap.js v1.1：給畫圖確認板（通用標記板）拍「網頁快照＋位置表」，純程式、不用 AI。需要 Node 和 Playwright。
   Take a phone-width full-page snapshot plus an element table for the markup board.
   用法：node board_snap.js <網頁檔.html | 網址 | 截圖.png/.jpg> <輸出資料夾> [--width 390] [--open]
     網頁：整頁截圖 snap.jpg，加位置表 elements.json（每一塊的位置、標籤、前 60 字、固定編號、是不是「看得出是一塊」cd）。
     --open：先把所有收起的 <details> 打開再拍。
     截圖檔（拿不到網頁原檔時）：只轉成 snap.jpg，位置表是空的，標記只記座標。
   用在板子：首頁「＋ 網頁」→「或選快照檔」，選 snap.jpg 和 elements.json。
   固定編號：元素有 id 就用 id；沒有就用「標籤＋在父層第幾個」的路徑，同一份網頁重拍編號不變。*/
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), crypto = require('crypto');
(async () => {
  const a = process.argv.slice(2), flag = k => { const i = a.indexOf(k); if (i < 0) return null; const v = a[i + 1]; a.splice(i, 2); return v; };
  const open = a.includes('--open'); if (open) a.splice(a.indexOf('--open'), 1);
  const W = +(flag('--width') || 390); const [src, out] = a;
  if (!src || !out) { console.error('用法：node board_snap.js <網頁檔|網址|截圖> <輸出資料夾> [--width 390] [--open]'); process.exit(2); }
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const isImg = /\.(png|jpe?g|webp)$/i.test(src);
  if (isImg) {
    const p = await (await b.newContext({ viewport: { width: 800, height: 600 } })).newPage();
    const data = fs.readFileSync(src).toString('base64'), mime = /png$/i.test(src) ? 'image/png' : /webp$/i.test(src) ? 'image/webp' : 'image/jpeg';
    const r = await p.evaluate(async ([d, m]) => { const i = new Image(); i.src = 'data:' + m + ';base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); return { w: c.width, h: c.height, j: c.toDataURL('image/jpeg', 0.85).split(',')[1] }; }, [data, mime]);
    fs.writeFileSync(path.join(out, 'snap.jpg'), Buffer.from(r.j, 'base64'));
    const t = { v: 1, src: path.basename(src), at: new Date().toISOString(), W: r.w, H: r.h, scale: 1, n: 0, c: [], hash: crypto.createHash('sha256').update(fs.readFileSync(src)).digest('hex').slice(0, 12), note: '外部截圖，沒有位置表' };
    fs.writeFileSync(path.join(out, 'elements.json'), JSON.stringify(t));
    console.log(`OK 截圖 ${r.w}×${r.h}，沒有位置表 → ${out}`); await b.close(); return;
  }
  const url = /^https?:/.test(src) ? src : 'file://' + path.resolve(src);
  const ctx = await b.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(600);
  if (open) { await p.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true)); await p.waitForTimeout(200); }
  await p.evaluate(() => document.querySelectorAll('.snp-col,.snp-ov,.snp-list').forEach(e => e.remove()));
  const t = await p.evaluate(() => {
    const KEEP = /^(H[1-6]|A|BUTTON|LI|TR|TD|TH|IMG|SVG|CANVAS|VIDEO|SUMMARY|DETAILS|LABEL|INPUT|SELECT|TEXTAREA|FIGURE|TABLE|NAV|HEADER|FOOTER|ARTICLE|SECTION|P)$/;
    const CLEAR = /rgba\(0, 0, 0, 0\)|transparent/; const sx = scrollX, sy = scrollY; let n = 0;
    const own = e => { let s = ''; e.childNodes.forEach(c => { if (c.nodeType === 3) s += c.textContent; }); return s.replace(/\s+/g, ' ').trim(); };
    const keep = e => { if (e.id) return true; if (KEEP.test(e.tagName)) return true; const cs = getComputedStyle(e); if (parseFloat(cs.borderTopWidth) > 0 || cs.boxShadow !== 'none' || !CLEAR.test(cs.backgroundColor)) return true; return own(e).length > 0; };
    const key = e => { if (e.id) return e.id; const ps = []; for (let c = e; c && c !== document.body; c = c.parentElement) { if (c.id) { ps.unshift(c.id); break; } let i = 0, s = c; while ((s = s.previousElementSibling)) if (s.tagName === c.tagName) i++; ps.unshift(c.tagName.toLowerCase() + i); } return ps.join('.'); };
    const root = { c: [] };
    const walk = (e, par) => {
      for (const c of e.children) {
        if (/^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT|HEAD)$/.test(c.tagName)) continue;
        const cs = getComputedStyle(c); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const r = c.getBoundingClientRect(); let me = par;
        if (r.width >= 6 && r.height >= 6 && keep(c) && n < 800) {
          const cs2 = getComputedStyle(c), cd = parseFloat(cs2.borderTopWidth) > 0 || cs2.boxShadow !== 'none' || !CLEAR.test(cs2.backgroundColor);
          me = { k: key(c), t: c.tagName.toLowerCase(), cd: cd ? 1 : 0, x: Math.round(r.left + sx), y: Math.round(r.top + sy), w: Math.round(r.width), h: Math.round(r.height), tx: (c.tagName === 'IMG' ? c.alt : c.innerText || c.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60), c: [] };
          par.c.push(me); n++;
        }
        if (/^(SVG|CANVAS|VIDEO|IMG)$/i.test(c.tagName)) continue; walk(c, me);
      }
    };
    walk(document.body, root);
    const W = document.documentElement.scrollWidth, H = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
    const prune = o => { o.c.forEach(prune); if (!o.c.length) delete o.c; };
    root.c.forEach(prune); return { W: innerWidth, H, n, c: root.c, wide: W > innerWidth + 2 };
  });
  /* 太長的頁面降解析度，手機才解得開（上限約 1,200 萬像素） */
  const scale = Math.max(0.5, Math.min(2, Math.sqrt(12e6 / (t.W * t.H))));
  if (scale !== 1) { await ctx.close(); const c2 = await b.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: scale, isMobile: true, hasTouch: true }); const p2 = await c2.newPage(); await p2.goto(url, { waitUntil: 'load' }); await p2.waitForTimeout(600); if (open) await p2.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true)); await p2.evaluate(() => document.querySelectorAll('.snp-col,.snp-ov,.snp-list').forEach(e => e.remove())); await p2.screenshot({ path: path.join(out, 'snap.jpg'), fullPage: true, type: 'jpeg', quality: 80 }); }
  else await p.screenshot({ path: path.join(out, 'snap.jpg'), fullPage: true, type: 'jpeg', quality: 80 });
  const body = /^https?:/.test(src) ? src : fs.readFileSync(src);
  Object.assign(t, { v: 1, src: /^https?:/.test(src) ? src : path.basename(src), at: new Date().toISOString(), scale: +scale.toFixed(3), open, hash: crypto.createHash('sha256').update(body).digest('hex').slice(0, 12) });
  fs.writeFileSync(path.join(out, 'elements.json'), JSON.stringify(t));
  console.log(`OK 網頁 ${t.W}×${t.H}（解析度 ×${t.scale}），${t.n} 塊${t.wide ? '，⚠ 頁面比手機寬，會橫向捲動' : ''} → ${out}`);
  await b.close();
})();
