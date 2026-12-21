/* snap_mark.js v2.5 — pause-and-mark layer / 暫停標記層（MIT, part of Plansign）
   Add this one file to any web page. A "Pause" button freezes the screen; then circle, draw arrows, or lift a block and drag it,
   with a note beside each mark; "Save" stores coordinates and text (no screenshots, no AI). Video on the page is paused and its time recorded.
   整份貼進任何網頁的 <script> 就能用：按「暫停」定格，圈、拉箭頭、摳一塊拖到別處，每一處旁邊寫說明；存的是座標和文字，不產生圖、不用 AI。
   Settings (all optional): window.SNAP_CFG = {page, ver, coll, where:()=>'', heads, blocks, side:'right|left', chips:[], moveChips:[], extra:(mark)=>({}), onDone:(marks)=>''}
   Storage: this device (localStorage); inside a claude.ai artifact with a database it also writes <coll>/<id>. Otherwise use "Copy all". */
(() => {
  if (window.__snapMark) return; window.__snapMark = 1;
  const CFG = Object.assign({
    page: document.title || '網頁', ver: '', coll: 'marks', where: null, side: 'right', heads: 'h1,h2,h3,h4,summary', blocks: 'li,tr,td,th,details,figure,article,section>div,[id]',
    chips: ['看不懂', '字太小', '太擠', '太長', '位置不對', '拿掉這塊', '顏色不對', '數字不對', '點了沒反應'],
    moveChips: ['搬到這裡', '跟這塊對調', '合併到這塊']
  }, window.SNAP_CFG || {});
  const LS = 'snapmarks:' + CFG.page;
  const $ = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const btn = (cls, txt, f) => { const b = $('button', cls, txt); b.type = 'button'; if (f) b.onclick = f; return b; };

  /* ---------- 樣式 ---------- */
  document.head.appendChild($('style', '', `
.snp-col{position:fixed;top:6px;right:6px;z-index:1010;display:flex;flex-direction:column;gap:5px;width:58px}
.snp-col.left{right:auto;left:6px}
.snp-col.rest{flex-direction:row-reverse;width:auto}.snp-col.left.rest{flex-direction:row}.snp-col.rest button{width:44px}.snp-col.rest button.main{background:var(--card,#fff);color:var(--acc,#1f6fc8);border-color:var(--acc,#1f6fc8)}
.snp-col[hidden],.snp-col [hidden],.snp-ov [hidden]{display:none!important}
.snp-col button{min-height:46px;border-radius:12px;border:1px solid var(--bd2,#858585);background:var(--card,#fff);color:var(--tx,#191919);font-family:inherit;font-size:13px;font-weight:600;line-height:1.15;padding:2px 0;box-shadow:0 2px 8px rgba(0,0,0,.28);display:flex;flex-direction:column;align-items:center;justify-content:center}
.snp-col button b{font-size:17px;font-weight:400;line-height:1.15}
.snp-col button.main{background:var(--acc,#1f6fc8);color:var(--onacc,#fff);border-color:transparent}
.snp-col button[aria-pressed=true]{border:2px solid #e0102e;color:#e0102e}
.snp-col button.mini{width:44px;min-height:44px;align-self:flex-end;border-radius:22px;opacity:.75}.snp-col.left button.mini{align-self:flex-start}
.snp-ov{position:fixed;inset:0;z-index:1000;touch-action:none;box-shadow:inset 0 0 0 3px #e0102e}
.snp-ov canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
.snp-where{position:absolute;left:6px;top:6px;max-width:calc(100% - 82px);background:rgba(200,16,46,.94);color:#fff;border-radius:8px;padding:4px 8px;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
.snp-ov.left .snp-where{left:auto;right:6px}
.snp-pop{position:absolute;width:min(276px,calc(100% - 16px));background:var(--card,#fff);color:var(--tx,#191919);border:2px solid #e0102e;border-radius:12px;padding:8px;box-shadow:0 6px 20px rgba(0,0,0,.4);font-size:14px;touch-action:auto}
.snp-pop .hd{font-weight:700;margin-bottom:4px}
.snp-pop .cs{display:flex;flex-wrap:wrap;gap:5px;padding-bottom:6px}
.snp-pop textarea::placeholder{color:color-mix(in srgb,currentColor 68%,transparent);opacity:1}
.snp-col button.lst.has{background:var(--acc,#1f6fc8);color:var(--onacc,#fff);border-color:transparent}
.snp-done{text-align:center;padding:18vh 8px 0}.snp-done .ck{font-size:56px;line-height:1;color:var(--good,#0b7a3e)}.snp-done h2{font-size:22px;margin:10px 0}.snp-done .ck.no{color:var(--warn,#b45309)}.snp-done p{font-size:16px;color:var(--tx,#191919);line-height:1.7;margin:8px 0}.snp-done button{margin-top:18px;min-width:180px}
.snp-sum{font-size:15px!important;color:var(--tx,#191919)!important;font-weight:600}
.snp-list .snp-x{position:sticky;top:0;float:right;width:44px;padding:0;margin:0 0 0 8px;font-size:18px;z-index:1}
.snp-pop textarea{display:block;width:100%;min-height:54px;font-family:inherit;font-size:16px;border:1px solid var(--bd2,#858585);border-radius:8px;padding:6px;background:var(--bg,#f6f6f4);color:var(--tx,#191919)}
.snp-pop .bt{display:flex;gap:6px;margin-top:6px}.snp-pop .bt button{flex:1}
.snp-pop button,.snp-list button,.snp-warn button{min-height:44px;border:1px solid var(--bd2,#858585);background:var(--card,#fff);color:var(--tx,#191919);border-radius:22px;padding:0 12px;font-family:inherit;font-size:14px;white-space:nowrap}
.snp-pop .cs button{flex:none;min-width:auto;padding:0 9px}
.snp-pop .cs button[aria-pressed=true]{border:2px solid #e0102e;color:#e0102e;font-weight:700}
.snp-pop button.snp-go,.snp-list button.snp-go,.snp-warn button.snp-go{background:var(--acc,#1f6fc8);color:var(--onacc,#fff);border-color:transparent;font-weight:700}
.snp-warn{position:fixed;inset:0;z-index:1100;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px}
.snp-warn div{background:var(--card,#fff);color:var(--tx,#191919);border-radius:14px;padding:16px;max-width:340px;width:100%;display:flex;flex-direction:column;gap:8px;font-size:15px}
.snp-warn p{margin:0 0 4px;font-weight:700}
.snp-list{position:fixed;inset:0;z-index:1050;background:var(--bg,#f6f6f4);color:var(--tx,#191919);overflow-y:auto;padding:12px 12px 90px;font-size:14px}
.snp-list h2{font-size:18px;margin:0 0 4px}.snp-list p{margin:4px 0;color:var(--tx2,var(--mut,color-mix(in srgb,currentColor 72%,transparent)));font-size:13px}
.snp-it{background:var(--card,#fff);border:1px solid var(--ln,color-mix(in srgb,currentColor 18%,transparent));border-radius:12px;padding:10px;margin:8px 0}
.snp-it b{display:block;font-size:15px}.snp-it small{display:block;color:var(--tx2,var(--mut,color-mix(in srgb,currentColor 72%,transparent)));font-size:13px;margin-top:2px}
.snp-it .st{display:inline-block;margin-top:6px;font-size:13px;font-weight:600}.snp-it .row{display:flex;justify-content:space-between;align-items:center;gap:8px}
.snp-foot{position:fixed;left:0;right:0;bottom:0;display:flex;gap:6px;padding:8px 12px;background:var(--card,#fff);border-top:1px solid var(--ln,color-mix(in srgb,currentColor 18%,transparent))}.snp-foot button{flex:1}
.snp-list textarea{width:100%;min-height:160px;font:13px/1.5 monospace;margin-top:8px}
.snp-toast{position:fixed;left:12px;right:76px;bottom:24px;z-index:1200;background:#222;color:#fff;border:1px solid #777;border-radius:12px;padding:12px 14px;font-size:14px;text-align:center;box-shadow:0 4px 18px rgba(0,0,0,.35)}
@media print{.snp-col{display:none}}`));

  /* ---------- 存放 ---------- */
  let marks = [];
  try { marks = JSON.parse(localStorage.getItem(LS) || '[]'); } catch (e) { marks = []; }
  const keep = () => { try { localStorage.setItem(LS, JSON.stringify(marks)); } catch (e) {} };
  let db = null, cloud = 'wait';           // wait 還在連｜on 有雲端｜off 沒有
  const body = m => { const o = Object.assign({}, m); delete o.sync; return o; };
  const push = m => db.doc(CFG.coll + '/' + m.id).set(body(m)).then(() => { m.sync = 'cloud'; keep(); paint(); }, () => { m.sync = 'fail'; keep(); paint(); });
  async function syncAll() {
    try {
      const snap = await db.collection(CFG.coll).get();
      snap.docs.forEach(d => {
        const r = d.data(); if (!r || !r.id) return;
        const mine = marks.find(m => m.id === r.id);
        if (mine) { mine.done = !!r.done; mine.reply = r.reply || ''; if (mine.sync !== 'local') mine.sync = 'cloud'; }
        else marks.push(Object.assign(JSON.parse(JSON.stringify(r)), { sync: 'cloud' }));
      });
      marks.sort((a, b) => (a.at < b.at ? -1 : 1));
    } catch (e) {}
    for (const m of marks) if (m.sync !== 'cloud') await push(m);
    keep(); paint();
  }
  if (window.claude && typeof window.claude.use === 'function') {
    Promise.resolve(window.claude.use('db')).then(d => { db = d; cloud = d ? 'on' : 'off'; if (d) syncAll(); else paint(); }, () => { cloud = 'off'; paint(); });
  } else cloud = 'off';

  /* ---------- 右上角按鍵：常駐「暫停／啟動」「離開」，其餘暫停後才出現 ---------- */
  const col = $('div', 'snp-col' + (CFG.side === 'left' ? ' left' : ''));
  const key = (ico, lab, f, cls) => { const b = btn(cls || '', null, f); b.append($('b', '', ico), $('span', '', lab)); b.setAttribute('aria-label', lab); return b; };
  let ov = null, cv = null, ctx = null, S = null, listEl = null, folded = false, copied = false;
  const K = {
    mini: key('✎', '', () => { folded = false; paint(); }, 'mini'),
    run: key('⏸', '暫停', () => (ov ? resume() : freeze()), 'main'),
    exit: key('✕', '離開', () => leave()),
    save: key('✔', '儲存', () => save()),
    mark: key('○', '標示', () => tool('mark')),
    arrow: key('➜', '箭頭', () => tool('arrow')),
    cut: key('✂', '摳搬', () => tool('cut')),
    undo: key('↶', '上一筆', () => { closePop(); if (S.strokes.length) { drop(S.strokes.length - 1); S.dirty = true; } draw(); paint(); }),
    side: key('⇄', '換邊', () => { col.classList.toggle('left'); if (ov) ov.classList.toggle('left', col.classList.contains('left')); }),
    list: key('0張', '結算', () => (ov ? resume(openList) : openList()), 'lst')
  };
  K.mini.setAttribute('aria-label', '打開標示工具');
  Object.values(K).forEach(b => col.appendChild(b)); document.body.appendChild(col);
  function paint() {
    const on = !!ov, n = marks.filter(m => !m.done).length;
    K.mini.hidden = !folded; K.run.hidden = K.exit.hidden = folded;
    ['save', 'mark', 'arrow', 'cut', 'undo', 'side'].forEach(k => K[k].hidden = folded || !on);
    K.list.hidden = folded || !marks.length; K.list.firstChild.textContent = n + '張'; K.list.classList.toggle('has', n > 0);
    K.run.firstChild.textContent = on ? '▶' : '⏸'; K.run.lastChild.textContent = on ? '啟動' : '暫停'; K.run.setAttribute('aria-label', on ? '啟動' : '暫停');
    if (on) { K.save.lastChild.textContent = S.dirty || !S.saved ? '儲存' : '已存'; ['mark', 'arrow', 'cut'].forEach(k => K[k].setAttribute('aria-pressed', S.tool === k)); }
    col.classList.toggle('rest', !on && !folded);
    col.hidden = !!listEl; if (listEl && !listEl.classList.contains('fin')) renderList();
  }
  function tool(k) { closePop(); S.tool = k; paint(); toast(k === 'mark' ? '點一下或圈起來，就會標一個編號，旁邊可以寫說明。' : k === 'arrow' ? '從要搬的那塊，拉到要放的位置。' : '點一塊或圈一塊，它會浮起來，再拖到要放的位置。'); }
  let toastT = null;
  function toast(t, ms) { document.querySelectorAll('.snp-toast').forEach(e => e.remove()); const e = $('div', 'snp-toast', t); e.setAttribute('role', 'status'); if (col.classList.contains('left')) { e.style.left = '76px'; e.style.right = '12px'; } document.body.appendChild(e); clearTimeout(toastT); toastT = setTimeout(() => e.remove(), ms || 3200); }
  /* 沒存就啟動或離開：跳警告 */
  function warn(then) {
    const w = $('div', 'snp-warn'), box = $('div'); w.setAttribute('role', 'alertdialog');
    box.append($('p', '', '這個畫面有 ' + S.strokes.length + ' 處標示還沒儲存。'),
      btn('snp-go', '儲存，再恢復', () => { w.remove(); if (save()) { thaw('已儲存，畫面已恢復。'); then && then(); } }),
      btn('', '不存，丟掉這 ' + S.strokes.length + ' 處標示', () => { w.remove(); thaw('沒有儲存，畫面已恢復。'); then && then(); }),
      btn('', '回去繼續標', () => w.remove()));
    w.appendChild(box); document.body.appendChild(w);
  }
  function resume(then) { closePop(); if (S.dirty && S.strokes.length) warn(then); else { thaw(S.saved ? '畫面已恢復，可以繼續操作。' : '畫面已恢復。'); then && then(); } }
  function leave() { const fold = () => { folded = true; paint(); }; if (ov) resume(fold); else fold(); }

  /* ---------- 這是哪裡 ---------- */
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const own = e => { let t = ''; e.childNodes.forEach(n => { if (n.nodeType === 3) t += n.textContent; else if (n.nodeType === 1 && !/^(EM|SMALL|BUTTON|A|SVG)$/i.test(n.tagName)) t += n.textContent; }); return (t || e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24); };
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  function whereNow() {
    const parts = [];
    const tab = document.querySelector('[role=tab][aria-selected=true]'); if (tab) parts.push(own(tab));
    if (typeof CFG.where === 'function') { try { const x = CFG.where(); if (x) parts.push(String(x).slice(0, 24)); } catch (e) {} }
    let h = null; const lim = innerHeight * 0.4;
    for (const e of document.querySelectorAll(CFG.heads)) { if (e.closest('.snp-col,.snp-ov,.snp-list') || !vis(e)) continue; const top = e.getBoundingClientRect().top; if (top <= lim) h = e; else { if (!h) h = e; break; } }
    if (h) { const t = own(h); if (t && !parts.includes(t)) parts.push(t); }
    return { label: parts.join(' › ') || CFG.page, head: h ? own(h) : '', head_id: h ? (h.id || (h.closest('[id]') || {}).id || '') : '' };
  }

  /* ---------- 定格與標記 ---------- */
  const SKIP = /^(HTML|BODY|MAIN|SECTION)$/, CLEAR = /rgba\(0, 0, 0, 0\)|transparent/;
  const txt = el => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
  /* 那一塊的固定鍵：有 id 用 id；沒有就記「最近的有 id 祖先 → 一路第幾個什麼標籤」再加文字開頭，頁面重算、換螢幕都找得回來 */
  const keyOf = el => { if (el.id) return { id: el.id }; const a = el.parentElement && el.parentElement.closest('[id]'), path = []; let c = el;
    while (c && c !== a && c !== document.body && c !== document.documentElement) { let i = 1, p = c; while ((p = p.previousElementSibling)) if (p.tagName === c.tagName) i++; path.unshift(c.tagName.toLowerCase() + ':' + i); c = c.parentElement; }
    return { in: a ? a.id : '', path: path.length > 14 ? '' : path.join('>'), t: txt(el).slice(0, 16) }; };
  const about = el => ({ tag: el.tagName.toLowerCase(), id: el.id || '', in: (el.closest('[id]') || {}).id || '', text: txt(el).slice(0, 60), key: keyOf(el) });
  const r3 = v => Math.round(v * 1000) / 1000;
  const relOf = (b, el) => { const r = el.getBoundingClientRect(); return r.width && r.height ? [r3((b[0] - r.left) / r.width), r3((b[1] - r.top) / r.height), r3(b[2] / r.width), r3(b[3] / r.height)] : null; };
  /* 用固定鍵在現在的頁面找回那一塊。回 {el, how}：id＝用 id 找到；path＝照路徑找到而且文字對得上；text＝路徑對不上、改用文字找到；path?＝照路徑找到但文字變了（要人看一下）*/
  function findKey(k, old) {
    if (!k && old) k = old.id ? { id: old.id } : { in: old.in, path: '', t: (old.text || '').slice(0, 16) };
    if (!k) return { el: null, how: '' };
    if (k.id) { const e = document.getElementById(k.id); return { el: e, how: e ? 'id' : '' }; }
    const base = k.in ? document.getElementById(k.in) : document.body; if (!base) return { el: null, how: '' };
    let e = base, okp = !!k.path;
    if (k.path) for (const st of k.path.split('>')) { const [tg, n] = st.split(':'); let c = e.firstElementChild, i = 0, hit = null; while (c) { if (c.tagName.toLowerCase() === tg && ++i === +n) { hit = c; break; } c = c.nextElementSibling; } if (!hit) { okp = false; break; } e = hit; }
    if (okp && (!k.t || txt(e).slice(0, 16) === k.t)) return { el: e, how: 'path' };
    if (k.t) { let best = null; for (const c of base.querySelectorAll('*')) { if (c.closest('.snp-col,.snp-ov,.snp-list')) continue; if (txt(c).slice(0, 16) === k.t && (!best || best.contains(c))) best = c; } if (best) return { el: best, how: 'text' }; }
    return okp ? { el: e, how: 'path?' } : { el: null, how: '' };
  }
  /* 一張標記的每一處，現在在頁面的哪裡（整頁座標，不是畫面座標）。how='xy'＝找不到那一塊，退回當時的座標，位置可能跑掉 */
  function locate(m) {
    const pg = r => [Math.round(r.left + scrollX), Math.round(r.top + scrollY), Math.round(r.width), Math.round(r.height)], sx = (m.scroll || [0, 0])[0], sy = (m.scroll || [0, 0])[1];
    const pt = (o, fb) => { if (o) { const b = o.block || o.el, f = findKey(b && b.key, b); if (f.el && o.at) { const r = f.el.getBoundingClientRect(); return { p: [Math.round(r.left + scrollX + r.width * o.at[0]), Math.round(r.top + scrollY + r.height * o.at[1])], how: f.how }; } } return { p: [fb[0] + sx, fb[1] + sy], how: 'xy' }; };
    return (m.strokes || []).map(s => {
      const f = s.around ? findKey(s.around.key, s.around) : { el: null, how: '' }, o = { n: s.n, kind: s.kind || 'circle', how: f.el ? f.how : 'xy' };
      const ob = s.box ? [s.box[0] + sx, s.box[1] + sy, s.box[2], s.box[3]] : null;
      if (o.kind === 'move') { const t = pt(s.to, s.pts[1]); o.box = f.el ? pg(f.el.getBoundingClientRect()) : (s.rect ? [s.rect[0] + sx, s.rect[1] + sy, s.rect[2], s.rect[3]] : ob); o.to = t.p; o.how_to = t.how; }
      else if (o.kind === 'arrow') { const a = pt(s.from, s.pts[0]), b = pt(s.to, s.pts[s.pts.length - 1]); o.from = a.p; o.to = b.p; o.how = a.how; o.how_to = b.how; o.box = ob; }
      else if (f.el) { const r = f.el.getBoundingClientRect(); o.box = s.rel && s.rel[2] > 0.02 && s.rel[3] > 0.02 ? [Math.round(r.left + scrollX + r.width * s.rel[0]), Math.round(r.top + scrollY + r.height * s.rel[1]), Math.round(r.width * s.rel[2]), Math.round(r.height * s.rel[3])] : pg(r); o.block = pg(r); }
      else o.box = ob;
      return o;
    });
  }
  /* 把暫停當下打開的收合再打開（重看或重畫前用）*/
  function reopen(m) { let n = 0; (m.open || []).forEach(k => { const f = findKey(k); if (f.el && f.el.tagName === 'DETAILS' && !f.el.open) { f.el.open = true; n++; } }); return n; }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const bboxOf = pts => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  /* 座標底下是什麼：先把自己的層藏起來，再問瀏覽器 */
  function under(x, y, not) { const a = ov.style.display, b = col.style.display; ov.style.display = col.style.display = 'none'; const e = document.elementsFromPoint(x, y).find(e => !SKIP.test(e.tagName) && !(not && not.contains(e))) || null; ov.style.display = a; col.style.display = b; return e; }
  /* 手指底下看得出是一塊的（有框、有底色或有陰影） */
  function cardOf(e) {
    for (let c = e; c && !SKIP.test(c.tagName); c = c.parentElement) { const cs = getComputedStyle(c), r = c.getBoundingClientRect(); if (r.width * r.height > innerWidth * innerHeight * 0.6) break; if (parseFloat(cs.borderTopWidth) > 0 || cs.boxShadow !== 'none' || !CLEAR.test(cs.backgroundColor)) return c; }
    const bl = e.closest(CFG.blocks); return bl && !SKIP.test(bl.tagName) && bl.getBoundingClientRect().height < innerHeight * 0.6 ? bl : e;
  }
  /* 圈不準沒關係：從圈的中心往外找，挑跟圈的範圍最像的那一塊；只點一下就用 cardOf */
  function pickEl(pts) {
    const b = bboxOf(pts), e = under((b[0] + b[2]) / 2, (b[1] + b[3]) / 2); if (!e) return null;
    if (b[2] - b[0] < 24 && b[3] - b[1] < 24) return cardOf(e);
    let best = e, bs = -1;
    for (let c = e; c && !SKIP.test(c.tagName); c = c.parentElement) { const r = c.getBoundingClientRect(), w = Math.min(b[2], r.right) - Math.max(b[0], r.left), h = Math.min(b[3], r.bottom) - Math.max(b[1], r.top), i = w > 0 && h > 0 ? w * h : 0, v = i / ((b[2] - b[0]) * (b[3] - b[1]) + r.width * r.height - i); if (v > bs) { bs = v; best = c; } }
    return best;
  }
  const nowRect = s => [s.rect[0] + s.d[0], s.rect[1] + s.d[1], s.rect[2], s.rect[3]];
  const mid = r => [Math.round(r[0] + r[2] / 2), Math.round(r[1] + r[3] / 2)];
  const badge = s => s.kind === 'move' ? [Math.max(14, s.rect[0] + 2), Math.max(14, s.rect[1] + 2)] : s.pts[0];
  const PROPS = ['transform', 'outline', 'boxShadow', 'transition', 'background', 'display', 'position', 'zIndex'];
  /* 摳搬：不產生圖片，直接讓那一塊浮起來跟著手指走；啟動後放回原位 */
  function lift(pts) {
    const el = pickEl(pts); if (!el) { toast('沒抓到東西。再圈一次，或直接點那一塊。'); return; }
    if (S.strokes.some(s => s.kind === 'move' && (s.el === el || s.el.contains(el) || el.contains(s.el)))) { toast('這一塊已經抓起來了，按住它直接拖。'); return; }
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el), old = {}; PROPS.forEach(k => old[k] = el.style[k]);
    S.strokes.push({ kind: 'move', el, old, rect: [r.left, r.top, r.width, r.height].map(Math.round), d: [0, 0], tags: [], text: '', pts: [] }); S.dirty = true;
    if (cs.display === 'inline') el.style.display = 'inline-block';
    if (cs.position === 'static') el.style.position = 'relative'; el.style.zIndex = '800';
    if (CLEAR.test(cs.backgroundColor)) { let bg = ''; for (let c = el.parentElement; c && !bg; c = c.parentElement) { const v = getComputedStyle(c).backgroundColor; if (!CLEAR.test(v)) bg = v; } el.style.background = bg || '#fff'; }
    el.style.transition = 'none'; el.style.outline = '2px solid #e0102e'; el.style.boxShadow = '0 6px 18px rgba(0,0,0,.4)';
    toast('抓到紅框這一塊了。按住它拖到要放的位置。點編號可以寫說明。');
  }
  function drop(i) { const s = S.strokes[i]; if (!s) return; if (s.kind === 'move') PROPS.forEach(k => s.el.style[k] = s.old[k]); S.strokes.splice(i, 1); }
  function fit() { if (!ov) return; const r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 3); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); draw(); placePop(); }
  function freeze() {
    if (ov) return;
    document.querySelectorAll('.snp-toast').forEach(e => e.remove());
    const w = whereNow(), d = new Date(), p2 = n => String(n).padStart(2, '0');
    const vids = [...document.querySelectorAll('video')].filter(v => { const r = v.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; })
      .map((v, i) => { const r = v.getBoundingClientRect(); const o = { i, el: v, was: !v.paused && !v.ended, src: (v.currentSrc || v.src || '').split('/').pop().split('?')[0].slice(0, 80), t: Math.round(v.currentTime * 100) / 100, dur: isFinite(v.duration) ? Math.round(v.duration * 100) / 100 : null, box: [r.left, r.top, r.width, r.height].map(Math.round) }; if (o.was) v.pause(); return o; });
    const open = [...document.querySelectorAll('details[open]')].filter(vis).slice(0, 40).map(keyOf);
    S = { where: w, vids, open, strokes: [], tool: 'mark', at: d, dirty: false, saved: false, pop: null, sx: Math.round(scrollX), sy: Math.round(scrollY),
      id: 'm' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes()) + p2(d.getSeconds()) + '-' + Math.random().toString(36).slice(2, 5) };
    ov = $('div', 'snp-ov' + (col.classList.contains('left') ? ' left' : '')); cv = $('canvas'); ov.appendChild(cv);
    ov.appendChild($('div', 'snp-where', '定格中｜' + w.label + (vids.length ? '｜影片 ' + mmss(vids[0].t) : '')));
    document.body.appendChild(ov); ctx = cv.getContext('2d');
    let cur = null, hit = -1, pid = null, drag = null;
    const P = e => [Math.round(e.clientX), Math.round(e.clientY)];
    ov.addEventListener('pointerdown', e => {
      if (e.target.closest && e.target.closest('.snp-pop')) return;
      if (pid !== null) return; e.preventDefault();
      if (S.pop) { closePop(true); return; }                       // 說明框開著時點別處＝確認
      pid = e.pointerId; try { ov.setPointerCapture(pid); } catch (x) {} const p = P(e);
      hit = S.strokes.findIndex(s => dist(badge(s), p) <= 22);
      const mv = S.strokes.slice().reverse().find(s => { if (s.kind !== 'move') return false; const r = nowRect(s); return p[0] >= r[0] && p[0] <= r[0] + r[2] && p[1] >= r[1] && p[1] <= r[1] + r[3]; });
      if (mv) { drag = { s: mv, p, d: mv.d.slice(), moved: false }; return; }
      cur = { kind: S.tool === 'mark' ? 'circle' : S.tool, pts: [p], tags: [], text: '' };
    });
    ov.addEventListener('pointermove', e => {
      if (e.pointerId !== pid) return; e.preventDefault(); const p = P(e);
      if (drag) { if (dist(p, drag.p) > 4) drag.moved = true; if (drag.moved) { const s = drag.s; s.d = [drag.d[0] + p[0] - drag.p[0], drag.d[1] + p[1] - drag.p[1]]; s.el.style.transform = 'translate(' + s.d[0] + 'px,' + s.d[1] + 'px)'; S.dirty = true; draw(); } return; }
      if (!cur) return;
      if (cur.kind === 'arrow') { cur.pts[1] = p; draw(cur); return; }
      if (dist(cur.pts[cur.pts.length - 1], p) >= 4 && cur.pts.length < 500) { cur.pts.push(p); draw(cur); }
    });
    const end = e => {
      if (e.pointerId !== pid) return; pid = null;
      if (drag) { const tap = !drag.moved; drag = null; draw(); paint(); if (tap && hit >= 0) openPop(hit); return; }
      if (!cur) return; const c = cur, n = c.pts.length; cur = null;
      const arrowOk = c.kind === 'arrow' && n === 2 && dist(c.pts[0], c.pts[1]) >= 16, moved = c.kind === 'arrow' ? arrowOk : n > 2;
      if (!moved && hit >= 0) { draw(); openPop(hit); return; }                 // 點標示：再彈出內容，可改可刪
      if (c.kind === 'cut') lift(c.pts);
      else if (c.kind === 'arrow') { if (arrowOk) { S.strokes.push(c); S.dirty = true; } else toast('箭頭要用拉的：從要搬的那塊，拉到要放的位置。'); }
      else { if (n > 2) { const el = pickEl(c.pts); if (el) { const r = el.getBoundingClientRect(); c.el = el; c.snap = [r.left, r.top, r.width, r.height].map(Math.round); } } S.strokes.push(c); S.dirty = true; }
      draw(); paint();
      if (c.kind !== 'cut' && S.strokes[S.strokes.length - 1] === c) openPop(S.strokes.length - 1, true);   // 標完，說明框直接出現在旁邊
    };
    ov.addEventListener('pointerup', end); ov.addEventListener('pointercancel', end);
    const lock = e => { if (!(e.target.closest && e.target.closest('.snp-pop'))) e.preventDefault(); };
    ov.addEventListener('touchmove', lock, { passive: false }); ov.addEventListener('wheel', lock, { passive: false });
    addEventListener('popstate', onPop); addEventListener('resize', fit); if (window.visualViewport) visualViewport.addEventListener('resize', placePop);
    fit(); paint();
  }
  const onPop = () => thaw('畫面已恢復。');
  function draw(live) {
    if (!ov) return;
    const cr = cv.getBoundingClientRect(), k = cv.width / (cr.width || innerWidth); ctx.setTransform(k, 0, 0, k, -cr.left * k, -cr.top * k);
    ctx.clearRect(cr.left, cr.top, cr.width, cr.height);
    const two = f => { for (const [w, c] of [[8, '#fff'], [4, '#e0102e']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); f(); ctx.stroke(); } };
    const arrow = (a, b) => two(() => { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); const an = Math.atan2(b[1] - a[1], b[0] - a[0]); for (const d of [2.6, -2.6]) { ctx.moveTo(b[0], b[1]); ctx.lineTo(b[0] + 18 * Math.cos(an + d), b[1] + 18 * Math.sin(an + d)); } });
    const dash = (r, w) => { ctx.save(); ctx.setLineDash([6, 5]); ctx.lineWidth = w; ctx.strokeStyle = '#e0102e'; ctx.strokeRect(r[0], r[1], r[2], r[3]); ctx.restore(); };
    (live ? S.strokes.concat([live]) : S.strokes).forEach((s, i) => {
      ctx.lineCap = ctx.lineJoin = 'round';
      if (s.kind === 'move') { ctx.fillStyle = 'rgba(224,16,46,.08)'; ctx.fillRect(s.rect[0], s.rect[1], s.rect[2], s.rect[3]); dash(s.rect, 2); if (Math.hypot(s.d[0], s.d[1]) > 24) arrow(mid(s.rect), mid(nowRect(s))); }
      else if (s.kind === 'arrow') { if (s.pts.length === 2) arrow(s.pts[0], s.pts[1]); }
      else { two(() => { ctx.moveTo(s.pts[0][0], s.pts[0][1]); s.pts.forEach(p => ctx.lineTo(p[0], p[1])); if (s.pts.length === 1) ctx.lineTo(s.pts[0][0] + .1, s.pts[0][1]); }); if (s.snap) dash(s.snap, 1.5); }
      const [x, y] = live && s === live ? s.pts[0] : badge(s), sel = S.pop && S.pop.i === i;
      ctx.beginPath(); ctx.arc(x, y, sel ? 14 : 12, 0, 7); ctx.fillStyle = '#e0102e'; ctx.fill(); ctx.lineWidth = sel ? 3 : 2; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '700 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), x, y + 1);
    });
  }
  /* 說明框：直接在標示點旁邊；確認後消失，只剩標示＋編號；點標示再彈出，可改可刪 */
  function openPop(i, fresh) {
    closePop(); const s = S.strokes[i]; if (!s) return;
    const el = $('div', 'snp-pop'), cs = $('div', 'cs'), ta = $('textarea'), bt = $('div', 'bt'), mvk = s.kind !== 'circle';
    el.appendChild($('div', 'hd', '第 ' + (i + 1) + ' 處' + (s.kind === 'arrow' ? '（箭頭）' : s.kind === 'move' ? '（摳搬）' : '')));
    (mvk ? CFG.moveChips : CFG.chips).forEach(c => { const b = btn('', c, () => { const k = s.tags.indexOf(c); if (k < 0) s.tags.push(c); else s.tags.splice(k, 1); b.setAttribute('aria-pressed', k < 0); S.dirty = true; paint(); }); b.setAttribute('aria-pressed', s.tags.includes(c)); cs.appendChild(b); });
    ta.value = s.text || ''; ta.placeholder = mvk ? '補充說明（可不寫）' : '這裡要改什麼？'; ta.setAttribute('aria-label', '第 ' + (i + 1) + ' 處的說明');
    bt.append(btn('', '刪除', () => { S.pop = null; el.remove(); drop(i); S.dirty = true; draw(); paint(); }), btn('snp-go', '確認', () => closePop(true)));
    el.append(cs, ta, bt); ['pointerdown', 'pointermove', 'pointerup'].forEach(t => el.addEventListener(t, e => e.stopPropagation()));
    ov.appendChild(el); S.pop = { i, el, ta, s }; placePop(); draw();
    if (fresh || !s.text) { try { ta.focus({ preventScroll: true }); } catch (e) { ta.focus(); } }
  }
  function placePop() {
    if (!S || !S.pop) return; const { el, s } = S.pop, [x, y] = badge(s), vv = window.visualViewport;
    const onLeft = col.classList.contains('left'), x0 = onLeft ? 70 : 8, x1 = innerWidth - (onLeft ? 8 : 70);   // 不要被右上角那排按鍵蓋住
    el.style.width = Math.min(276, x1 - x0) + 'px';
    const top0 = vv ? vv.offsetTop : 0, vh = vv ? vv.height : innerHeight, W = el.offsetWidth, H = el.offsetHeight;
    let left = Math.min(Math.max(x0, x - 24), x1 - W), top = y + 20;
    if (top + H > top0 + vh - 8) top = y - 20 - H;
    if (top < top0 + 8) top = Math.max(top0 + 8, top0 + vh - H - 8);
    el.style.left = left + 'px'; el.style.top = top + 'px';
  }
  function closePop(commit) {
    if (!S || !S.pop) return; const { el, ta, s } = S.pop; S.pop = null;
    if (commit !== false) { const v = ta.value.trim().slice(0, 500); if (v !== (s.text || '')) { s.text = v; S.dirty = true; } }
    el.remove(); draw(); paint();
  }
  function thaw(msg) {
    if (!ov) return;
    removeEventListener('popstate', onPop); removeEventListener('resize', fit); if (window.visualViewport) visualViewport.removeEventListener('resize', placePop);
    S.pop = null; while (S.strokes.length) drop(S.strokes.length - 1);
    ov.remove(); ov = null;
    S.vids.forEach(v => { if (v.was) { try { const p = v.el.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} } });
    S = null; paint(); if (msg) toast(msg);
  }
  /* 存檔前把每一筆翻成「標到什麼、從哪搬到哪」 */
  function probe(s) {
    const spot = (x, y, not) => { const e = under(x, y, not); if (!e) return null; const bl = cardOf(e), r = bl.getBoundingClientRect(); return { el: about(e), block: bl !== e ? about(bl) : null, node: bl, at: r.width && r.height ? [r3((x - r.left) / r.width), r3((y - r.top) / r.height)] : null }; };
    const half = (t, y) => { if (!t) return ''; const r = t.node.getBoundingClientRect(); delete t.node; return y < r.top + r.height / 2 ? '上面' : '下面'; };
    if (s.kind === 'move') {
      const a = mid(s.rect), nr = nowRect(s), b = mid(nr), t = spot(b[0], b[1], s.el), h = half(t, b[1]), l = Math.min(s.rect[0], nr[0]), tp = Math.min(s.rect[1], nr[1]);
      return { pts: [a, b], rect: s.rect, d: s.d, box: [l, tp, Math.max(s.rect[0], nr[0]) + s.rect[2] - l, Math.max(s.rect[1], nr[1]) + s.rect[3] - tp], from: { el: about(s.el), block: null }, to: t, to_half: h, around: about(s.el), inside: [] };
    }
    if (s.kind === 'arrow') {
      const [a, b] = s.pts, f = spot(a[0], a[1]), t = spot(b[0], b[1]), h = half(t, b[1]); if (f) delete f.node;
      return { box: [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])], from: f, to: t, to_half: h, around: f ? f.el : null, inside: [] };
    }
    const b = bboxOf(s.pts), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, inside = [], seen = new Set(), u = s.el ? null : under(cx, cy), box = s.el || (u && cardOf(u));
    for (const fx of [.2, .5, .8]) for (const fy of [.2, .5, .8]) { const e = under(b[0] + (b[2] - b[0]) * fx, b[1] + (b[3] - b[1]) * fy); if (e && !seen.has(e) && inside.length < 5) { seen.add(e); inside.push(about(e)); } }
    const o = { box: [b[0], b[1], b[2] - b[0], b[3] - b[1]], around: box ? about(box) : null, inside }; if (s.snap) o.snap = s.snap; if (box) o.rel = relOf(o.box, box);
    for (const v of S.vids) { const [l, t, w, h] = v.box; if (cx >= l && cx <= l + w && cy >= t && cy <= t + h && w && h) o.on_video = { i: v.i, x: +((b[0] - l) / w).toFixed(3), y: +((b[1] - t) / h).toFixed(3), w: +((b[2] - b[0]) / w).toFixed(3), h: +((b[3] - b[1]) / h).toFixed(3) }; }
    return o;
  }
  /* 儲存：只存檔，畫面還是定住；要恢復按「啟動」。同一張再按儲存是更新同一筆。 */
  function save() {
    closePop();
    if (!S.strokes.length) { toast('還沒標示。先點畫面，或圈一塊。'); return false; }
    const strokes = S.strokes.map((s, i) => Object.assign({ n: i + 1, kind: s.kind, tags: s.tags.slice(), text: s.text || '', pts: s.pts }, probe(s)));
    const m = {
      id: S.id, at: S.at.toISOString(), page: CFG.page, ver: CFG.ver, where: S.where.label, head: S.where.head, head_id: S.where.head_id, hash: location.hash || '',
      view: [innerWidth, innerHeight], scroll: [S.sx, S.sy], dark: !!(window.matchMedia && matchMedia('(prefers-color-scheme:dark)').matches),
      video: S.vids.map(v => ({ i: v.i, src: v.src, t: v.t, dur: v.dur, box: v.box })), strokes, note: '', done: false, reply: '', sync: 'local',
      open: S.open || [], doc: [document.documentElement.scrollWidth, document.documentElement.scrollHeight], fmt: 2
    };
    if (typeof CFG.extra === 'function') { try { const x = CFG.extra(m); if (x && typeof x === 'object') for (const k2 in x) if (!(k2 in m) || k2 === 'src' || k2 === 'geo') m[k2] = x[k2]; } catch (e) {} }
    const k = marks.findIndex(x => x.id === m.id); if (k >= 0) marks[k] = m; else marks.push(m); copied = false; keep();
    S.dirty = false; S.saved = true; paint();
    const n = marks.indexOf(m) + 1;
    if (cloud === 'on') { push(m); toast('已儲存第 ' + n + ' 張，已送給 AI。按「啟動」恢復操作。'); }
    else if (cloud === 'wait') toast('已儲存第 ' + n + ' 張，連上後會自動送出。按「啟動」恢復操作。');
    else toast('已儲存第 ' + n + ' 張（存在這台裝置）。按「啟動」恢復操作。');
    return true;
  }

  /* ---------- 已標的清單 ---------- */
  const hm = iso => { const d = new Date(iso); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const cut = o => o ? ((o.block || o.el).text || o.el.text || '').slice(0, 24) : '';
  const line = s => {
    const say = (s.tags && s.tags.length ? s.tags.join('、') : '') + (s.text ? (s.tags && s.tags.length ? '；' : '') + '「' + s.text + '」' : '');
    if (s.kind === 'arrow' || s.kind === 'move') return '第 ' + s.n + (s.kind === 'move' ? ' 處（摳搬）：把「' : ' 處（箭頭）：把「') + cut(s.from) + '」搬到「' + cut(s.to) + '」的' + (s.to_half || '旁邊') + (say ? '｜' + say : '');
    return '第 ' + s.n + ' 處' + (say ? '：' + say : '') + (s.around && s.around.text ? '｜標在「' + s.around.text.slice(0, 30) + '」' : '');
  };
  function asText() {
    const todo = marks.filter(m => !m.done), out = ['【要改的地方 ' + todo.length + ' 張】' + CFG.page + (CFG.ver ? '（' + CFG.ver + '）' : '')];
    todo.forEach((m, i) => {
      out.push('', '#' + (i + 1) + ' ' + m.where + '（' + hm(m.at) + '，畫面 ' + m.view.join('×') + '，捲到 ' + m.scroll[1] + (m.video.length ? '，影片 ' + mmss(m.video[0].t) : '') + '）');
      m.strokes.forEach(s => out.push('  ' + line(s))); if (m.note) out.push('  說明：' + m.note);
      out.push('  資料：' + JSON.stringify({ id: m.id, hash: m.hash, head_id: m.head_id, boxes: m.strokes.map(s => [s.box, s.around && (s.around.id || s.around.in)]) }));
    });
    return out.join('\n');
  }
  function openList() { if (listEl) return; document.querySelectorAll('.snp-toast').forEach(e => e.remove()); listEl = $('div', 'snp-list'); document.body.appendChild(listEl); paint(); }
  function closeList() { if (!listEl) return; listEl.remove(); listEl = null; paint(); }
  function renderList() {
    const keepTa = listEl.querySelector('textarea'); listEl.textContent = '';
    const xb = btn('snp-x', '✕', closeList); xb.setAttribute('aria-label', '關閉'); listEl.appendChild(xb);
    const und = marks.filter(m => !m.done), cnt = a => a.reduce((n, m) => n + (m.strokes || []).length, 0), sent = und.filter(m => m.sync === 'cloud').length;
    listEl.appendChild($('h2', '', '結算（' + und.length + ' 張，共 ' + cnt(und) + ' 處）'));
    const uns = und.length - sent, needCopy = uns > 0 && cloud !== 'wait' && !copied;
    listEl.appendChild($('p', 'snp-sum', und.length ? [sent ? '已送出 ' + sent + ' 張' : '', uns ? '只在這台裝置 ' + uns + ' 張' : ''].filter(Boolean).join('、') + (marks.length - und.length ? '；另外 ' + (marks.length - und.length) + ' 張 AI 已處理' : '') + '。' + (needCopy ? '還沒交給 AI：按「複製全部」，貼到對話。' : uns && copied ? '已複製，回對話貼上 AI 才看得到。' : '看過沒問題就按下面「完成」。') : marks.length ? '沒有新的標記。下面 ' + marks.length + ' 張 AI 已處理。' : '還沒有標記。'));
    if (cloud !== 'on') listEl.appendChild($('p', '', cloud === 'wait' ? '正在連線。連上後會自動送出。' : '這個頁面現在沒有連線，標記只存在這台裝置。'));
    marks.slice().reverse().forEach(m => {
      const it = $('div', 'snp-it'), row = $('div', 'row');
      it.appendChild($('b', '', m.where + (m.video && m.video.length ? '｜影片 ' + mmss(m.video[0].t) : '')));
      m.strokes.forEach(s => it.appendChild($('small', '', line(s)))); if (m.note) it.appendChild($('small', '', '說明：' + m.note));
      const st = $('span', 'st', hm(m.at) + '｜' + (m.done ? '已處理' + (m.reply ? '：' + m.reply : '') : m.sync === 'cloud' ? '已送出' : m.sync === 'fail' ? '送出失敗，只在這台裝置' : '只在這台裝置'));
      const del = btn('', '刪除', () => { if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = '再按一次刪除'; del.style.borderColor = del.style.color = '#e0102e'; setTimeout(() => { if (del.isConnected) { delete del.dataset.sure; del.textContent = '刪除'; del.style.borderColor = del.style.color = ''; } }, 4000); return; }
        marks = marks.filter(x => x !== m); copied = false; keep(); if (db && m.sync === 'cloud') db.doc(CFG.coll + '/' + m.id).delete().catch(() => {}); renderList(); });
      row.append(st, del);
      it.appendChild(row); listEl.appendChild(it);
    });
    if (keepTa) listEl.appendChild(keepTa);
    const foot = $('div', 'snp-foot');
    const cp = btn(needCopy ? 'snp-go' : '', '複製全部', () => {
      const t = asText(), show = () => { let ta = listEl.querySelector('textarea'); if (!ta) { ta = $('textarea'); ta.readOnly = true; ta.setAttribute('aria-label', '標記內容'); listEl.insertBefore(ta, foot); } ta.value = t; ta.focus(); ta.select(); toast('自動複製不了。長按上面的文字框，選「全選」再「複製」。'); };
      try { navigator.clipboard.writeText(t).then(() => { copied = true; renderList(); toast('已複製。回對話貼上就好。'); }, show); } catch (e) { show(); }
    });
    foot.append(btn('', '繼續標', closeList), cp, btn(needCopy ? '' : 'snp-go', '完成', finish)); listEl.appendChild(foot);
  }
  /* 完成：明顯的結束畫面，寫清楚送出了沒、下一步做什麼 */
  function finish() {
    const und = marks.filter(m => !m.done), k = und.reduce((n, m) => n + (m.strokes || []).length, 0), sent = und.filter(m => m.sync === 'cloud').length; let extra = '';
    if (typeof CFG.onDone === 'function') { try { const r = CFG.onDone(marks.slice()); if (typeof r === 'string') extra = r; } catch (e) {} }
    const uns = und.length - sent, back = () => { closeList(); folded = true; paint(); };
    if (!und.length) { back(); toast('沒有新的標記。'); return; }
    if (!uns) { back(); toast('✔ 結算完成：' + und.length + ' 張、' + k + ' 處都送給 AI 了。' + (extra || '回對話說一聲「標好了」就行。'), 6500); return; }
    listEl.textContent = ''; listEl.classList.add('fin'); const d = $('div', 'snp-done'); d.setAttribute('role', 'status');
    const wait = cloud === 'wait';
    d.append($('div', 'ck no', '!'), $('h2', '', wait ? '還沒送出' : copied ? '已複製，還沒貼給 AI' : '還沒交給 AI'));
    d.append($('p', '', und.length + ' 張、' + k + ' 處。其中 ' + uns + ' 張只存在這台裝置，AI 還看不到。'),
      $('p', '', wait ? '連上後會自動送出。連不上就按「回去結算」，再按「複製全部」，貼到對話。' : copied ? '回對話貼上，AI 才看得到。' : '按「回去結算」，再按「複製全部」，貼到對話給 AI。'));
    if (extra) d.appendChild($('p', '', extra));
    d.appendChild(btn(copied ? '' : 'snp-go', '回去結算', () => { listEl.classList.remove('fin'); renderList(); }));
    d.appendChild(btn(copied ? 'snp-go' : '', '回到頁面', back));
    listEl.appendChild(d);
  }
  paint();
  window.SNAP = { marks: () => marks, text: asText, state: () => cloud, locate, reopen, find: findKey };
})();
