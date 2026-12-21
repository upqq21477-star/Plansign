/* test_board.js：畫圖確認板 v3（通用標記板）測試（Chromium 模擬手機、假雲端；不花 AI）
   用法：node t_board.js <board.html> <快照資料夾（snap.jpg+elements.json）> <test.webm> <wiki.png> */
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const [BOARD, SNAPDIR, WEBM, PNG] = process.argv.slice(2);
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('✗ ' + m); } };
const files = { '/index.html': [fs.readFileSync(BOARD), 'text/html'], '/v2.html': ['<!DOCTYPE html><title>v2</title>舊版', 'text/html'],
  '/_blob/snap1': [fs.readFileSync(path.join(SNAPDIR, 'snap.jpg')), 'image/jpeg'], '/_blob/el1': [fs.readFileSync(path.join(SNAPDIR, 'elements.json')), 'application/json'] };
const srv = http.createServer((q, r) => { const f = files[q.url.split('?')[0]]; if (!f) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': f[1] }); r.end(f[0]); }).listen(0);
const EL = JSON.parse(fs.readFileSync(path.join(SNAPDIR, 'elements.json')));
const MOCK = `(() => {
  const store = window.__store = {}, subs = [], W = window.__w = [];
  const snapOf = c => ({ docs: Object.keys(store).filter(k => k.startsWith(c + '/') && k.split('/').length === 2).map(k => ({ id: k.split('/')[1], data: () => JSON.parse(JSON.stringify(store[k])) })) });
  const fire = () => subs.forEach(([c, f]) => f(snapOf(c)));
  const db = { collection: c => ({ get: async () => snapOf(c), onSnapshot: (f) => { subs.push([c, f]); setTimeout(() => f(snapOf(c)), 0); return () => {}; } }),
    doc: p => ({ set: async (o, opt) => { W.push(['set', p, o]); store[p] = opt && opt.merge ? Object.assign({}, store[p] || {}, o) : JSON.parse(JSON.stringify(o)); fire(); }, delete: async () => { delete store[p]; fire(); } }) };
  let na = 0; const assets = { upload: async b => { na++; window.__up = (window.__up || []).concat([{ type: b.type, size: b.size }]); return { id: 'a' + na, url: URL.createObjectURL(b), sizeBytes: b.size, contentType: b.type }; } };
  store['sources/sweb'] = { id: 'sweb', kind: 'web', title: '測試快照', at: '2026-12-21T08:00:00Z', status: 'ready', asset: 'snap1', el: 'el1', w: ${EL.W}, h: ${EL.H} };
  store['sources/swait'] = { id: 'swait', kind: 'web', title: 'example.com', src_url: 'https://example.com', at: '2026-12-21T07:00:00Z', status: 'wait' };
  window.claude = { use: async n => (n === 'db' ? db : n === 'assets' ? assets : null) };
})();`;
(async () => {
  const base = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const b = await chromium.launch();
  /* 1. 四種寬度：不橫向溢出、按鍵夠大、標題不被右上角按鍵蓋住 */
  for (const w of [320, 360, 390, 430]) {
    const c = await b.newContext({ viewport: { width: w, height: 760 }, isMobile: true, hasTouch: true }); await c.addInitScript(MOCK); const p = await c.newPage();
    await p.goto(base); await p.waitForTimeout(400);
    const r = await p.evaluate(() => { const sm = [...document.querySelectorAll('button,label,a')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height && (r.height < 44 || r.width < 44); }).map(e => e.textContent.trim().slice(0, 12));
      const col = document.querySelector('.snp-col').getBoundingClientRect(), h = document.getElementById('ttl').getBoundingClientRect();
      return { over: document.documentElement.scrollWidth > innerWidth, sm, hit: h.right > col.left && col.bottom > h.top, rows: document.querySelectorAll('#list li').length }; });
    ok(!r.over, w + ' 橫向溢出'); ok(!r.sm.length, w + ' 按鍵太小：' + r.sm.join('、')); ok(!r.hit, w + ' 標題被按鍵蓋住'); ok(r.rows === 2, w + ' 來源清單應有 2 列，實際 ' + r.rows);
    await c.close();
  }
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await c.addInitScript(MOCK); const p = await c.newPage();
  p.on('pageerror', e => { fail++; console.log('✗ 頁面錯誤 ' + e.message); });
  await p.goto(base); await p.waitForTimeout(400);
  ok(/^(v2|draw-confirm)\.html$/.test(await p.locator('#old').getAttribute('href')), '舊版連結');
  /* 2. 打開網頁快照：圖、位置塊都在 */
  await p.locator('#list button', { hasText: '測試快照' }).click(); await p.waitForTimeout(600);
  const v = await p.evaluate(() => ({ img: document.querySelector('.pic img').naturalWidth, bx: document.querySelectorAll('.bx').length, hx: document.querySelectorAll('.bx-h').length, hash: location.hash, back: !document.getElementById('back').hidden }));
  ok(v.img > 0, '快照圖沒載入'); ok(v.bx === EL.n, '位置塊數 ' + v.bx + ' ≠ ' + EL.n); ok(v.hx > 0, '沒有小標塊'); ok(v.hash === '#s=sweb', 'hash ' + v.hash); ok(v.back, '返回鍵');
  /* 塊的位置要跟位置表對得上（換算成畫面上的位置，誤差 2px 內） */
  const first = (function f(n) { for (const c of n.c || []) { if (c.t === 'h1') return c; const r = f(c); if (r) return r; } return null; })(EL);
  const pos = await p.evaluate(k => { const e = document.getElementById('e-' + k), r = e.getBoundingClientRect(), im = document.querySelector('.pic img').getBoundingClientRect(); return [r.left - im.left, r.top - im.top, r.width, r.height, im.width]; }, first.k);
  const k = pos[4] / EL.W; ok([first.x, first.y, first.w, first.h].every((x, i) => Math.abs(x * k - pos[i]) < 2), '位置塊對不上：' + JSON.stringify([first, pos]));
  /* 3. 暫停 → 圈 h1 → 說明框 → 確認 → 儲存 */
  await p.getByRole('button', { name: '暫停' }).click(); await p.waitForTimeout(200);
  ok(await p.locator('.snp-ov').count() === 1, '暫停後要定格');
  const cx = (first.x + first.w / 2) * k, cy = 58 + (first.y + first.h / 2) * k;
  await p.mouse.move(cx - 30, cy - 14); await p.mouse.down(); for (let a = 0; a <= 6.4; a += 0.4) await p.mouse.move(cx + 40 * Math.cos(a), cy + 18 * Math.sin(a)); await p.mouse.up(); await p.waitForTimeout(150);
  ok(await p.locator('.snp-pop').count() === 1, '說明框要出現');
  await p.locator('.snp-pop textarea').fill('標題改大一點'); await p.locator('.snp-pop').getByRole('button', { name: '確認' }).click();
  ok(await p.locator('.snp-pop').count() === 0, '確認後說明框消失');
  await p.getByRole('button', { name: '儲存' }).click(); await p.waitForTimeout(400);
  const m = await p.evaluate(() => { const k = Object.keys(window.__store).find(k => k.startsWith('marks/')); return k ? window.__store[k] : null; });
  ok(m && m.hash === '#s=sweb', '標記沒存進雲端或 hash 不對'); ok(m && m.strokes[0].text === '標題改大一點', '說明文字');
  ok(m && m.strokes[0].around && /^e-/.test(m.strokes[0].around.id || m.strokes[0].around.in), '標到的塊要有固定編號：' + JSON.stringify(m && m.strokes[0].around));
  ok(m && m.where.includes('測試快照'), 'where 要有來源名：' + (m && m.where));
  const g = m && m.geo; ok(m && m.src === 'sweb', '標記要記來源 src'); ok(g && Math.abs(g.w - 390) < 2 && g.iw > 0, '圖的位置沒記：' + JSON.stringify(g));
  /* 4. 摳搬：抓起來的那一塊要帶著畫面 */
  await p.getByRole('button', { name: '摳搬' }).click(); await p.mouse.click(cx, cy); await p.waitForTimeout(150);
  const lifted = await p.evaluate(() => { const e = [...document.querySelectorAll('.bx')].find(e => e.style.zIndex === '800'); return e ? getComputedStyle(e).backgroundImage : null; });
  ok(lifted && lifted !== 'none', '摳起來的塊沒有畫面：' + lifted);
  await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx, cy + 120, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(100);
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('#ttl')).visibility === 'hidden'), '定格時頂欄字要藏起來，免得被紅條蓋住');
  /* 4b. 點卡片裡的小標摳搬，要抓起整張卡（跟真網頁一樣認「看得出是一塊的」） */
  const card = (function f(n) { for (const c of n.c || []) { if (c.cd && c.w < EL.W * .98 && c.h > 60 && c.y + c.h < 560 && (c.c || []).some(x => !x.cd && !x.c && x.w > 20)) return c; const r = f(c); if (r) return r; } return null; })(EL);
  if (card) { const hd = card.c.find(x => !x.cd && !x.c && x.w > 20); const hx = (hd.x + hd.w / 2) * k, hy = 58 + (hd.y + hd.h / 2) * k;
    await p.evaluate(y => { scrollTo(0, 0); }, 0);
    const ids = await p.evaluate(() => [...document.querySelectorAll('.bx')].filter(e => e.style.zIndex === '800').map(e => e.id));
    await p.mouse.click(hx, hy); await p.waitForTimeout(150);
    const ids2 = await p.evaluate(() => [...document.querySelectorAll('.bx')].filter(e => e.style.zIndex === '800').map(e => e.id));
    ok(ids2.includes('e-' + card.k), '點卡片裡的字要抓起整張卡：' + JSON.stringify([card.k, ids, ids2])); }
  else ok(false, '找不到測試用的卡片');
  /* 5. 沒存就啟動要警告 */
  await p.getByRole('button', { name: '啟動' }).click(); await p.waitForTimeout(150);
  ok(await p.locator('.snp-warn').count() === 1, '沒存就啟動要跳警告');
  await p.getByRole('button', { name: '不存，直接恢復' }).click(); await p.waitForTimeout(150);
  ok(await p.locator('.snp-ov').count() === 0, '恢復後不再定格');
  ok(await p.evaluate(() => [...document.querySelectorAll('.bx')].every(e => e.style.zIndex !== '800')), '摳搬的塊要放回原位');
  /* 6. 回清單：等快照的那列、已標張數 */
  await p.locator('#back').click(); await p.waitForTimeout(200);
  ok(await p.locator('#toai').isHidden(), '連上雲端時不顯示「交給 Claude」');
  const ls = await p.locator('#list').innerText(); ok(/等 (Claude|AI) 拍快照/.test(ls), '等快照狀態'); ok(/已標 1 張/.test(ls), '已標張數：' + ls.replace(/\n/g, '｜'));
  /* 7. 圖片：上傳、記來源 */
  await p.setInputFiles('#fimg', PNG); await p.waitForTimeout(800);
  const im = await p.evaluate(() => { const k = Object.keys(window.__store).find(k => k.startsWith('sources/s2')); return k ? window.__store[k] : null; });
  ok(im && im.kind === 'image' && im.asset && im.w > 0, '圖片來源沒存：' + JSON.stringify(im)); ok((await p.evaluate(() => window.__up || [])).some(u => u.type === 'image/jpeg'), '圖片要轉 JPG 上傳');
  ok(await p.locator('.pic img').count() === 1, '圖片要顯示');
  /* 8. 影片：暫停時記秒數、存那一格 */
  await p.locator('#back').click(); await p.setInputFiles('#fvid', WEBM); await p.waitForTimeout(500);
  await p.evaluate(() => { const v = document.querySelector('video'); v.muted = true; return v.play(); }); await p.waitForTimeout(1300);
  await p.getByRole('button', { name: '暫停' }).click(); await p.waitForTimeout(900);
  const fr = await p.evaluate(() => Object.keys(window.__store).filter(k => k.startsWith('frames/')).map(k => window.__store[k]));
  ok(fr.length === 1 && fr[0].t > 0.5 && fr[0].asset, '影片那一格沒存：' + JSON.stringify(fr));
  const vb = await p.locator('video').boundingBox(); await p.mouse.click(vb.x + vb.width * 0.5, vb.y + vb.height * 0.5); await p.waitForTimeout(150);
  await p.locator('.snp-pop textarea').fill('這裡'); await p.locator('.snp-pop').getByRole('button', { name: '確認' }).click();
  await p.getByRole('button', { name: '儲存' }).click(); await p.waitForTimeout(400);
  const mv = await p.evaluate(() => Object.values(window.__store).filter(x => x.strokes && x.video && x.video.length));
  ok(mv.length === 1 && mv[0].strokes[0].on_video && Math.abs(mv[0].strokes[0].on_video.x - 0.5) < 0.05, '影片標記要有相對位置：' + JSON.stringify(mv[0] && mv[0].strokes[0].on_video));
  await p.getByRole('button', { name: '啟動' }).click(); await p.waitForTimeout(200);
  /* 9. YouTube 擋下並說明；一般網址送出等快照 */
  await p.locator('#back').click(); await p.locator('label', { hasText: '網頁' }).click();
  await p.fill('#url', 'https://youtu.be/abc'); await p.click('#ask'); ok(/YouTube 放不進/.test(await p.locator('#msg').innerText()), 'YouTube 說明');
  const before = Object.keys(await p.evaluate(() => window.__store)).length;
  await p.fill('#url', 'https://example.org/a'); await p.click('#ask'); await p.waitForTimeout(200);
  const after = await p.evaluate(() => Object.values(window.__store).filter(x => x.src_url === 'https://example.org/a'));
  ok(after.length === 1 && after[0].status === 'wait', '網址送出要寫一列等快照'); ok(Object.keys(await p.evaluate(() => window.__store)).length === before + 1, '只多一列');
  const dump = process.env.DUMP; if (dump) { const st = await p.evaluate(() => window.__store); fs.mkdirSync(dump, { recursive: true }); const by = {}; for (const [k, v] of Object.entries(st)) { const [c, id] = k.split('/'); (by[c] = by[c] || []).push(JSON.stringify({ id, data: v })); } for (const c in by) fs.writeFileSync(path.join(dump, c + '.jsonl'), by[c].join('\n')); }
  /* 9b. 自己選快照檔（截圖＋位置表） */
  await p.locator('#back').click().catch(() => {}); await p.waitForTimeout(150);
  if (!(await p.locator('#snaprow').isVisible())) await p.locator('label', { hasText: '網頁' }).click();
  await p.setInputFiles('#fsnap', [path.join(SNAPDIR, 'snap.jpg'), path.join(SNAPDIR, 'elements.json')]); await p.waitForTimeout(700);
  ok(await p.evaluate(() => document.querySelectorAll('.bx').length) === EL.n, '選快照檔：位置塊數要對上');
  ok(await p.evaluate(() => Object.values(window.__store).some(x => x.kind === 'web' && x.el && !x.elData)), '選快照檔：位置表要另存、不塞進來源那列');
  /* 10. 沒有雲端：不報錯，說明要貼到對話 */
  const c2 = await b.newContext({ viewport: { width: 360, height: 700 }, isMobile: true }); const p2 = await c2.newPage(); p2.on('pageerror', e => { fail++; console.log('✗ 沒雲端時頁面錯誤 ' + e.message); });
  await p2.goto(base); await p2.waitForTimeout(300); await p2.locator('label', { hasText: '網頁' }).click(); await p2.fill('#url', 'https://example.org/b'); await p2.click('#ask');
  ok(/貼到對話/.test(await p2.locator('#msg').innerText()), '沒連線要叫他貼到對話');
  /* 10b. 沒雲端、有標記：首頁出「交給 Claude」，連結帶好內容；太長改成先複製 */
  const mk = (n, txt) => ({ id: 'mt' + n, at: new Date().toISOString(), where: '測試來源', view: [360, 700], scroll: [0, 0], video: [], hash: '', strokes: Array.from({ length: n }, (_, i) => ({ n: i + 1, kind: 'circle', text: txt, box: [0.1, 0.1, 0.2, 0.2] })) });
  for (const [n, txt, long] of [[1, '按鈕改大一點', false], [60, '這一段文字太長了要整段重寫成比較短的句子', true]]) {
    const c4 = await b.newContext({ viewport: { width: 390, height: 760 }, isMobile: true }); const p4 = await c4.newPage(); p4.on('pageerror', e => { fail++; console.log('✗ 交給 Claude 頁面錯誤 ' + e.message); });
    await c4.addInitScript(m => localStorage.setItem('snapmarks:board', JSON.stringify([m])), mk(n, txt)); await p4.goto(base); await p4.waitForTimeout(400);
    ok(await p4.locator('#toai').isVisible(), '沒雲端有標記要出「交給 Claude」（' + n + ' 處）');
    const go = p4.locator('#toaiGo'), href = await go.getAttribute('href');
    ok(/^交給 Claude/.test(await go.innerText()), '按鍵要寫 Claude：' + await go.innerText());
    ok(href.startsWith('https://claude.ai/new?q=') && href.length <= 7000, '連結格式或長度：' + href.length);
    const q = decodeURIComponent(href.split('?q=')[1]);
    if (!long) ok(q.includes('按鈕改大一點') && q.includes('第 1 處'), '連結要帶標記內容');
    else ok(/下一則貼上/.test(q) && (await go.getAttribute('data-long')) === '1', '太長要改成先複製再貼');
    ok(new RegExp(n + ' 處').test(await p4.locator('#toaiN').innerText()), '要寫幾處');
    const box = await go.boundingBox(); ok(box && box.height >= 44, '按鍵高度');
    await c4.close();
  }
  /* 11. 深色 */
  const c3 = await b.newContext({ viewport: { width: 390, height: 700 }, colorScheme: 'dark' }); const p3 = await c3.newPage(); await p3.goto(base); await p3.waitForTimeout(200);
  const dk = await p3.evaluate(() => [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.body).color]); ok(dk[0] !== dk[1] && /rgb\(2\d, 2\d, 2\d\)/.test(dk[0]), '深色底：' + dk);
  await b.close(); srv.close();
  console.log(`測試 ${pass} 過、${fail} 沒過`); process.exit(fail ? 1 : 0);
})();
