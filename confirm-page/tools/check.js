#!/usr/bin/env node
// Check page data without a browser, using the page's own checker (additions.js), so there is only one set of rules.
// 不開瀏覽器檢查頁面資料。直接載入頁面本身的檢查程式（additions.js），規則只有一套。
// Usage / 用法: node check.js <page.json> [more.json …]
// Prints "ok sha1:<fingerprint>" or the problems; exit code 1 if any file has problems.
const fs=require('fs'),path=require('path'),vm=require('vm');
const src=fs.readFileSync(path.join(__dirname,'additions.js'),'utf8').replace('<<SAMPLE>>','null');
const noop=()=>{},el={addEventListener:noop};
const ctx={console,TextEncoder,TextDecoder,atob,btoa,Uint8Array,Uint32Array,Map,Set,
 document:{title:'',URL:'',documentElement:{},addEventListener:noop,querySelector:()=>null},navigator:{language:'en'},
 addEventListener:noop,$:()=>null,matchMedia:()=>({matches:false})};
vm.createContext(ctx);
vm.runInContext(src+'\n;globalThis.__run=(raw)=>{let d,e;try{d=JSON.parse(raw);PG_LANG=d&&d.lang==="en"?"en":"zh";e=pgCheck(d)}catch(x){PG_LANG="en";e=[T("頁面資料不是合格的 JSON")+" ("+x.message+")"]}return {e,sha:e.length?"":pgSha(d)}};',ctx,{filename:'additions.js'});
const files=process.argv.slice(2);
if(!files.length){console.error('usage: node check.js <page.json> [more.json …]');process.exit(2)}
let bad=0;
for(const f of files){
 const r=ctx.__run(fs.readFileSync(f,'utf8'));
 if(r.e.length){bad++;console.log(f+': '+r.e.length+' problem(s)');for(const x of r.e)console.log('  - '+x)}
 else console.log(f+': ok sha1:'+r.sha)
}
process.exit(bad?1:0)
