#!/usr/bin/env node
// Rebuild example-pack.json / example-handoff.md from the answered sample page.
// 從已答範例頁重產範例任務包。用法：node make_example.js <out-dir>（CI 比對用）
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const M = require('./make_pack.js');
const out = process.argv[2] || path.join(__dirname, '..');
const d = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'confirm-page', 'tools', 'samples', 'sample_已答.json'), 'utf8'));
M.P.start(d);
const reply = M.P.pgReply();
const { result, ...page } = d;
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'ex-'));
fs.writeFileSync(path.join(tmp, 'page.json'), JSON.stringify(page));
const r = cp.spawnSync('node', [path.join(__dirname, 'make_pack.js'), path.join(tmp, 'page.json'), '-', tmp], { input: reply, encoding: 'utf8' });
if (r.status !== 0) { console.error(r.stderr); process.exit(1); }
fs.copyFileSync(path.join(tmp, 'pack.json'), path.join(out, 'example-pack.json'));
fs.copyFileSync(path.join(tmp, 'handoff.md'), path.join(out, 'example-handoff.md'));
fs.writeFileSync(path.join(out, 'example-reply.txt'), reply + '\n');
console.log(r.stdout.trim());
