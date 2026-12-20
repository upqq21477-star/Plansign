#!/usr/bin/env node
// Tests for make_pack.js. Replies are produced by the confirm page's own reply code (additions.js),
// then parsed back; plus refusals and the command line on .json, .html and a link.
// 測試：用確認頁自己的回覆程式產生回覆，再讀回來比對；加上該拒絕的情況和命令列三種輸入。
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const M = require('./make_pack.js'), P = M.P;
const ROOT = path.join(__dirname, '..', '..');
const SAMPLES = path.join(ROOT, 'confirm-page', 'tools', 'samples');
let pass = 0, failN = 0;
const ok = (c, name) => { if (c) pass++; else { failN++; console.log('FAIL ' + name); } };

function load(f) { const d = JSON.parse(fs.readFileSync(path.join(SAMPLES, f), 'utf8')); delete d.result; return d; }
function units(d) { const PG = P.start(d); return [...(d.decisions || []), ...PG.todo]; }

// variant 0: recommended/first option, consent to every irreversible item
// variant 1: last real option or "other"/needText, notes, dislikes, vetoes (why / edit / both), plan change, an edited option
function makeResult(d, variant) {
  P.start(d);
  const answers = {};
  d.questions.forEach((q, i) => {
    const opts = P.pgOpts(q), plain = opts.filter(o => !o.needText), need = opts.find(o => o.needText);
    if (variant === 0) {
      const o = (q.recommend !== undefined && d.kind !== 'blind') ? plain.find(o => o.label === q.recommend) || plain[0] : plain[0];
      answers[q.id] = { choice: o.label };
    } else {
      if (need && i % 3 === 0) answers[q.id] = { choice: need.label, text: '自訂答案 ' + q.id + '：含冒號、與 ；分號' };
      else if (i % 3 === 1 && !P.pgSent(d, q)) answers[q.id] = { choice: plain[plain.length - 1].label, edit: plain[plain.length - 1].label + '（我改一點）' };
      else answers[q.id] = { choice: plain[plain.length - 1].label };
      if (i % 2 === 0) answers[q.id].note = '補充說明 ' + q.id;
      if (P.pgStyle(q)) answers[q.id].dislike = '字太小';
    }
  });
  const r = { answers, vetoes: {}, consents: [] };
  const us = units(d);
  us.forEach((u, i) => {
    if (variant === 1 && i % 2 === 0) r.vetoes[u.id] = [{ why: '不需要', edit: '' }, { why: '', edit: '改成別的做法' }, { why: '太早；先等', edit: '下週再做；並通知我' }][(i / 2) % 3];
    else if (u.irreversible) r.consents.push(u.id);
  });
  if (variant === 1 && d.plan && d.plan.choices) { const c = d.plan.choices.find(c => c !== d.plan.current); if (c !== undefined) r.plan = c; }
  return r;
}
function replyOf(d, r) { P.start({ ...d, result: r }); return P.pgReply(); }

const files = fs.readdirSync(SAMPLES).filter(f => f.endsWith('.json')).sort();
for (const f of files) {
  const d = load(f);
  for (const v of [0, 1]) {
    const r = makeResult(d, v), rep = replyOf(d, r);
    let got, err = '';
    try { got = M.parseReply(d, rep); } catch (e) { err = e.message; }
    ok(!err, `${f} v${v} parses: ${err}\n${rep}`);
    if (err) continue;
    ok(M.roundTrip(d, got, rep) === null, `${f} v${v} round trip`);
    for (const q of d.questions) {
      const a = got.answers[q.id], b = r.answers[q.id];
      const fin = x => x.text !== undefined ? x.text : x.edit !== undefined ? x.edit : x.choice;
      ok(fin(a) === fin(b) && (a.note || '') === (b.note || '') && (a.dislike || '') === (b.dislike || ''), `${f} v${v} ${q.id} answer kept`);
    }
    ok(JSON.stringify(Object.keys(got.vetoes).sort()) === JSON.stringify(Object.keys(r.vetoes).sort()), `${f} v${v} vetoes`);
    for (const k in r.vetoes) ok(got.vetoes[k].why === r.vetoes[k].why && got.vetoes[k].edit === r.vetoes[k].edit, `${f} v${v} veto ${k} text`);
    ok(JSON.stringify(got.consents.slice().sort()) === JSON.stringify(r.consents.slice().sort()), `${f} v${v} consents`);
    ok(got.plan === r.plan, `${f} v${v} plan`);
    const p = M.makePack(d, got, P.pgSha(d));
    ok(p.format === 'plansign-pack/1' && p.source.sha1 === P.pgSha(d), `${f} v${v} pack header`);
    ok(p.doNow.every(x => !x.irreversible || x.consent === true), `${f} v${v} irreversible in doNow all consented`);
    ok(p.vetoed.every(x => !p.doNow.some(y => y.id === x.id)), `${f} v${v} vetoed not in doNow`);
    const md = M.handoff(p);
    ok(md.includes(p.id) && md.includes(p.source.sha1), `${f} v${v} handoff`);
  }
  // misunderstood
  if (d.intent) {
    const rep = replyOf(d, { wrong: '我要的是另一件事' });
    let got; try { got = M.parseReply(d, rep); } catch (e) { got = null; }
    ok(got && got.wrong === '我要的是另一件事', `${f} misunderstood`);
  }
}

// refusals
const base = load('sample_6題_開工前.json');
const good = replyOf(base, makeResult(base, 0));
const refuse = (name, dd, rep, want) => {
  let msg = '';
  try { const r = M.parseReply(dd, rep); if (M.roundTrip(dd, r, rep) !== null) msg = 'ROUNDTRIP'; } catch (e) { msg = e.message; }
  ok(msg && (!want || msg.includes(want)), `refuse ${name}: got "${msg}"`);
};
refuse('other version of the page', { ...base, title: base.title + '（改）' }, good, 'Fingerprint');
refuse('answer edited by hand', base, good.replace(/^(Q1 [^：]+：).*$/m, '$1我自己亂改的'), 'Q1');
refuse('consent line removed', base, good.split('\n').filter(l => !l.startsWith('明確同意')).join('\n'), 'T3');
refuse('unknown line added', base, good.replace('\n版本', '\n隨便加一行\n版本'), '看不懂');
refuse('version line missing', base, good.split('\n').slice(0, -1).join('\n'), '版本');
refuse('question line missing', base, good.split('\n').filter(l => !l.startsWith('Q2')).join('\n'), 'Q2');
refuse('empty reply', base, '\n\n', 'empty');
refuse('fingerprint changed', base, good.replace(/sha1:[0-9a-f]{40}/, 'sha1:' + '0'.repeat(40)), 'Fingerprint');

// command line: .json, built .html, link
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pack-'));
const run = (args, input) => cp.spawnSync('node', [path.join(__dirname, 'make_pack.js'), ...args], { input, encoding: 'utf8' });
const sampleJson = path.join(SAMPLES, 'sample_6題_開工前.json');
fs.writeFileSync(path.join(tmp, 'reply.txt'), good);
let res = run([sampleJson, path.join(tmp, 'reply.txt'), path.join(tmp, 'a')]);
ok(res.status === 0 && /^ok P-/.test(res.stdout), 'cli json: ' + res.stderr);
const answered = JSON.parse(fs.readFileSync(path.join(tmp, 'a', 'page.answered.json'), 'utf8'));
ok(P.check(answered).length === 0, 'answered page passes the page checker: ' + P.check(answered).join('; '));
ok(P.pgSha(answered) === P.pgSha(base), 'answered page keeps the fingerprint');
ok(fs.readFileSync(path.join(tmp, 'a', 'handoff.md'), 'utf8').includes('## 這次要做'), 'cli handoff.md');
// built html
const shell = path.join(ROOT, 'confirm-page', 'plansign-confirm.html');
const html = fs.readFileSync(shell, 'utf8').replace('<script id="pagedata" type="application/json"></script>',
  '<script id="pagedata" type="application/json">' + JSON.stringify(base).replace(/</g, '\\u003c') + '</script>');
fs.writeFileSync(path.join(tmp, 'page.html'), html);
res = run([path.join(tmp, 'page.html'), '-', path.join(tmp, 'b')], good);
ok(res.status === 0, 'cli html + stdin: ' + res.stderr);
// link
const link = cp.spawnSync('python3', [path.join(ROOT, 'confirm-page', 'tools', 'make_link.py'), sampleJson, '--base', 'https://example.org/plansign-confirm.html'], { encoding: 'utf8' });
if (link.status === 0) {
  res = run([link.stdout.trim(), path.join(tmp, 'reply.txt'), path.join(tmp, 'c')]);
  ok(res.status === 0, 'cli link: ' + res.stderr);
  res = run([link.stdout.trim().slice(0, -20), path.join(tmp, 'reply.txt'), path.join(tmp, 'c2')]);
  ok(res.status === 2, 'cli cut-off link refused');
} else ok(false, 'make_link.py failed: ' + link.stderr);
// misunderstood exits 3
fs.writeFileSync(path.join(tmp, 'wrong.txt'), replyOf(base, { wrong: '不是這個' }));
res = run([sampleJson, path.join(tmp, 'wrong.txt'), path.join(tmp, 'w')]);
ok(res.status === 3 && !fs.existsSync(path.join(tmp, 'w', 'pack.json')), 'cli misunderstood exit 3, no pack');
// english
const en = path.join(SAMPLES, 'sample_en_start.json');
const enD = load('sample_en_start.json');
fs.writeFileSync(path.join(tmp, 'en.txt'), replyOf(enD, makeResult(enD, 1)));
res = run([en, path.join(tmp, 'en.txt'), path.join(tmp, 'e')]);
ok(res.status === 0 && fs.readFileSync(path.join(tmp, 'e', 'handoff.md'), 'utf8').includes('## Do now'), 'cli english: ' + res.stderr);
// refused reply exits 2
fs.writeFileSync(path.join(tmp, 'bad.txt'), good.replace(/sha1:[0-9a-f]{40}/, 'sha1:' + '1'.repeat(40)));
res = run([sampleJson, path.join(tmp, 'bad.txt'), path.join(tmp, 'x')]);
ok(res.status === 2 && !fs.existsSync(path.join(tmp, 'x')), 'cli refused exit 2, nothing written');

// missing fields are listed, never invented
{
  const pk = M.makePack(base, M.parseReply(base, good), P.pgSha(base));
  { // same page and round, different answers -> different pack id; same answers -> same id
    const other = M.makePack(base, M.parseReply(base, replyOf(base, makeResult(base, 1))), P.pgSha(base));
    const again = M.makePack(base, M.parseReply(base, good), P.pgSha(base));
    ok(other.id !== pk.id && again.id === pk.id && /^P-[0-9a-f]{8}-r\d+-[0-9a-f]{6}$/.test(pk.id), 'pack id depends on the answers');
  }
  ok(pk.ready === true && pk.missing.length === 0, 'full sample is ready');
  ok(pk.doNow.every(x => x.output && x.acceptance) && pk.doNow.find(x => x.id === 'T3').input === '舊表單（上學期）', 'output / acceptance / input carried into doNow');
  ok(M.handoff(pk).includes('怎樣算完成：') && !M.handoff(pk).includes('不完整'), 'handoff shows done-when, no not-ready block');
  const thin = JSON.parse(JSON.stringify(base)); delete thin.todo[0].acceptance; delete thin.todo[3].output;
  const rep = replyOf(thin, makeResult(thin, 0)), pt = M.makePack(thin, M.parseReply(thin, rep), P.pgSha(thin));
  ok(pt.ready === false && pt.missing.length === 2 && pt.missing.some(m => m.item === 'T1' && m.field === 'acceptance') && pt.missing.some(m => m.item === 'T4' && m.field === 'output'), 'missing fields listed per item');
  ok(!('acceptance' in pt.doNow.find(x => x.id === 'T1')), 'missing acceptance is not made up');
  ok(M.handoff(pt).startsWith('# 任務包') && M.handoff(pt).includes('## 不完整：先補這些，不准自己編'), 'handoff warns first');
  fs.writeFileSync(path.join(tmp, 'thin.json'), JSON.stringify(thin)); fs.writeFileSync(path.join(tmp, 'thin.txt'), rep);
  const rr = run([path.join(tmp, 'thin.json'), path.join(tmp, 'thin.txt'), path.join(tmp, 't')]);
  ok(rr.status === 4 && fs.existsSync(path.join(tmp, 't', 'pack.json')), 'cli incomplete exit 4, pack still written');
  const it = load('sample_逐句確認.json'), ip = M.makePack(it, M.parseReply(it, replyOf(it, makeResult(it, 0))), P.pgSha(it));
  ok(ip.ready === false && ip.missing.some(m => m.field === 'doNow'), 'page with no work is not a ready pack');
  const enP = M.makePack(enD, M.parseReply(enD, replyOf(enD, makeResult(enD, 0))), P.pgSha(enD));
  ok(enP.ready && M.handoff(enP).includes('Done when: '), 'english ready pack shows Done when');
  const hz = M.handoff(pk), he = M.handoff(enP), ht = M.handoff(pt);
  ok(hz.includes('> 給接手的 AI：') && he.includes('> For the AI taking over:'), 'worker note in the page language');
  ok(ht.indexOf('## 不完整') >= 0 && ht.indexOf('## 不完整') < ht.indexOf('> 給接手的 AI：'), 'not-ready warning comes before the worker note');
}

console.log(`${pass} passed, ${failN} failed`);
process.exit(failN ? 1 : 0);
