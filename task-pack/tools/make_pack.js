#!/usr/bin/env node
// Turn a confirm page's two outputs (page data + the person's reply) into a task pack.
// 把確認頁的兩個產出（頁面資料＋回覆文字）變成任務包。任務包不再塞在確認頁的大檔裡。
//
// Usage / 用法:
//   node make_pack.js <page> <reply.txt> <out-dir>
//   <page> = page data .json, a built confirm page .html, or a confirm-page link (…#p=…)
//   <reply.txt> = the text from "Copy reply"; "-" reads it from stdin
// Writes / 產出:
//   <out-dir>/page.answered.json  the page with `result` filled in (opens read-only in the confirm page = the record)
//   <out-dir>/pack.json           format plansign-pack/1
//   <out-dir>/handoff.md          what the next AI reads (no earlier chat needed)
// Exit / 結束碼: 0 ok · 1 usage or file error · 2 refused (wrong version, bad reply, missing consent) · 3 "misunderstood" (no pack)
//   · 4 pack written but not ready: output or acceptance missing (listed in pack.missing; never invented)
//
// It loads the confirm page's own code (confirm-page/tools/additions.js), so the reply words,
// the fingerprint and the checks are the same ones the page uses. After parsing, it rebuilds the
// reply from the parsed answers with the page's own code; if that is not the same text, it refuses.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib');
const TOOL = 'make_pack 0.1';

function die(code, msg) { console.error(msg); process.exit(code); }

// ---- load the confirm page code ----
const ADD = path.join(__dirname, '..', '..', 'confirm-page', 'tools', 'additions.js');
const src = fs.readFileSync(ADD, 'utf8').replace('<<SAMPLE>>', 'null');
const noop = () => {};
const ctx = { console, TextEncoder, TextDecoder, atob, btoa, Uint8Array, Uint32Array, Map, Set,
  document: { title: '', URL: '', documentElement: {}, addEventListener: noop, querySelector: () => null },
  navigator: { language: 'en' }, localStorage: { getItem: () => null, setItem: noop },
  addEventListener: noop, $: () => null, matchMedia: () => ({ matches: false }) };
vm.createContext(ctx);
vm.runInContext(src + `
;globalThis.__pg = {
  start: (d) => { pgStart(d, false); return PG; },
  check: (d) => { PG_LANG = d && d.lang === 'en' ? 'en' : 'zh'; return pgCheck(d); },
  T, pgOne, pgCut, pgLab, pgOpts, pgSent, pgStyle, pgReply, pgSha,
  get PG() { return PG; }
};`, ctx, { filename: 'additions.js' });
const P = ctx.__pg;

// ---- read the page (json, built html, or link) ----
function readPage(arg) {
  let raw;
  const hash = arg.indexOf('#p=');
  if (hash >= 0 && !fs.existsSync(arg)) {
    const b64 = arg.slice(hash + 3).replace(/-/g, '+').replace(/_/g, '/');
    try { raw = zlib.inflateRawSync(Buffer.from(b64, 'base64')).toString('utf8'); }
    catch (e) { die(2, 'The link is cut off or broken / 連結不完整或壞了: ' + e.message); }
  } else {
    let text;
    try { text = fs.readFileSync(arg, 'utf8'); } catch (e) { die(1, 'Cannot read / 讀不到: ' + arg); }
    if (/\.html?$/i.test(arg)) {
      const m = text.match(/<script id="pagedata" type="application\/json">([\s\S]*?)<\/script>/);
      if (!m || !m[1].trim()) die(2, 'This HTML has no page data inside / 這個 HTML 裡沒有頁面資料');
      raw = m[1];
    } else raw = text;
  }
  let d;
  try { d = JSON.parse(raw); } catch (e) { die(2, 'Page data is not valid JSON / 頁面資料不是合格的 JSON: ' + e.message); }
  const errs = P.check(d);
  if (errs.length) die(2, 'Page data has problems / 頁面資料有問題:\n  - ' + errs.join('\n  - '));
  if (d.result) die(2, 'This page is already answered (has result) / 這頁已經有答案（result）');
  return d;
}

// ---- parse the reply into the page's own `result` shape ----
function parseReply(d, replyText) {
  const PG = P.start(d), T = P.T, one = P.pgOne;
  const lines = replyText.replace(/\r/g, '').split('\n').map(s => s.trim()).filter(Boolean);
  const fail = (m) => { throw new Error(m); };
  if (!lines.length) fail('The reply is empty / 回覆是空的');

  // version line: last line, carries the fingerprint
  const last = lines[lines.length - 1], vHead = T('版本｜');
  if (!last.startsWith(vHead)) fail('Last line is not the version line / 最後一行不是版本行: ' + last);
  const m = last.match(/sha1:([0-9a-f]{40})$/);
  if (!m) fail('No fingerprint on the version line / 版本行沒有指紋');
  if (m[1] !== PG.sha) fail(`Fingerprint does not match: reply ${m[1]}, page ${PG.sha}. The reply was made on another version of the page. / 指紋對不上：回覆是在另一版題目上答的。`);

  // misunderstood
  const wrongHead = T('理解有誤：');
  if (lines[0].startsWith(wrongHead)) {
    if (lines.length !== 2) fail('A "misunderstood" reply has exactly two lines / 「理解有誤」的回覆只有兩行');
    return { wrong: lines[0].slice(wrongHead.length) };
  }

  const head = (d.replyHead ? one(d.replyHead) : T('Plansign 回覆')) + '｜' + one(d.title) + T('｜第 {n} 輪', { n: d.round });
  if (lines[0] !== head) fail('First line does not match this page / 第一行跟這頁不合:\n  got  ' + lines[0] + '\n  want ' + head);

  const answers = {}, vetoes = {}, consents = [];
  let plan;
  const units = [...(d.decisions || []).map(x => ({ k: 'decisions', x })), ...PG.todo.map(x => ({ k: 'todo', x }))];
  const groups = new Map();
  for (const q of d.questions) if (q.group) {
    const g = q.group;
    if (!groups.has(g.id)) groups.set(g.id, { head: [g.id, g.label, g.mark].filter(Boolean).map(one).join(' '), qs: [] });
    groups.get(g.id).qs.push(q);
  }
  const qPrefix = (q) => q.id + (q.short ? ' ' + (d.lang === 'en' ? one(q.short).replace(/[：:]+/g, '').trim() : q.short.replace(/[\s：:]+/g, '')) : '') + T('：');
  const colon = T('：');

  function answerFrom(q, text) {
    const opts = P.pgOpts(q);
    for (const o of opts) if (o.needText && text.startsWith(o.label + colon)) return { choice: o.label, text: text.slice((o.label + colon).length) };
    for (const o of opts) if (!o.needText && one(o.label) === text) return { choice: o.label };
    const mark = T('（改過）');
    if (text.endsWith(mark)) {
      // The reply does not say which option was edited; keep the closest one (the edited text is what counts).
      const e = text.slice(0, -mark.length);
      const plain = opts.filter(o => !o.needText);
      const score = (a, b) => { const s = new Set(a); let n = 0; for (const c of b) if (s.has(c)) n++; return n; };
      const best = plain.reduce((p, o) => (score(o.label, e) > score(p.label, e) ? o : p), plain[0]);
      return { choice: best.label, edit: e, editedFromGuess: true };
    }
    fail(`${q.id}: answer is not one of the options / 答案不是任何一個選項: ${text}`);
  }

  let group = null;
  for (const line of lines.slice(1, -1)) {
    // group header and sentence lines
    const g = [...groups.values()].find(x => x.head === line);
    if (g) { group = g; continue; }
    if (group) {
      const q = group.qs.find(q => line.startsWith(q.n + ' '));
      if (q) { answers[q.id] = answerFrom(q, line.slice(String(q.n).length + 1)); continue; }
    }
    // single questions
    const q = d.questions.find(q => !q.group && line.startsWith(qPrefix(q)));
    if (q) { group = null; answers[q.id] = answerFrom(q, line.slice(qPrefix(q).length)); continue; }
    // least liked (style)
    const qd = d.questions.find(q => line.startsWith(T('最不喜歡 {id}：', { id: q.id })));
    if (qd) { answers[qd.id] = { ...(answers[qd.id] || {}), dislike: line.slice(T('最不喜歡 {id}：', { id: qd.id }).length) }; continue; }
    // notes
    const qn = d.questions.find(q => line.startsWith(T('補充 {id}：', { id: q.id })));
    if (qn) { answers[qn.id] = { ...(answers[qn.id] || {}), note: line.slice(T('補充 {id}：', { id: qn.id }).length) }; continue; }
    // explicit consent
    const c = units.find(u => line === T('明確同意｜{lab}第{id}件（{name}）不能撤回，照做。', { lab: P.pgLab(u.k), id: u.x.id, name: P.pgCut(one(u.x.text)) }));
    if (c) { consents.push(c.x.id); continue; }
    // veto
    const v = units.find(u => line.startsWith(T('否決｜{lab}第{id}件（{name}）不要。', { lab: P.pgLab(u.k), id: u.x.id, name: P.pgCut(one(u.x.text)) })));
    if (v) {
      let rest = line.slice(T('否決｜{lab}第{id}件（{name}）不要。', { lab: P.pgLab(v.k), id: v.x.id, name: P.pgCut(one(v.x.text)) }).length);
      const sep = T('#sep'); if (sep && rest.startsWith(sep)) rest = rest.slice(sep.length);
      const W = T('原因：'), E = T('改成：'), J = T('；');
      let why = '', edit = '';
      if (rest.startsWith(W)) {
        rest = rest.slice(W.length);
        const i = rest.lastIndexOf(J + E);
        if (i >= 0) { why = rest.slice(0, i); edit = rest.slice(i + (J + E).length); } else why = rest;
      } else if (rest.startsWith(E)) edit = rest.slice(E.length);
      else if (rest) fail('Veto line not understood / 看不懂這行否決: ' + line);
      vetoes[v.x.id] = { why, edit };
      continue;
    }
    // plan change
    const pc = T('方案變了：');
    if (line.startsWith(pc) && d.plan) {
      const pre = one(d.plan.current) + ' → ';
      const rest = line.slice(pc.length);
      if (!rest.startsWith(pre)) fail('Plan line not understood / 看不懂方案這行: ' + line);
      plan = d.plan.choices.find(c => one(c) === rest.slice(pre.length));
      if (plan === undefined) fail('Plan is not one of the choices / 方案不在選項裡: ' + line);
      continue;
    }
    fail('Line not understood / 看不懂這行: ' + line);
  }
  const miss = d.questions.filter(q => !answers[q.id] || answers[q.id].choice === undefined).map(q => q.id);
  if (miss.length) fail('Unanswered / 沒答: ' + miss.join(', '));
  for (const u of units) if (u.x.irreversible && !vetoes[u.x.id] && !consents.includes(u.x.id))
    fail(`${u.x.id} cannot be undone and has neither explicit consent nor a veto / 不能撤回卻沒有明確同意也沒否決`);
  const r = { answers, vetoes, consents };
  if (plan !== undefined) r.plan = plan;
  return r;
}

// ---- make sure the parse is exact: rebuild the reply with the page's own code ----
function roundTrip(d, result, replyText) {
  const clean = (r) => { const o = JSON.parse(JSON.stringify(r)); for (const a of Object.values(o.answers || {})) delete a.editedFromGuess; return o; };
  P.start({ ...d, result: clean(result) });
  const again = P.pgReply();
  const norm = (s) => s.replace(/\r/g, '').split('\n').map(x => x.trim()).filter(Boolean).join('\n');
  return norm(again) === norm(replyText) ? null : again;
}

// ---- the pack ----
function makePack(d, r, sha) {
  const PG = P.start(d), one = P.pgOne, en = d.lang === 'en';
  const units = [...(d.decisions || []).map(x => ({ k: 'decisions', x })), ...PG.todo.map(x => ({ k: 'todo', x }))];
  const item = (u) => ({ id: u.x.id, text: one(u.x.text), ...(u.x.reason ? { reason: one(u.x.reason) } : {}), ...(u.x.irreversible ? { irreversible: true } : {}),
    ...Object.fromEntries(['input', 'output', 'acceptance'].filter(f => typeof u.x[f] === 'string' && u.x[f].trim()).map(f => [f, one(u.x[f])])) });
  const answers = d.questions.map(q => {
    const a = r.answers[q.id], o = P.pgOpts(q).find(o => o.label === a.choice) || {};
    const final = a.text !== undefined ? a.text : a.edit !== undefined ? a.edit : a.choice;
    return { id: q.id, ...(q.short ? { short: q.short } : {}), question: one(q.quote || q.title), answer: final,
      ...(o.other ? { other: true } : {}), ...(a.edit !== undefined ? { edited: true } : {}),
      ...(o.effect && !o.needText && a.edit === undefined ? { effect: o.effect } : {}),
      ...(q.recommend !== undefined && d.kind !== 'blind' ? { followedRecommendation: a.choice === q.recommend && a.edit === undefined } : {}),
      ...(a.note ? { note: a.note } : {}), ...(a.dislike ? { dislike: a.dislike } : {}) };
  });
  const consented = new Set(r.consents);
  const doNow = units.filter(u => u.k === 'todo' && !r.vetoes[u.x.id]).map(u => ({ ...item(u), ...(u.x.irreversible ? { consent: consented.has(u.x.id) } : {}) }));
  const keep = units.filter(u => u.k === 'decisions' && !r.vetoes[u.x.id]).map(item);
  const vetoed = units.filter(u => r.vetoes[u.x.id]).map(u => ({ ...item(u), section: u.k, ...(r.vetoes[u.x.id].why ? { why: r.vetoes[u.x.id].why } : {}), ...(r.vetoes[u.x.id].edit ? { changeTo: r.vetoes[u.x.id].edit } : {}) }));
  // Pack id = page + round + answers: the same page answered differently must not share an id.
  const id = 'P-' + sha.slice(0, 8) + '-r' + d.round + '-' + P.pgSha({ answers: r }).slice(0, 6);
  // The pack never invents what the page did not say: list what is missing instead.
  const missing = [];
  if (!d.intent) missing.push({ field: 'intent', why: en ? 'The page has no goal sentence.' : '頁上沒有目標句。' });
  if (!doNow.length) missing.push({ field: 'doNow', why: en ? 'Nothing to do: the page lists no work, or all of it was vetoed.' : '沒有要做的事：頁上沒列，或全被否決。' });
  for (const x of doNow) for (const f of ['output', 'acceptance']) if (!x[f]) missing.push({ item: x.id, field: f,
    why: en ? (f === 'output' ? 'What to hand back is not on the page.' : 'How to tell it is done is not on the page.') : (f === 'output' ? '頁上沒寫要交什麼。' : '頁上沒寫怎樣算完成。') });
  const L = en ? {
    stop: ['Do only the items under "do now". Anything else needs a new confirm page.',
      'Vetoed items are forbidden; where a veto says "change to", do that instead only if it is also listed under "do now", otherwise ask.',
      'Never do an action that cannot be undone unless it is listed with consent: true.',
      'If an answer turns out to be impossible or wrong, stop and report; do not pick another option yourself.'],
    report: `Report each item as: ${id} <item id> done|stopped — <evidence: file, link, or output>. No evidence, no "done".`
  } : {
    stop: ['只做「這次要做」裡的事；其他事要另出確認頁。',
      '被否決的事禁止做；否決寫了「改成」的，只有也列在「這次要做」才照改，否則先問。',
      '不能撤回的動作，只有標 consent: true 的才能做。',
      '答案做起來行不通或有錯，停下回報，不自己換選項。'],
    report: `每件照這樣回報：${id} <件號> 完成|停下 — <證據：檔案、連結或輸出>。沒有證據不算完成。`
  };
  return {
    format: 'plansign-pack/1', id, madeBy: TOOL, ready: !missing.length, missing,
    source: { title: one(d.title), round: d.round, ...(d.version ? { version: one(d.version) } : {}), kind: d.kind, lang: en ? 'en' : 'zh', sha1: sha,
      note: en ? 'page.answered.json is the full record; open it in the confirm page to see it read-only.' : 'page.answered.json 是完整紀錄；放進確認頁會唯讀顯示。' },
    ...(d.intent ? { intent: { text: one(d.intent.text), ...(d.intent.because ? { because: one(d.intent.because) } : {}) } } : {}),
    answers, doNow, keepDecisions: keep, vetoed,
    ...(d.plan ? { plan: { label: one(d.plan.label || ''), current: one(d.plan.current), chosen: one(r.plan !== undefined ? r.plan : d.plan.current), changed: r.plan !== undefined } } : {}),
    ...(Array.isArray(d.steps) && d.steps.length ? { steps: d.steps.map(s => ({ title: one(s.title), status: s.status, ...(s.goal ? { goal: one(s.goal) } : {}), ...(s.method ? { method: one(s.method) } : {}) })) } : {}),
    stopRules: L.stop, report: L.report
  };
}

function handoff(p) {
  const en = p.source.lang === 'en', o = [];
  const li = (x) => `- ${x.id} ${x.text}` + (x.reason ? (en ? ` (why: ${x.reason})` : `（理由：${x.reason}）`) : '')
    + [['input', en ? 'Uses' : '用到'], ['output', en ? 'Hand back' : '要交'], ['acceptance', en ? 'Done when' : '怎樣算完成']].filter(([f]) => x[f]).map(([f, l]) => `\n  - ${l}${en ? ': ' : '：'}${x[f]}`).join('');
  if (en) {
    o.push(`# Task pack ${p.id}`, '', `From confirm page "${p.source.title}", round ${p.source.round}, fingerprint ${p.source.sha1}.`, 'Read only this file. Do not rely on the earlier chat.', '');
    if (!p.ready) { o.push('## NOT READY — fill these in first. Do not make them up.', 'Send them back to the AI that wrote the page. Ask the person only if it needs a new decision.'); for (const m of p.missing) o.push(`- ${m.item ? m.item + ' ' : ''}${m.field}: ${m.why}`); o.push(''); }
    o.push('> For the AI taking over: do only the items under "Do now"; skip anything else, and never do vetoed items. Report each item in the "Report back" format, with evidence. If an answer cannot be done or looks wrong, stop and report; do not swap in your own option.', '');
    if (p.intent) o.push('## Goal', p.intent.text + (p.intent.because ? ` Because: ${p.intent.because}` : ''), '');
    o.push('## What the person chose');
    for (const a of p.answers) o.push(`- ${a.id}${a.short ? ' ' + a.short : ''}: ${a.question} → **${a.answer}**${a.edited ? ' (their own wording)' : ''}${a.other ? ' (their own answer)' : ''}${a.note ? ` Note: ${a.note}` : ''}${a.dislike ? ` Least liked: ${a.dislike}` : ''}`);
    o.push('', '## Do now'); for (const x of p.doNow) o.push(li(x) + (x.irreversible ? ' **[cannot be undone — explicit consent given]**' : ''));
    if (p.keepDecisions.length) { o.push('', '## Already decided (keep)'); for (const x of p.keepDecisions) o.push(li(x)); }
    if (p.vetoed.length) { o.push('', '## Vetoed — do not do'); for (const x of p.vetoed) o.push(`- ${x.id} ${x.text}` + (x.why ? ` Reason: ${x.why}.` : '') + (x.changeTo ? ` Change to: ${x.changeTo}` : '')); }
    if (p.plan && p.plan.changed) o.push('', `## Plan changed`, `${p.plan.current} → ${p.plan.chosen}`);
    o.push('', '## Stop rules'); p.stopRules.forEach((s, i) => o.push(`${i + 1}. ${s}`));
    o.push('', '## Report back', p.report);
  } else {
    o.push(`# 任務包 ${p.id}`, '', `來源：確認頁「${p.source.title}」第 ${p.source.round} 輪，指紋 ${p.source.sha1}。`, '只讀這個檔就能做，不要靠之前的對話。', '');
    if (!p.ready) { o.push('## 不完整：先補這些，不准自己編', '交回出題的 AI 補；要新的決定才問擁有者。'); for (const m of p.missing) o.push(`- ${m.item ? m.item + ' ' : ''}${m.field}：${m.why}`); o.push(''); }
    o.push('> 給接手的 AI：只做「這次要做」裡的件，其他不做，被否決的絕不做。每件做完照「回報格式」回報並附證據；答案做不下去或看起來有錯就停下回報，不要自己換做法。', '');
    if (p.intent) o.push('## 目標', p.intent.because ? p.intent.text.replace(/[。．.！!]+$/, '') + `，因為${p.intent.because}` : p.intent.text, '');
    o.push('## 擁有者選了什麼');
    for (const a of p.answers) o.push(`- ${a.id}${a.short ? ' ' + a.short : ''}：${a.question} → **${a.answer}**${a.edited ? '（改過的說法）' : ''}${a.other ? '（自己寫的答案）' : ''}${a.note ? ` 補充：${a.note}` : ''}${a.dislike ? ` 最不喜歡：${a.dislike}` : ''}`);
    o.push('', '## 這次要做'); for (const x of p.doNow) o.push(li(x) + (x.irreversible ? ' **〔不能撤回，已明確同意〕**' : ''));
    if (p.keepDecisions.length) { o.push('', '## 已決定（照舊）'); for (const x of p.keepDecisions) o.push(li(x)); }
    if (p.vetoed.length) { o.push('', '## 被否決，不要做'); for (const x of p.vetoed) o.push(`- ${x.id} ${x.text}` + (x.why ? ` 原因：${x.why}。` : '') + (x.changeTo ? ` 改成：${x.changeTo}` : '')); }
    if (p.plan && p.plan.changed) o.push('', '## 方案改了', `${p.plan.current} → ${p.plan.chosen}`);
    o.push('', '## 停止規則'); p.stopRules.forEach((s, i) => o.push(`${i + 1}. ${s}`));
    o.push('', '## 回報格式', p.report);
  }
  return o.join('\n') + '\n';
}

// ---- main ----
if (require.main === module) {
  const [pageArg, replyArg, outDir] = process.argv.slice(2);
  if (!pageArg || !replyArg || !outDir) die(1, 'usage: node make_pack.js <page.json|page.html|link> <reply.txt|-> <out-dir>');
  const d = readPage(pageArg);
  let reply;
  try { reply = fs.readFileSync(replyArg === '-' ? 0 : replyArg, 'utf8'); } catch (e) { die(1, 'Cannot read / 讀不到: ' + replyArg); }
  let r;
  try { r = parseReply(d, reply); } catch (e) { die(2, 'Refused / 拒絕: ' + e.message); }
  const bad = roundTrip(d, r, reply);
  if (bad !== null) die(2, 'Refused / 拒絕: the reply was edited by hand or is incomplete; rebuilt reply differs. / 回覆被手動改過或不完整，重建的回覆跟原文不同:\n' + bad);
  const sha = P.pgSha(d);
  fs.mkdirSync(outDir, { recursive: true });
  const clean = JSON.parse(JSON.stringify(r)); for (const a of Object.values(clean.answers || {})) delete a.editedFromGuess;
  fs.writeFileSync(path.join(outDir, 'page.answered.json'), JSON.stringify({ ...d, result: clean }, null, 1) + '\n');
  if (r.wrong) {
    console.log((d.lang === 'en' ? 'Misunderstood — no task pack. Make a new page. Reason: ' : '理解有誤，不產生任務包，請重出題目。原因：') + r.wrong);
    process.exit(3);
  }
  const p = makePack(d, r, sha);
  fs.writeFileSync(path.join(outDir, 'pack.json'), JSON.stringify(p, null, 1) + '\n');
  fs.writeFileSync(path.join(outDir, 'handoff.md'), handoff(p));
  console.log(`${p.ready ? 'ok' : 'incomplete'} ${p.id} sha1:${sha} do-now:${p.doNow.length} vetoed:${p.vetoed.length} missing:${p.missing.length}`);
  if (!p.ready) process.exit(4);
}
module.exports = { readPage, parseReply, roundTrip, makePack, handoff, P };
