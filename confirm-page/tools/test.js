// Plansign 確認頁模式驗收（0.10）。用法：node test.js <Plansign.html> <輸出資料夾> [組別,組別|SHOTS]
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),crypto=require('crypto'),cp=require('child_process');
const [V08,OUT='./out',ONLY='']=process.argv.slice(2),only=ONLY?ONLY.split(','):null,here=__dirname;
fs.mkdirSync(OUT,{recursive:true});
const shell=fs.readFileSync(V08,'utf8'),LITE=shell.includes('window.PG_LITE=true'),MARK='<script id="pagedata" type="application/json"></script>';
const sample=n=>JSON.parse(fs.readFileSync(path.join(here,'samples',n),'utf8'));
const SIX=sample('sample_6題_開工前.json'),DELIVER=sample('sample_交付.json'),INTENT=sample('sample_逐句確認.json'),BLIND=sample('sample_盲測.json'),DONE=sample('sample_已答.json'),STYLE=sample('sample_風格試選.json'),GROUP=sample('sample_逐句確認_分組.json');
const canon=v=>Array.isArray(v)?'['+v.map(canon).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canon(v[k])).join(',')+'}':JSON.stringify(v);
const shaOf=d=>{const c={...d};delete c.result;return crypto.createHash('sha1').update(canon(c),'utf8').digest('hex')};
let seq=0;
function embed(d,raw){const f=path.join(OUT,'page_'+(++seq)+'.html');fs.writeFileSync(f,shell.replace(MARK,MARK.slice(0,-9)+(raw??JSON.stringify(d).replace(/</g,'\\u003c'))+'</script>'));return f}
function many(n){const d=JSON.parse(JSON.stringify(SIX));d.title='很多題的頁';d.questions=Array.from({length:n},(_,i)=>({...JSON.parse(JSON.stringify(SIX.questions[i%6])),id:'Q'+(i+1),short:SIX.questions[i%6].short+(i+1)}));return d}
let browser;const results=[];
// clip：ok＝寫得進（記在 window.__clip）；deny＝被拒；real＝用瀏覽器真的剪貼簿
async function open(file,{w=390,h=844,clip='ok',noStore=false,sandbox=false}={}){
 const ctx=await browser.newContext({viewport:{width:w,height:h},acceptDownloads:true,permissions:clip==='real'?['clipboard-read','clipboard-write']:[]}),p=await ctx.newPage();
 p.errs=[];p.reqs=[];p.downloads=0;p.dialogs=0;
 p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>{if(m.type()==='error')p.errs.push(m.text())});
 p.on('request',r=>{if(!/^(file|data|blob|about):/.test(r.url()))p.reqs.push(r.url())});p.on('download',()=>p.downloads++);p.on('dialog',d=>{p.dialogs++;d.dismiss()});
 await p.addInitScript(({clip,noStore,sandbox})=>{
  window.__clip=null;
  if(clip!=='real')Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:t=>clip==='ok'?(window.__clip=t,Promise.resolve()):Promise.reject(new Error('denied'))}});
  if(noStore||sandbox)Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new DOMException('denied','SecurityError')}});
  if(sandbox){window.__blocked=0;for(const k of ['alert','confirm','prompt'])window[k]=()=>{window.__blocked++};}
 },{clip,noStore,sandbox});
 await p.goto(/^[a-z]+:/.test(file)?file:'file://'+path.resolve(file));return p
}
const opt=(p,q,i)=>p.click(`[data-a=pgOpt][data-k="${q}|${i}"]`);
const bar=p=>p.textContent('#pgBar b');
const act=async(p,a,scope='')=>{if(a==='pgCopy')await consentAll(p);return p.click(`${scope} [data-a=${a}]`.trim())};
const toastOf=p=>p.evaluate(()=>{const t=document.getElementById('toast');return t.hidden?'':t.textContent});
const clipOf=p=>p.evaluate(()=>window.__clip);
async function answerAll(p,d,pick=()=>0,consent=true){for(const q of d.questions)await opt(p,q.id,pick(q));if(consent)await consentAll(p)}
// 0.10：不能撤回的事要逐件按「我明確同意」
const consentAll=p=>p.evaluate(()=>{let n=0,b;while(n<50&&(b=document.querySelector('[data-a=pgOk][aria-pressed="false"]'))){b.click();n++}return n});
async function group(id,title,fn){
 if(only&&!only.includes(id))return;
 const t={n:0,bad:[],pages:[],ok(c,name,info=''){this.n++;if(!c)this.bad.push(name+(info?'　→ '+String(info).slice(0,300):''))},async open(f,o){const p=await open(f,o);this.pages.push(p);return p}};
 try{await fn(t);for(const p of t.pages){t.ok(!p.errs.length,'頁面沒有程式錯誤',p.errs.join(' | '));t.ok(!p.reqs.length,'沒有對外連線',p.reqs.join())}}catch(e){t.n++;t.bad.push('測試中斷：'+e.message.split('\n')[0])}
 for(const p of t.pages)await p.context().close().catch(()=>{});
 const pass=!t.bad.length;results.push({id,title,pass,checks:t.n,failed:t.bad});
 console.log((pass?'PASS ':'FAIL ')+id+'　'+title+'　('+(t.n-t.bad.length)+'/'+t.n+')');for(const b of t.bad)console.log('   ✗ '+b)
}
async function runAll(){
await group('C01','內嵌資料直接開成確認頁；現況列；第一題在手機前三屏內',async t=>{
 const p=await t.open(embed(SIX));
 t.ok(await p.evaluate(()=>document.body.dataset.view)==='page','開檔就是確認頁模式');
 t.ok(await bar(p)==='現在等你定 6 題，已答 0 題','現況列寫「等你定 6 題，已答 0 題」',await bar(p));
 t.ok((await p.title()).startsWith('社團報名表改版 · 第 1 輪'),'分頁標題是頁名和輪次',await p.title());
 const y=await p.evaluate(()=>document.getElementById('pq-Q1').getBoundingClientRect().top+scrollY);
 t.ok(y<844*3,'第一題在前三屏內（實際在第 '+(y/844).toFixed(2)+' 屏）',y);
 t.ok(y<844,'第一題在第一屏就看得到',y);
 t.ok(await p.locator('.pq').count()===6,'六題都在同一頁');
 const head=await p.textContent('#intro');t.ok(head.includes('開工前確認')&&head.includes('第 1 輪'),'標出頁種類和第幾輪',head);
 t.ok(await p.evaluate(()=>localStorage.getItem('plansign-v06-local'))===null,'沒有把範例任務寫進任務暫存');
 const q1=await p.textContent('#pq-Q1');
 for(const s of ['報名表要留幾題？','現在的表有 14 題','對你的差別','留 6 題，只問錄取要用的','最快填完。','建議','其他','為什麼這樣建議','把握中','補充我的要求'])t.ok(q1.includes(s),'題目卡有「'+s+'」');
 t.ok(await p.locator('#pq-Q1 .option small').first().isVisible(),'每個選項選了會怎樣，直接看得到');
 t.ok(!(await p.locator('#pq-Q1 details.whyMore').evaluate(e=>e.open)),'建議依據預設收起');
 await p.click('#pq-Q1 details.whyMore summary');const why=await p.textContent('#pq-Q1 details.whyMore');
 for(const s of ['多份公開的表單研究','可能會錯','目的','原因','改變'])t.ok(why.includes(s),'展開後有「'+s+'」');
 await act(p,'pgZoom','#pq-Q1');t.ok(await p.locator('#dlg img.pgBig').isVisible(),'附圖點了會放大');await p.click('#dlg [data-a=close]');
 t.ok(!(await p.evaluate(()=>document.getElementById('dlg').open)),'放大圖可關閉')
});
await group('C02','答一題數字跟著變；「其他」沒填字不算答完；不同題不共用答案',async t=>{
 const p=await t.open(embed(SIX));
 await opt(p,'Q1',1);t.ok((await bar(p)).includes('已答 1 題'),'答一題變「已答 1 題」',await bar(p));
 t.ok(await p.textContent('#pqb-Q1')==='已答','那一題標成已答');
 t.ok((await p.textContent('#pgBar small')).includes('已答 1／共 6')&&(await p.textContent('#pgBar small')).includes('下一題：Q2'),'小字寫已答幾題和下一題',await p.textContent('#pgBar small'));
 await opt(p,'Q2',3);t.ok((await bar(p)).includes('已答 1 題')&&await p.textContent('#pqb-Q2')==='待回答','選「其他」沒填字，不算答完',await bar(p));
 await p.fill('#pq-Q2 [data-pg=t]','   ');t.ok((await bar(p)).includes('已答 1 題'),'只打空白也不算');
 await p.fill('#pq-Q2 [data-pg=t]','只要姓名必填');t.ok((await bar(p)).includes('已答 2 題')&&await p.textContent('#pqb-Q2')==='已答','填了字才算答完',await bar(p));
 const s=await p.evaluate(()=>({a:PG.a.Q1.c,b:PG.a.Q2.c,c:PG.a.Q3.c,sel:[...document.querySelectorAll('.option.sel')].map(e=>e.dataset.k).join()}));
 t.ok(s.a===1&&s.b===3&&s.c===null&&s.sel==='Q1|1,Q2|3','兩題各記各的，沒答的題沒被帶到',JSON.stringify(s));
 await opt(p,'Q1',0);t.ok(await p.evaluate(()=>PG.a.Q1.c===0&&PG.a.Q2.c===3&&PG.a.Q2.t==='只要姓名必填'),'改 Q1 不會動到 Q2');
 t.ok(await p.evaluate(()=>document.activeElement?.dataset.k)==='Q1|0','選完焦點留在那個選項上');
 await opt(p,'Q2',1);t.ok(await p.locator('#pq-Q2 [data-pg=t]').count()===0,'改選一般選項，自填欄收掉');
 await opt(p,'Q2',3);t.ok(await p.inputValue('#pq-Q2 [data-pg=t]')==='只要姓名必填','再選回「其他」，先前填的字還在')
});
await group('C03','複製回覆：格式固定；指紋是算出來的，和工具算的一樣；改一個字指紋就變',async t=>{
 const p=await t.open(embed(SIX));
 await answerAll(p,SIX,q=>q.id==='Q6'?3:q.id==='Q3'?1:0);await p.fill('#pq-Q6 [data-pg=t]','找兩位新生\n和一位幹部');
 await p.click('#pq-Q3 [data-pgfold=note-Q3] summary');await p.fill('#pq-Q3 [data-pg=note]','幹部會議提前要說');
 t.ok(await bar(p)==='現在等你定 6 題，已答 6 題','全部答完',await bar(p));
 t.ok((await p.textContent('#foot')).trim()==='複製回覆','答完按鍵變「複製回覆」',await p.textContent('#foot'));
 await act(p,'pgCopy','#foot');await p.waitForSelector('#pgOutText');
 const got=await clipOf(p),sha=shaOf(SIX);
 const want=['Plansign 回覆｜社團報名表改版｜第 1 輪','Q1 題數：留 6 題，只問錄取要用的','Q2 必填：只有姓名和聯絡方式必填','Q3 截止：博覽會當天晚上','Q4 通知：用表單留的信箱一次寄出','Q5 舊資料：先下載備份，再清空表單','Q6 試填：其他：找兩位新生 和一位幹部','補充 Q3：幹部會議提前要說','明確同意｜這次要做的事第T3件（清空舊表單裡上學期的 180 筆資料）不能撤回，照做。','版本｜草稿 3｜sha1:'+sha].join('\n');
 t.ok(got===want,'剪貼簿的文字逐行相符',got);
 t.ok(await p.inputValue('#pgOutText')===want,'畫面上也列出同一份文字');
 t.ok((await p.textContent('#pgOut')).includes('已複製回覆'),'告訴使用者已複製');
 t.ok(!shell.includes(sha),'指紋沒有寫死在檔案裡');
 const py=cp.execFileSync('python3',[path.join(here,'make_page.py'),V08,path.join(here,'samples','sample_6題_開工前.json'),path.join(OUT,'made.html')]).toString().trim();
 t.ok(py==='sha1:'+sha,'出頁工具（Python）算的指紋和頁面一樣',py);
 const m=await t.open(path.join(OUT,'made.html'));t.ok(await m.evaluate(()=>PG.sha)===sha,'工具做出來的頁打得開，指紋相同');
 const d2=JSON.parse(JSON.stringify(SIX));d2.questions[4].options[2].effect+='。';
 const p2=await t.open(embed(d2));t.ok(await p2.evaluate(()=>PG.sha)!==sha&&await p2.evaluate(()=>PG.sha)===shaOf(d2),'資料多一個句號，指紋就不同');
 const d3={...SIX,result:DONE.result};t.ok(shaOf(d3)===sha&&await (await t.open(embed(d3))).evaluate(()=>PG.sha)===sha,'帶結果欄不改變指紋（同一頁的已答版）');
 t.ok(await p.evaluate(()=>sha1('')==='da39a3ee5e6b4b0d3255bfef95601890afd80709'&&sha1('abc')==='a9993e364706816aba3e25717850c26c9cd0d89d'),'SHA-1 對得上標準測試值');
 const long='確認頁'.repeat(700)+'🙂'.repeat(33);t.ok(await p.evaluate(s=>sha1(s),long)===crypto.createHash('sha1').update(long,'utf8').digest('hex'),'長中文與表情符號也算得對');
 const r=await t.open(embed(SIX),{clip:'real'});await answerAll(r,SIX);await act(r,'pgCopy','#foot');await r.waitForFunction(()=>PG.copied!==null);
 const real=await r.evaluate(()=>navigator.clipboard.readText()).catch(e=>'ERR '+e.message);
 t.ok(real.startsWith('Plansign 回覆｜社團報名表改版｜第 1 輪\nQ1 題數：')&&real.endsWith('sha1:'+sha),'瀏覽器真的剪貼簿拿得到回覆',real.slice(0,80))
});
await group('C04','沒答完不能複製；「下一題未答」照順序帶到下一題',async t=>{
 const p=await t.open(embed(SIX));
 t.ok((await p.textContent('#foot')).includes('複製回覆（還差 6 題）'),'按鍵寫還差幾題');
 await act(p,'pgCopy','#foot');
 t.ok(await clipOf(p)===null&&await p.locator('#pgOut').count()===0,'沒答完按複製，不會產生回覆');
 t.ok((await toastOf(p)).includes('還有 6 題沒答'),'提示還有幾題沒答',await toastOf(p));
 t.ok(await p.evaluate(()=>document.activeElement?.id)==='pqt-Q1','帶到第一題未答');
 await opt(p,'Q1',0);await opt(p,'Q3',0);
 await p.evaluate(()=>scrollTo(0,0));await act(p,'pgNext','#track');await p.waitForTimeout(500);
 t.ok(await p.evaluate(()=>document.activeElement?.id)==='pqt-Q2','從最上面按，跳過已答的 Q1，到 Q2',await p.evaluate(()=>document.activeElement?.id));
 await act(p,'pgNext','#foot');await p.waitForTimeout(500);
 t.ok(await p.evaluate(()=>document.activeElement?.id)==='pqt-Q4','再按一次，跳過已答的 Q3，到 Q4',await p.evaluate(()=>document.activeElement?.id));
 const top=await p.evaluate(()=>({q:document.getElementById('pq-Q4').getBoundingClientRect().top,b:document.getElementById('track').getBoundingClientRect().bottom}));
 t.ok(top.q>=top.b-2&&top.q<top.b+60,'跳到的題目沒被上面的現況列蓋住',JSON.stringify(top));
 for(const q of ['Q4','Q5','Q6'])await opt(p,q,0);
 await act(p,'pgNext','#track');await p.waitForTimeout(400);
 t.ok(await p.evaluate(()=>document.activeElement?.id)==='pqt-Q2','後面沒有未答的了，繞回前面還沒答的 Q2');
 await opt(p,'Q2',0);await act(p,'pgNext','#track');
 t.ok((await toastOf(p)).includes('都答完了')&&await p.evaluate(()=>document.activeElement?.dataset.a)==='pgCopy','都答完時按，帶到「複製回覆」',await toastOf(p));
 t.ok(await p.locator('#foot [data-a=pgNext]').count()===0,'都答完後底部不再出現「下一題未答」')
});
await group('C05','剪貼簿被拒時可手動全選；答案一改，舊回覆就收掉',async t=>{
 const p=await t.open(embed(SIX),{clip:'deny'});await answerAll(p,SIX);await act(p,'pgCopy','#foot');await p.waitForFunction(()=>PG.copied===false);
 const box=await p.textContent('#pgOut');t.ok(box.includes('這裡不能自動複製')&&!box.includes('已複製'),'被拒時不謊報已複製',box.slice(0,40));
 const sel=await p.evaluate(()=>{const o=document.getElementById('pgOutText');return {f:document.activeElement===o,all:o.selectionStart===0&&o.selectionEnd===o.value.length,n:o.value.split('\n').length}});
 t.ok(sel.f&&sel.all&&sel.n===9,'回覆文字已全選，可手動複製',JSON.stringify(sel));
 await p.evaluate(()=>getSelection().removeAllRanges());await act(p,'pgSelect','#pgOut');
 t.ok(await p.evaluate(()=>{const o=document.getElementById('pgOutText');return o.selectionEnd===o.value.length&&o.selectionStart===0}),'「全選文字」再按一次仍全選');
 await opt(p,'Q1',1);t.ok(await p.locator('#pgOut').count()===0&&await p.evaluate(()=>PG.out===''),'改了答案，舊回覆立刻收掉，不會貼到舊的');
 await act(p,'pgCopy','#foot');await p.waitForFunction(()=>PG.copied===false);
 t.ok((await p.inputValue('#pgOutText')).includes('Q1 題數：留 9 題，刪掉重複的'),'重新產生的回覆是新答案');
 await p.click('#pq-Q4 [data-pgfold=note-Q4] summary');await p.type('#pq-Q4 [data-pg=note]','補');t.ok(await p.locator('#pgOut').count()===0,'補充欄改了字也一樣收掉舊回覆')
});
await group('C06','「理解有誤」：按了不能交答案；回覆只有兩行；可以反悔',async t=>{
 const p=await t.open(embed(SIX));await opt(p,'Q1',0);await opt(p,'Q2',1);
 t.ok((await p.textContent('#pgIntent')).includes('你要把社團報名表改短')&&(await p.textContent('#pgIntent')).includes('因為：'),'最上面先回述理解和原因');
 await act(p,'pgWrong','#pgIntent');
 t.ok(await p.locator('.pq .option:not([disabled])').count()===0,'所有選項都不能按了');
 t.ok(await p.locator('.pq textarea:not([readonly])').count()===0,'題目裡的補充欄也鎖住');
 t.ok((await bar(p)).includes('先不答題'),'現況列改成先不答題',await bar(p));
 t.ok(await p.evaluate(()=>document.activeElement?.dataset.pg)==='wrong','游標直接在「哪裡理解錯」的欄位');
 await p.evaluate(()=>document.querySelector('[data-a=pgOpt][data-k="Q3|0"]').click());t.ok(await p.evaluate(()=>PG.a.Q3.c===null),'硬按選項也不會記答案');
 await act(p,'pgCopy','#foot');t.ok(await clipOf(p)===null&&(await toastOf(p)).includes('請先寫下哪裡理解錯了'),'沒寫字不能複製',await toastOf(p));
 await p.fill('[data-pg=wrong]','我不是要改短，\n是要分成兩頁');await act(p,'pgCopy','#foot');await p.waitForSelector('#pgOutText');
 t.ok(await clipOf(p)==='理解有誤：我不是要改短， 是要分成兩頁\n版本｜草稿 3｜sha1:'+shaOf(SIX),'回覆只有「理解有誤」和版本兩行，不夾帶答案',await clipOf(p));
 await act(p,'pgWrongOff','#pgIntent');
 t.ok(await p.evaluate(()=>PG.a.Q1.c===0&&PG.a.Q2.c===1&&!PG.wrong.on)&&await p.locator('.option.sel').count()===2,'反悔後回到答題，先前兩題答案還在');
 t.ok(await p.locator('#pgOut').count()===0,'反悔後剛才那份回覆收掉');
 t.ok((await bar(p)).includes('已答 2 題')&&await p.locator('.pq .option[disabled]').count()===0,'選項恢復可按');
 const b=await t.open(embed(BLIND));t.ok(await b.locator('#pgIntent').count()===0&&await b.locator('[data-a=pgWrong]').count()===0,'盲測頁沒有意圖回述時，不顯示這一塊')
});
await group('C07','收起區放在題目後面；已決定的事和要做的事每件可否決，要寫原因或改成什麼',async t=>{
 const p=await t.open(embed(SIX));
 const open=await p.evaluate(()=>[...document.querySelectorAll('details.pgFold')].map(d=>d.dataset.pgfold+':'+d.open).join());
 t.ok(open==='dec:false,todo:false,steps:false,progress:false,related:false','五區都在、預設收起',open);
 const order=await p.evaluate(()=>{const y=s=>document.querySelector(s).getBoundingClientRect().top;return y('#pgIntent')<y('#pq-Q1')&&y('#pq-Q6')<y('[data-pgfold=dec]')&&y('[data-pgfold=related]')<y('#pgPrev')});
 t.ok(order,'順序：理解回述、題目、收起區、回覆預覽');
 t.ok((await p.textContent('[data-pgfold=todo]>summary')).includes('1 件不能撤回'),'標題列先說有幾件不能撤回',await p.textContent('[data-pgfold=todo]>summary'));
 await p.click('[data-pgfold=dec]>summary');t.ok((await p.textContent('#pgd-A1')).includes('表單標題沿用')&&(await p.textContent('#pgd-A1')).includes('原因：'),'展開看得到每件決定和原因');
 await p.click('#pgd-A1 [data-a=pgVeto]');
 t.ok(await p.locator('#pgd-A1 textarea').count()===2&&(await p.textContent('#pgd-A1')).includes('至少寫一欄')&&(await p.textContent('#pgd-A1 [data-a=pgVeto]'))==='取消否決','按否決出現原因和改成什麼兩欄，按鍵變取消否決');
 t.ok((await p.textContent('[data-pgfold=dec]>summary')).includes('你否決了 1 件'),'標題列跟著寫否決了幾件');
 await answerAll(p,SIX);await act(p,'pgCopy','#foot');
 t.ok(await clipOf(p)===null&&(await toastOf(p)).includes('A1 按了否決，要寫原因或改成什麼'),'否決兩欄都空，不能複製',await toastOf(p));
 await p.fill('#pgd-A1 [data-pg=why]','去年的連結已經沒人用');
 await p.click('[data-pgfold=todo]>summary');t.ok(await p.locator('#pgd-T3 .pgRed').count()===1&&(await p.textContent('#pgd-T3 .pgRed'))==='不能撤回'&&await p.locator('#pgd-T1 .pgRed').count()===0,'不能撤回的那一件標紅');
 const red=await p.evaluate(()=>getComputedStyle(document.querySelector('#pgd-T3 .pgRed')).backgroundColor);t.ok(/rgb\(16[0-9], 6[0-9], 4[0-9]\)/.test(red),'標的是紅色',red);
 await p.click('#pgd-T3 [data-a=pgVeto]');await p.fill('#pgd-T3 [data-pg=vedit]','備份給我確認後\n再清空');await p.fill('#pgd-T3 [data-pg=why]','我要先看備份');
 await act(p,'pgCopy','#foot');await p.waitForSelector('#pgOutText');
 const L=(await clipOf(p)).split('\n');
 t.ok(L[7]==='否決｜AI 已自行決定的事第A1件（表單標題沿用「社團報名表」，不改名。）不要。原因：去年的連結已經沒人用','已決定的事的否決行',L[7]);
 t.ok(L[8]==='否決｜這次要做的事第T3件（清空舊表單裡上學期的 180 筆資料）不要。原因：我要先看備份；改成：備份給我確認後 再清空'&&L.length===10,'要做的事的否決行：原因和改成什麼都帶上',L[8]);
 await p.click('#pgd-A1 [data-a=pgVeto]');t.ok(await p.evaluate(()=>!PG.veto.A1)&&await p.locator('#pgd-A1 textarea').count()===0,'按「取消否決」可收回');
 const lab=JSON.parse(JSON.stringify(SIX));lab.labels={decisions:'我已自行裁決',todo:'這次施工要做的事',steps:'這次施工的步驟'};
 const q=await t.open(embed(lab));t.ok((await q.textContent('[data-pgfold=dec]>summary h3'))==='我已自行裁決'&&(await q.textContent('[data-pgfold=steps]>summary h3'))==='這次施工的步驟','區塊名稱可由資料指定');
 await answerAll(q,lab);await q.click('[data-pgfold=todo]>summary');await q.click('#pgd-T2 [data-a=pgVeto]');await q.fill('#pgd-T2 [data-pg=why]','先不要');await act(q,'pgCopy','#foot');await q.waitForSelector('#pgOutText');
 t.ok((await clipOf(q)).includes('否決｜這次施工要做的事第T2件（設定必填和截止時間）不要。原因：先不要'),'否決行用指定的區塊名稱',(await clipOf(q)).split('\n')[7]);
 const plain=JSON.parse(JSON.stringify(SIX));plain.todo=['第一件事','第二件事'];const r=await t.open(embed(plain));await r.click('[data-pgfold=todo]>summary');
 t.ok(await r.locator('#pgd-T1 [data-a=pgVeto]').count()===1&&await r.locator('#pgd-T2').count()===1,'要做的事只寫文字也可以，自動編 T1、T2');
 await opt(p,'Q1',1);t.ok(await p.evaluate(()=>document.querySelector('[data-pgfold=todo]').open&&document.querySelector('[data-pgfold=dec]').open),'答題不會把已展開的區塊收回去')
});
await group('C08','已答狀態：最上面給結果、下一步、因此做了什麼；作答區收起、整頁唯讀',async t=>{
 const p=await t.open(embed(DONE));
 const first=await p.evaluate(()=>document.querySelector('.pgMain').firstElementChild.id);t.ok(first==='pgResult','結果在最上面',first);
 const r=await p.textContent('#pgResult');
 for(const s of ['這一頁已經答完','Q1 題數：留 6 題，只問錄取要用的','Q2 必填：姓名、聯絡方式、志願組別、年級必填（改過）','補充 Q3：如果幹部會議提前要告訴我','Q6 試填：其他：找兩位新生和一位幹部各試填一次','否決｜這次要做的事第T3件','方案變了：一般方案 → 進階方案','下一步','照這六個決定開始整理題目','因此做了什麼','清空舊資料那一件先停住'])t.ok(r.includes(s),'結果區有「'+s+'」');
 t.ok(await p.locator('#pgDid li').count()===3,'因此做了什麼列出 3 件');
 t.ok(await p.evaluate(()=>{const d=document.querySelector('[data-pgfold=roqs]');return !!d&&!d.open&&d.contains(document.getElementById('pq-Q1'))}),'作答區收進「當時的題目和答案」，預設收起');
 await p.click('[data-pgfold=roqs]>summary');
 t.ok(await p.locator('.pq .option:not([disabled])').count()===0&&await p.locator('.pgMain textarea:not([readonly])').count()===0,'點開後選項和欄位都不能改');
 t.ok(await p.locator('.pq .option.sel').count()===6&&await p.locator('.pq.done').count()===6,'每題標出當時選的');
 t.ok(await p.inputValue('#pq-Q2 [data-pg=edit]')==='姓名、聯絡方式、志願組別、年級必填','看得到當時調整過的選項文字');
 t.ok(await p.locator('[data-a=pgCopy]').count()===0&&await p.locator('[data-a=pgWrong]').count()===0&&await p.locator('#pgPrev').count()===0&&await p.locator('[data-a=pgEditOpt],[data-a=pgEditOff]').count()===0,'沒有複製回覆、理解有誤、回覆預覽、調整文字的按鍵');
 await p.click('[data-pgfold=todo]>summary');t.ok(await p.locator('#pgd-T3.vetoed').count()===1&&await p.locator('[data-a=pgVeto]:not([disabled])').count()===0&&await p.inputValue('#pgd-T3 [data-pg=why]')==='備份我要自己先看過','看得到當時否決了哪一件和原因，不能再按');
 t.ok((await p.textContent('#foot')).includes('已經答完，內容不能再改'),'底部說明已答完');
 await p.evaluate(()=>document.querySelector('[data-a=pgOpt][data-k="Q1|2"]').click());t.ok(await p.evaluate(()=>PG.a.Q1.c===0),'硬按也改不了');
 t.ok(await bar(p)==='現在這一頁已經答完','現況列寫已經答完',await bar(p));
 t.ok(await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('plansign-page-')).length)===0,'唯讀頁不寫暫存');
 const w=await t.open(embed({...SIX,result:{wrong:'我要的是兩頁',next:'重新整理理解後再出一頁。'}}));
 const wr=await w.textContent('#pgResult');t.ok(wr.includes('理解有誤：我要的是兩頁')&&wr.includes('重新整理理解後再出一頁')&&await w.locator('.option:not([disabled])').count()===0,'「理解有誤」的已答版也唯讀顯示',wr.slice(0,60))
});
await group('C09','四種頁：開工前、交付（先講成果）、逐句確認意圖、盲測（不顯示建議）',async t=>{
 const d=await t.open(embed(DELIVER));
 t.ok(await d.evaluate(()=>document.querySelector('.pgMain').firstElementChild.classList.contains('pgOutcome')),'交付頁最上面先講成果');
 const o=await d.textContent('.pgOutcome');t.ok(o.includes('新報名表做好了')&&o.includes('題數從 14 題降到 6 題'),'成果有一句話和清單',o.slice(0,40));
 t.ok((await d.textContent('#intro')).includes('交付確認')&&(await d.textContent('#intro')).includes('第 2 輪'),'標出交付確認、第 2 輪');
 const i=await t.open(embed(INTENT));
 t.ok((await i.textContent('#pq-S1 .pgQuote'))==='新生用手機三分鐘內要填得完。','逐句頁顯示那一句原話');
 t.ok((await i.locator('#pq-S1 .option .optLabel').allTextContents()).map(s=>s[0]).join('')==='對改刪','每句三個選項：對、改、刪');
 await opt(i,'S1',0);await opt(i,'S2',1);t.ok((await bar(i)).includes('已答 1 題'),'選「改」沒寫新說法不算答完');
 await i.fill('#pq-S2 [data-pg=t]','志願組別那一題要放第一題');await opt(i,'S3',2);await act(i,'pgCopy','#foot');await i.waitForSelector('#pgOutText');
 t.ok(await clipOf(i)===['Plansign 回覆｜社團報名表改版的想法｜第 1 輪','S1 三分鐘：對','S2 不刪志願：改：志願組別那一題要放第一題','S3 先備份：刪','版本｜sha1:'+shaOf(INTENT)].join('\n'),'逐句頁的回覆格式',await clipOf(i));
 const b=await t.open(embed(BLIND));
 t.ok(await b.locator('.option.rec').count()===0&&await b.locator('.option .kind').count()===0,'盲測不標建議選項');
 const txt=await b.textContent('#main');t.ok(!txt.includes('把握')&&!txt.includes('為什麼這樣建議')&&!txt.includes('這欄在盲測不會顯示')&&!txt.includes('建議'),'盲測整頁沒有建議、把握、依據');
 t.ok(txt.includes('這是盲測'),'說明這是盲測');
 t.ok(await b.locator('#pq-B1 .option').count()===3&&await b.locator('#pq-B2 .option').count()===4,'可逐題關掉「其他」');
 const s=await t.open(embed(SIX));t.ok(await s.locator('#pq-Q1 .option.rec .kind').count()===1&&(await s.textContent('#pq-Q1 .option.rec')).startsWith('留 6 題，只問錄取要用的'),'開工前頁的建議標在那個選項上，文字和選項一字不差')
});
await group('C10','網頁沙盒：不能下載、不能跳視窗、暫存丟錯，照樣完整作答',async t=>{
 const p=await t.open(embed(SIX),{sandbox:true});
 t.ok(await bar(p)==='現在等你定 6 題，已答 0 題','暫存丟錯也開得起來');
 t.ok((await p.textContent('#save')).includes('不暫存'),'右上角老實寫「不暫存」',await p.textContent('#save'));
 await answerAll(p,SIX);await p.click('[data-pgfold=dec]>summary');await p.click('#pgd-A1 [data-a=pgVeto]');await p.fill('#pgd-A1 [data-pg=why]','不要');
 await act(p,'pgWrong','#pgIntent');await act(p,'pgWrongOff','#pgIntent');await act(p,'pgZoom','#pq-Q1');await p.click('#dlg [data-a=close]');
 await act(p,'pgCopy','#foot');await p.waitForSelector('#pgOutText');
 t.ok((await clipOf(p)).split('\n').length===10,'整頁作答到複製回覆走得完');
 t.ok(await p.evaluate(()=>window.__blocked)===0&&p.dialogs===0,'全程沒有用到 alert、confirm、prompt');
 t.ok(p.downloads===0,'全程沒有下載檔案');
 const page=shell.slice(shell.indexOf('// ===== 0.9 確認頁模式'),shell.indexOf('function boot(){'));
 t.ok(page.length>5000&&!/\b(alert|confirm|prompt)\(|download\(|createObjectURL|location\.|fetch\(|XMLHttpRequest|window\.open/.test(page),'確認頁模式的程式沒有下載、跳視窗、換頁、連線的寫法');
 t.ok(await p.evaluate(()=>location.hash)==='','不靠網址記狀態')
});
await group('C11','壞資料擋得住；頁面資料裡的標籤只當文字',async t=>{
 const bad=(m,f)=>{const d=JSON.parse(JSON.stringify(SIX));f(d);return [m,d]};
 const cases=[bad('題號 Q2 重複',d=>d.questions[2].id='Q2'),bad('recommend 必須和某個選項的 label 一字不差',d=>d.questions[0].recommend='留 6 題'),bad('至少要有三個選項',d=>d.questions[1].options.pop()),
  bad('format 要寫 plansign-page/1',d=>d.format='plansign/2'),bad('round（第幾輪）要是 1 以上的整數',d=>d.round='1'),bad('questions 至少要有一題',d=>d.questions=[]),bad('選項「全部必填」重複',d=>d.questions[1].options[0].label='全部必填'),
  bad('有建議就要寫 confidence',d=>delete d.questions[3].confidence),bad('編號 Q1 重複',d=>d.decisions[0].id='Q1'),bad('選項不能叫「其他」',d=>d.questions[4].options[2].label='其他'),bad('images 每張要有 src',d=>d.questions[0].images[0].src='https://example.invalid/a.png'),
  bad('intent.text（我理解你要的是）要有文字',d=>delete d.intent),bad('kind 要是',d=>d.kind='other'),bad('id 只能用英文字母',d=>d.questions[0].id='Q 1')];
 for(const [m,d] of cases){const p=await t.open(embed(d));const s=await p.textContent('#main');t.ok(s.includes('這一頁的資料有問題，沒辦法作答')&&s.includes(m)&&await p.locator('.pq').count()===0&&await p.locator('[data-a=pgCopy]').count()===0,'擋下：'+m,s.slice(0,120));await p.context().close();t.pages.pop()}
 const j=await t.open(embed(null,'{"format":"plansign-page/1",'));t.ok((await j.textContent('#main')).includes('不是合格的 JSON'),'JSON 壞掉時說明原因，不是白畫面');
 const x=JSON.parse(JSON.stringify(SIX));x.title='<img src=x onerror=window.__x=1>頁';x.questions[0].title='</script><script>window.__x=2</script>題目';x.questions[0].options[0].label='<b>粗體</b>選項';x.questions[0].recommend='<b>粗體</b>選項';
 const p=await t.open(embed(x));
 t.ok(await p.evaluate(()=>window.__x)===undefined&&await p.locator('#main img[src=x]').count()===0&&await p.locator('#intro img').count()===0,'資料裡的標籤沒有被執行');
 t.ok((await p.textContent('#pqt-Q1'))==='</script><script>window.__x=2</script>題目'&&(await p.textContent('#intro h1')).startsWith('<img src=x'),'標籤照原樣當文字顯示');
 await answerAll(p,x);await act(p,'pgCopy','#foot');await p.waitForSelector('#pgOutText');t.ok((await clipOf(p)).includes('Q1 題數：<b>粗體</b>選項')&&(await clipOf(p)).endsWith(shaOf(x)),'回覆照原文帶出，指紋仍對得上');
 const n=await t.open(V08);
 if(LITE){await n.fill('#pgRaw','{"format":"plansign-page/1","kind":"start"}');await n.click('[data-a=pgLoad]');const e=await toastOf(n);t.ok(e.includes('頁面資料有')&&e.includes('title（頁名）要有文字')&&await n.evaluate(()=>PG===null)&&await n.locator('#pgRaw').count()===1,'精簡版貼上壞資料：提示說明，留在開頁畫面',e);return}
 await n.click('[data-a=menu]');await n.click('#dlg [data-a=pgOpen]');await n.fill('#pgRaw','{"format":"plansign-page/1","kind":"start"}');await n.click('#dlg [data-a=pgLoad]');
 const e=await n.textContent('#err');t.ok(e.includes('頁面資料有')&&e.includes('title（頁名）要有文字')&&await n.evaluate(()=>PG===null&&document.getElementById('dlg').open),'從選單貼上壞資料：在視窗裡說明，不會進入壞掉的頁',e);
 await n.fill('#pgRaw','不是資料');await n.click('#dlg [data-a=pgLoad]');t.ok((await n.textContent('#err')).includes('不是合格的 JSON'),'貼上不是 JSON 的字也說得出原因')
});
await group('C12','不設題數上限：15、60、200 題；320／390／430 寬不橫捲；按鍵至少 44',async t=>{
 const f15=embed(many(15)),f60=embed(many(60)),f200=embed(many(200));
 for(const w of [320,390,430])for(const [n,f] of [[15,f15],[60,f60]]){
  const p=await t.open(f,{w,h:844});
  await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));await opt(p,'Q2',3);
  const m=await p.evaluate(()=>{
   const vw=innerWidth,small=[],wide=[];
   for(const e of document.querySelectorAll('button,summary,textarea')){const r=e.getBoundingClientRect();if(!r.width)continue;if(r.height<44)small.push((e.dataset.a||e.tagName)+':'+Math.round(r.height));if(r.right>vw+1||r.left<-1)wide.push((e.dataset.a||e.tagName)+':'+Math.round(r.right))}
   return {sw:document.documentElement.scrollWidth,vw,small:[...new Set(small)].slice(0,5),wide:[...new Set(wide)].slice(0,5),cards:document.querySelectorAll('.pq').length}});
  t.ok(m.cards===n&&m.sw<=m.vw,n+' 題、寬 '+w+'：不橫捲',JSON.stringify(m));t.ok(!m.small.length&&!m.wide.length,n+' 題、寬 '+w+'：按鍵都至少 44 高、沒有超出畫面',JSON.stringify(m));
  if(w===320&&n===60){await p.evaluate(()=>scrollTo(0,document.body.scrollHeight/2));await p.waitForTimeout(100);const b=await p.evaluate(()=>{const r=document.getElementById('pgBar').getBoundingClientRect();return r.top>=0&&r.bottom<140});t.ok(b,'捲到中間，現況列仍釘在上面');
   const fr=await p.evaluate(()=>{const f=document.getElementById('foot').getBoundingClientRect();return f.bottom<=innerHeight+1&&f.top>innerHeight-140});t.ok(fr,'底部按鍵列仍固定在下面')}
  await p.context().close();t.pages.pop()
 }
 const p=await t.open(f200);const perf=await p.evaluate(()=>{const a=performance.now();pgRender();document.body.offsetHeight;const b=performance.now(); /* 重畫的時間含排版，才不會算到下一步頭上 */document.querySelector('[data-a=pgOpt][data-k="Q150|1"]').click();return {render:b-a,click:performance.now()-b,n:document.querySelectorAll('.pq').length}});
 t.ok(perf.n===200&&perf.render<1500&&perf.click<200,'200 題：整頁重畫 '+Math.round(perf.render)+' 毫秒、答一題 '+Math.round(perf.click)+' 毫秒',JSON.stringify(perf));
 t.ok(await bar(p)==='現在等你定 200 題，已答 1 題','200 題的現況列數字正確',await bar(p));
 await p.evaluate(()=>{for(const q of PG.d.questions)PG.a[q.id].c=0;pgRender()});await act(p,'pgCopy','#foot');await p.waitForSelector('#pgOutText');
 const L=(await clipOf(p)).split('\n');t.ok(L.length===203&&L[200].startsWith('Q200 '+SIX.questions[199%6].short+'200：'),'200 題的回覆 203 行（含一行明確同意），題號不亂',L.length+' '+L[200]);
 const y=await p.evaluate(()=>document.getElementById('pq-Q1').getBoundingClientRect().top+scrollY);t.ok(y<844*3,'題目再多，第一題仍在前三屏內',y)
});
await group('C13','從一般模式的選單進出確認頁，不動任務進度；任務模式照舊',async t=>{
 const p=await t.open(V08);
 if(LITE){ // 精簡版沒有任務模式：改測開頁畫面
  const EN=sample('sample_en_start.json');
  t.ok(await p.evaluate(()=>PG===null)&&await p.locator('#pgRaw').count()===1&&(await p.textContent('header .version'))==='0.10','沒有頁面資料：開頁畫面，版號 0.10');
  t.ok(!/\p{Script=Han}/u.test(await p.evaluate(()=>document.body.innerText)),'英文瀏覽器的開頁畫面沒有中文');
  await p.click('[data-a=pgSample]');t.ok(await p.evaluate(()=>PG.sha)===shaOf(EN),'英文瀏覽器看到英文範例');
  t.ok((await p.textContent('[data-a=pgExit]')).includes('Open another page'),'換一頁鍵');
  await act(p,'pgExit','#tools');t.ok(await p.evaluate(()=>PG===null)&&await p.locator('#pgRaw').count()===1,'換一頁回到開頁畫面');
  await p.fill('#pgRaw',JSON.stringify(DELIVER));await p.click('[data-a=pgLoad]');t.ok((await p.textContent('.pgOutcome')).includes('新報名表做好了'),'貼上頁面資料開得起來');
  const e=await t.open(embed(SIX));t.ok(await e.locator('[data-a=pgExit]').count()===0,'內嵌資料的頁沒有換一頁鍵');
  return
 }
 t.ok(await p.evaluate(()=>PG===null&&!document.body.dataset.view)&&(await p.textContent('#intro')).includes('資料更新'),'沒有頁面資料時，開起來是原本的任務畫面');
 t.ok((await p.title())==='Plansign 0.10 · 任務確認'&&(await p.textContent('header .version'))==='0.10','版號顯示 0.10');
 const before=await p.evaluate(()=>localStorage.getItem('plansign-v06-local'));
 await p.click('[data-a=menu]');t.ok((await p.textContent('#dlg')).includes('確認頁模式（一頁多題）'),'選單有確認頁模式');
 await p.click('#dlg [data-a=pgOpen]');await p.click('#dlg [data-a=pgSample]');
 t.ok(await bar(p)==='現在等你定 6 題，已答 0 題'&&await p.evaluate(()=>!document.getElementById('dlg').open&&PG.sha.length===40),'看 6 題範例');
 t.ok(await p.evaluate(()=>PG.sha)===shaOf(SIX),'內建範例和樣本資料檔是同一份');
 await opt(p,'Q1',0);
 t.ok(await p.evaluate(()=>localStorage.getItem('plansign-v06-local'))===before,'在確認頁作答，任務暫存一個字都沒變');
 await act(p,'pgExit','#tools');
 t.ok(await p.evaluate(()=>PG===null&&!document.body.dataset.view)&&(await p.textContent('#intro')).includes('資料更新')&&await p.locator('.pq').count()===0,'「回到任務」回到原本畫面');
 await p.click('[data-a=menu]');await p.click('#dlg [data-a=pgOpen]');await p.fill('#pgRaw',JSON.stringify(DELIVER));await p.click('#dlg [data-a=pgLoad]');
 t.ok((await p.textContent('.pgOutcome')).includes('新報名表做好了'),'貼上頁面資料也開得起來');
 await act(p,'pgExit','#tools');await p.click('[data-a=table]');t.ok(await p.evaluate(()=>document.body.dataset.view)==='table','回任務後，驗收總表照常可開');
 const e=await t.open(embed(SIX));t.ok(await e.locator('[data-a=pgExit]').count()===0&&await e.locator('[data-a=menu]').count()===0,'內嵌資料的確認頁沒有任務選單，不會走錯地方')
});
await group('C14','暫存只是方便：重開還在；資料換了就不沿用；清掉也不影響',async t=>{
 const f=embed(SIX),p=await t.open(f);await opt(p,'Q1',2);await opt(p,'Q2',3);await p.fill('#pq-Q2 [data-pg=t]','自填內容');
 await p.click('[data-pgfold=dec]>summary');await p.click('#pgd-A2 [data-a=pgVeto]');await p.fill('#pgd-A2 [data-pg=vedit]','改順序');await p.click('#pq-Q1 [data-a=pgEditOpt]');await p.fill('#pq-Q1 [data-pg=edit]','全部留著');await p.click('#pgPlan [data-k="進階方案"]');
 t.ok((await p.textContent('#save')).includes('已暫存'),'能暫存時寫「已暫存」');
 const store=await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
 const ctx=p.context(),r=await ctx.newPage();await r.goto('file://'+path.resolve(f));
 t.ok(await r.evaluate(()=>PG.a.Q1.c===2&&PG.a.Q1.edit==='全部留著'&&PG.a.Q2.t==='自填內容'&&PG.veto.A2.edit==='改順序'&&PG.plan==='進階方案')&&(await r.textContent('#pgBar b')).includes('已答 2 題'),'同一頁重開，答到一半的還在',await r.textContent('#pgBar b'));
 const d2=JSON.parse(JSON.stringify(SIX));d2.round=2;const f2=embed(d2),n=await ctx.newPage();await n.goto('file://'+path.resolve(f2));
 t.ok((await n.textContent('#pgBar b')).includes('已答 0 題'),'換成第 2 輪的頁（指紋不同），不沿用上一輪的答案');
 t.ok(Object.keys(store).every(k=>k.startsWith('plansign-page-')),'只寫自己的暫存，不碰任務暫存',Object.keys(store).join());
 const g=await ctx.newPage();await g.addInitScript(()=>{try{for(const k of Object.keys(localStorage))localStorage.setItem(k,'{壞掉')}catch{}});await g.goto('file://'+path.resolve(f));
 t.ok((await g.textContent('#pgBar b')).includes('已答 0 題')&&await g.locator('.pq').count()===6,'暫存內容壞掉時當作沒有，照常作答')
});
await group('C15','鍵盤與報讀：選項可用鍵盤選；狀態有文字；減少動態',async t=>{
 const p=await t.open(embed(SIX));
 await p.focus('[data-a=pgOpt][data-k="Q1|1"]');await p.keyboard.press('Enter');t.ok(await p.evaluate(()=>PG.a.Q1.c===1),'鍵盤 Enter 可選選項');
 t.ok(await p.getAttribute('[data-a=pgOpt][data-k="Q1|1"]','aria-pressed')==='true'&&await p.getAttribute('[data-a=pgOpt][data-k="Q1|0"]','aria-pressed')==='false','選中狀態有報讀屬性');
 await p.keyboard.press('Tab');t.ok(await p.evaluate(()=>document.activeElement?.dataset.k)==='Q1|2','Tab 依序到下一個選項');
 t.ok((await p.getAttribute('#pgBar','aria-label')).includes('等你定 6 題，已答 1 題'),'現況列有完整的報讀文字');
 t.ok(await p.getAttribute('#pq-Q1','aria-labelledby')==='pqt-Q1'&&await p.getAttribute('#pq-Q1 .choices','aria-label')==='Q1 的選項','每題有名稱，選項群組有名稱');
 t.ok(await p.getAttribute('#pq-Q1 .pgThumb img','alt')==='左邊是 14 題的舊表，右邊是 6 題的新表','附圖有替代文字');
 t.ok((await p.textContent('#foot [data-a=pgCopy]')).includes('還差 5 題')&&await p.getAttribute('#foot [data-a=pgCopy]','aria-disabled')===null,'沒答完時複製鍵寫明還差幾題，按了會帶去未答的題');
 const c=await p.evaluate(()=>{const lum=c=>{const v=c.match(/[\d.]+/g).slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]},cr=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
  const pick=(s,bg)=>{const e=document.querySelector(s),st=getComputedStyle(e);return +cr(st.color,bg||st.backgroundColor).toFixed(2)};
  return {wait:pick('#foot .pgWait'),small:pick('#pq-Q1 .option small','rgb(255,255,255)'),bg:pick('#pq-Q1 .pgBg','rgb(255,255,255)'),badge:pick('#pqb-Q2 .badge')}});
 t.ok(Object.values(c).every(v=>v>=4.5),'主要文字對比都在 4.5 以上',JSON.stringify(c));
 const r=await t.open(embed(SIX));await r.emulateMedia({reducedMotion:'reduce'});await r.evaluate(()=>scrollTo(0,0));await act(r,'pgNext','#track');
 t.ok(await r.evaluate(()=>{const t=document.getElementById('pq-Q1').getBoundingClientRect().top;return t<200&&t>0}),'減少動態時直接到位，不滑動')
});
await group('C16','回覆預覽：送出前列出每題選了什麼，每題可回去改；可自行調整選項文字',async t=>{
 const p=await t.open(embed(SIX));
 t.ok(await p.locator('#pgPrev .pgRow').count()===6&&await p.locator('#pgPrev .pgRow.miss').count()===6&&(await p.textContent('#pgPrev')).includes('還差 6 題'),'預覽一開始列出六題都還沒答');
 t.ok((await p.textContent('#pgPrev .pgRow button'))==='去回答','沒答的那一列按鍵寫「去回答」');
 await opt(p,'Q1',1);await opt(p,'Q4',3);await p.fill('#pq-Q4 [data-pg=t]','用社團群組公告');
 const rows=await p.locator('#pgPrev .pgRowA').allTextContents();
 t.ok(rows[0]==='留 9 題，刪掉重複的'&&rows[3]==='其他：用社團群組公告'&&rows[1]==='還沒答','預覽跟著答案更新',rows.join(' | '));
 await p.click('#pgPrev [data-a=pgEdit][data-k="Q1"]');
 const back=await p.waitForFunction(()=>{const r=document.getElementById('pq-Q1').getBoundingClientRect();return document.activeElement?.id==='pqt-Q1'&&r.top<220&&r.top>0},null,{timeout:4000}).then(()=>true,()=>false);
 t.ok(back,'按「修改」回到那一題',await p.evaluate(()=>document.activeElement?.id+' '+Math.round(document.getElementById('pq-Q1').getBoundingClientRect().top)));
 await opt(p,'Q1',0);t.ok((await p.locator('#pgPrev .pgRowA').first().textContent())==='留 6 題，只問錄取要用的','改完預覽也換');
 t.ok(await p.locator('#pq-Q2 [data-a=pgEditOpt]').count()===0,'還沒選選項時，不出現調整文字');
 t.ok(await p.locator('#pq-Q4 [data-a=pgEditOpt]').count()===0,'選「其他」本來就自己寫，不另外出現調整文字');
 await p.click('#pq-Q1 [data-a=pgEditOpt]');
 t.ok(await p.inputValue('#pq-Q1 [data-pg=edit]')==='留 6 題，只問錄取要用的'&&await p.evaluate(()=>document.activeElement?.dataset.pg)==='edit','按「調整這個選項的文字」，欄位先帶入選項原文');
 t.ok((await p.locator('#pgPrev .pgRowA').first().textContent())==='留 6 題，只問錄取要用的','字沒改時不算改過');
 await p.fill('#pq-Q1 [data-pg=edit]','留 7 題，多留一題興趣');
 t.ok((await p.locator('#pgPrev .pgRowA').first().textContent())==='留 7 題，多留一題興趣（改過）','改了字，預覽標（改過）');
 for(const q of ['Q2','Q3','Q5','Q6'])await opt(p,q,0);
 await consentAll(p);t.ok((await p.textContent('#pgPrev')).includes('可以複製了'),'答完預覽寫可以複製了');
 await act(p,'pgCopy','#foot');await p.waitForSelector('#pgOutText');
 t.ok((await clipOf(p)).split('\n')[1]==='Q1 題數：留 7 題，多留一題興趣（改過）','回覆用改過的字，後面標（改過）',(await clipOf(p)).split('\n')[1]);
 await p.fill('#pq-Q1 [data-pg=edit]','   ');t.ok((await p.locator('#pgPrev .pgRowA').first().textContent())==='留 6 題，只問錄取要用的','把字清空就用回原來的選項');
 await p.fill('#pq-Q1 [data-pg=edit]','亂改');await opt(p,'Q1',2);
 t.ok(await p.evaluate(()=>PG.a.Q1.edit===null)&&(await p.locator('#pgPrev .pgRowA').first().textContent())==='14 題都留，只改排版','換選別的選項，先前調整的字不會跟過去');
 await p.click('#pq-Q1 [data-a=pgEditOpt]');await p.click('#pq-Q1 [data-a=pgEditOff]');t.ok(await p.locator('#pq-Q1 [data-pg=edit]').count()===0&&await p.evaluate(()=>PG.a.Q1.edit===null),'「不調整」可收回');
 t.ok((await p.textContent('#pgPrev .pgUnitHint')).includes('另有 6 件已決定或要做的事'),'預覽提醒還有幾件已決定的事可以看');
 await p.click('#pgPrev [data-a=pgSee]');t.ok(await p.evaluate(()=>document.querySelector('[data-pgfold=dec]').open),'按「去看」會打開那一區');
 await p.click('#pgd-A2 [data-a=pgVeto]');t.ok((await p.textContent('#pgPrev')).includes('A2否決'),'否決的事也列進預覽');
 await p.click('#pgPrev [data-a=pgEditUnit][data-k="A2"]');t.ok(await p.evaluate(()=>document.activeElement?.dataset.pg)==='why','從預覽按修改，回到那件事的原因欄')
});
await group('C17','步驟狀態、進度清單、相關決定和原話、模型與方案',async t=>{
 const p=await t.open(embed(SIX));
 await p.click('[data-pgfold=steps]>summary');
 const st=await p.locator('[data-pgfold=steps] .pgStep summary .badge').allTextContents();t.ok(st.join()==='完成,正在做,還沒做'&&(await p.textContent('[data-pgfold=steps]>summary')).includes('完成 1 步'),'每一步標完成、正在做、還沒做',st.join());
 await p.click('[data-pgfold=step-1]>summary');const s=await p.textContent('[data-pgfold=step-1]');for(const k of ['目的','原因','做法','原理','建議'])t.ok(s.includes(k),'步驟展開有「'+k+'」');
 t.ok((await p.textContent('[data-pgfold=progress]>summary')).includes('現在是第 2 件，共 3 件'),'進度標題列寫現在是第幾件',await p.textContent('[data-pgfold=progress]>summary'));
 await p.click('[data-pgfold=progress]>summary');
 t.ok(await p.locator('.pgCurrent').count()===1&&(await p.textContent('.pgCurrent summary')).includes('報名表改版')&&(await p.textContent('.pgCurrent summary')).includes('目前這件'),'目前這一件明顯標出');
 const bw=await p.evaluate(()=>getComputedStyle(document.querySelector('.pgCurrent')).borderTopWidth);t.ok(bw==='2px','目前這件有粗框',bw);
 await p.click('[data-pgfold=prog-1]>summary');t.ok((await p.textContent('[data-pgfold=prog-1]')).includes('題目太多，四成的人中途離開'),'點一件看它的目的、原因、做法');
 await p.click('[data-pgfold=related]>summary');const rel=await p.textContent('[data-pgfold=related]');
 t.ok(rel.includes('跟這次有關的決定和原話')&&rel.includes('決定 12')&&rel.includes('大家都用手機，電腦版不用管。')&&rel.includes('2 件'),'相關決定和原話列得出來',rel.slice(0,60));
 const plan=await p.textContent('#pgPlan');t.ok(plan.includes('建議用哪一種助理')&&plan.includes('一般等級的就夠')&&plan.includes('目前方案（可改）'),'模型與方案的區塊',plan.slice(0,60));
 t.ok(await p.evaluate(()=>{const a=document.getElementById('pgPlan'),b=document.getElementById('pgPrev');return b.contains(a)&&!a.closest('details')}),'這一塊在回覆預覽裡，不用點開就看得到');
 await answerAll(p,SIX);await act(p,'pgCopy','#foot');await p.waitForSelector('#pgOutText');t.ok(!(await clipOf(p)).includes('方案變了'),'方案沒改，回覆不多寫');
 await p.click('#pgPlan [data-k="進階方案"]');t.ok(await p.locator('#pgOut').count()===0&&await p.getAttribute('#pgPlan [data-k="進階方案"]','aria-pressed')==='true','改方案會收掉舊回覆');
 await act(p,'pgCopy','#foot');await p.waitForSelector('#pgOutText');const L=(await clipOf(p)).split('\n');
 t.ok(L[8]==='方案變了：一般方案 → 進階方案'&&L[9].startsWith('版本｜'),'回覆多一行「方案變了」',L[8]);
 const none=JSON.parse(JSON.stringify(SIX));for(const k of ['decisions','todo','steps','progress','related','plan'])delete none[k];
 const q=await t.open(embed(none));t.ok(await q.locator('details.pgFold').count()===0&&await q.locator('#pgPlan').count()===0&&await q.locator('#pgPrev .pgUnitHint').count()===0&&await q.locator('.pq').count()===6,'這些區塊沒資料時不顯示，頁面照常');
 const bad=JSON.parse(JSON.stringify(SIX));bad.steps[0].status='ok';const b=await t.open(embed(bad));t.ok((await b.textContent('#main')).includes('status 只能是 done、doing、todo'),'步驟狀態寫錯會擋下')
});
await group('C22','同一頁有一般題又有逐句題：任何頁種，有 quote、沒給 options 的題就是逐句題',async t=>{
 const read=text=>{const ans={},extra=[],dup=[];for(const l of text.split('\n').slice(1)){const s=l.trim(),m=s.match(/^(Q\d+)(?: [^：:\s]{1,12})?[：:](.*)$/);if(m){if(m[1] in ans)dup.push(m[1]);ans[m[1]]=m[2].trim()}else if(s&&!/^(否決|\d+ |版本｜)/.test(s))extra.push(s)}return {ans,extra,dup}};
 const mix=JSON.parse(JSON.stringify(DELIVER)),s1=JSON.parse(JSON.stringify(GROUP.questions[0])),s2=JSON.parse(JSON.stringify(GROUP.questions[1]));
 delete s2.group;delete s2.n;s2.id='Q3';s2.short='第二句';mix.questions.push(s2,s1);
 const p=await t.open(embed(mix));
 t.ok(await p.evaluate(()=>document.body.dataset.view)==='page'&&await p.locator('.pq').count()===4&&await bar(p)==='現在等你定 4 題，已答 0 題','交付頁加兩題逐句題，照常開成確認頁',await bar(p));
 t.ok((await p.locator('#pq-Q3 [data-a=pgOpt] .optLabel').allTextContents()).map(x=>x.slice(0,1)).join('')==='對改刪'&&(await p.locator('#pq-S1 [data-a=pgOpt]').count())===3,'逐句題的選項自動是 對／改／刪，沒有「其他」');
 t.ok(await p.locator('#pq-Q3 .pgQuote').textContent()===s2.quote,'逐句題顯示那一句原話');
 t.ok(await p.locator('#pq-Q1 [data-a=pgOpt]').count()===DELIVER.questions[0].options.length+1,'一般題照舊：原選項加「其他」');
 await opt(p,'Q1',0);await opt(p,'Q2',0);await opt(p,'Q3',1);
 t.ok(await bar(p)==='現在等你定 4 題，已答 2 題','逐句題選「改」沒寫字不算答完',await bar(p));
 await p.fill('#pq-Q3 [data-pg=t]','改成五分鐘');await opt(p,'S1',0);
 t.ok(await p.locator('#pq-Q3 [data-a=pgEditOpt]').count()===0&&await p.locator('#pq-S1 [data-a=pgEditOpt]').count()===0&&await p.locator('#pq-Q1 [data-a=pgEditOpt]').count()===1,'逐句題不出現調整選項文字，一般題照舊有');
 await act(p,'pgCopy','#foot');await p.waitForSelector('#pgOutText');const text=await clipOf(p),r=read(text);
 t.ok(text===['Plansign 回覆｜社團報名表改版｜第 2 輪','Q1 驗收：收下，可以公布','Q2 舊備份：留到這學期結束','Q3 第二句：改：改成五分鐘','N-12 報名表要求 sha256:3fa9c1d20b77','1 對','版本｜交付 1｜sha1:'+shaOf(mix)].join('\n'),'回覆：一般題照舊一行一題，分組的逐句題照分組寫法排在題目行後面',text);
 t.ok(Object.keys(r.ans).join()==='Q1,Q2,Q3'&&!r.dup.length&&r.ans.Q3==='改：改成五分鐘'&&r.extra.join('|')==='N-12 報名表要求 sha256:3fa9c1d20b77','讀答案的判斷式讀得到三題各一次，分組標題歸在另外寫的',JSON.stringify(r));
 const keep=JSON.parse(JSON.stringify(DELIVER));keep.questions[0].quote='你原本說：先公布再說。';const k=await t.open(embed(keep));
 t.ok(await k.locator('#pq-Q1 [data-a=pgOpt]').count()===DELIVER.questions[0].options.length+1&&await k.locator('#pq-Q1 .pgQuote').count()===1,'有 quote 也有 options 的題仍是一般題，只是多顯示原話');
 const badG=JSON.parse(JSON.stringify(DELIVER));badG.questions[0].group={id:'N-1'};badG.questions[0].n=1;const b=await t.open(embed(badG));
 t.ok((await b.textContent('body')).includes('group 只用在逐句題'),'一般題掛 group 會擋下並說明');
 const badO=JSON.parse(JSON.stringify(DELIVER));badO.questions[0].options.length=2;const o=await t.open(embed(badO));
 t.ok((await o.textContent('body')).includes('至少要有三個選項'),'一般題少於三個選項照舊擋下')
});
await group('C23','版本那一格很長也不會讓手機左右捲',async t=>{
 const long=JSON.parse(JSON.stringify(SIX));long.version='草稿 對話工作資料夾/施工_功能接線第四手/確認_交付/頁面資料.json sha1:50031b723a';
 for(const w of [390,320]){
  const p=await t.open(embed(long),{w});const m=await p.evaluate(()=>{const b=document.querySelector('.pgHead .pgVer').getBoundingClientRect();return {sw:document.documentElement.scrollWidth,vw:innerWidth,l:b.left,r:b.right,h:b.height,t:document.querySelector('.pgHead .pgVer').textContent}});
  t.ok(m.sw<=m.vw,w+' 寬不橫捲',JSON.stringify(m));t.ok(m.l>=0&&m.r<=m.vw&&m.h>24,w+' 寬：版本那一格自己斷行、整格在畫面內',JSON.stringify(m));t.ok(m.t===long.version,'版本的字一字不少',m.t)
 }
 const p=await t.open(embed(long));await answerAll(p,long);await act(p,'pgCopy','#foot');await p.waitForSelector('#pgOutText');
 t.ok((await clipOf(p)).split('\n').pop()==='版本｜'+long.version+'｜sha1:'+shaOf(long),'回覆最後一行的版本照資料原樣',(await clipOf(p)).split('\n').pop());
 const m2=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,vw:innerWidth}));t.ok(m2.sw<=m2.vw,'複製回覆後（回覆框裡有很長的版本行）也不橫捲',JSON.stringify(m2));
 const short=await t.open(embed(SIX));t.ok(await short.locator('.pgHead .pgVer').textContent()===SIX.version&&await short.evaluate(()=>document.querySelector('.pgHead .pgVer').getBoundingClientRect().height)<40,'版本短的時候照舊一行')
});
await group('C21','風格試選題的回覆給讀答案的程式讀：選的樣子不會被「最不喜歡」那行蓋掉',async t=>{
 // 跟 C20 同一組判斷式（讀回覆程式的寫法）：Q 加數字、可帶短名、冒號的行才算答案
 const read=text=>{const ans={},extra=[],dup=[];for(const l of text.split('\n').slice(1)){const s=l.trim(),m=s.match(/^(Q\d+)(?: [^：:\s]{1,12})?[：:](.*)$/);if(m){if(m[1] in ans)dup.push(m[1]);ans[m[1]]=m[2].trim()}else if(s&&!/^(否決|\d+ |版本｜)/.test(s))extra.push(s)}return {ans,extra,dup}};
 const p=await t.open(embed(STYLE));await opt(p,'Q1',0);await p.click('.pgTabBtn[data-k=style]');await opt(p,'Q2',1);
 await p.fill('#pq-Q2 [data-pg=dis]','橘色太亮');await p.click('#pq-Q2 [data-pgfold=note-Q2] summary');await p.fill('#pq-Q2 [data-pg=note]','字再大一點');
 await act(p,'pgCopy','#foot');await p.waitForSelector('#pgOutText');const text=await clipOf(p),r=read(text);
 t.ok(Object.keys(r.ans).join()==='Q1,Q2'&&!r.dup.length,'兩題各讀到一次，沒有同題號的第二行',JSON.stringify(r));
 t.ok(r.ans.Q2==='活力橘','風格題讀到的是選的樣子，不是最不喜歡哪裡',r.ans.Q2);
 t.ok(r.extra.join('|')==='最不喜歡 Q2：橘色太亮|補充 Q2：字再大一點','最不喜歡和補充都歸在「另外寫的」，帶著題號',r.extra.join('|'));
 t.ok(!text.split('\n').some(l=>/^Q\d+ 最不喜歡/.test(l)),'回覆裡沒有以題號開頭的「最不喜歡」行',text);
 const none=await t.open(embed(STYLE));await opt(none,'Q1',0);await none.click('.pgTabBtn[data-k=style]');await opt(none,'Q2',0);await act(none,'pgCopy','#foot');await none.waitForSelector('#pgOutText');
 t.ok(!(await clipOf(none)).includes('最不喜歡'),'沒寫最不喜歡哪裡就不出那一行')
});
await group('C18','風格試選：看圖選、可寫最不喜歡哪裡；頁首頁籤；「?」說明',async t=>{
 const p=await t.open(embed(STYLE));
 const tabs=await p.locator('.pgTabBtn').allTextContents();t.ok(tabs.join('|')==='本輪確認 0／1|風格試選 0／1','兩個頁籤，各寫答了幾題',tabs.join('|'));
 t.ok(await p.locator('#pq-Q1').isVisible()&&!(await p.locator('#pq-Q2').isVisible()),'先顯示本輪確認的題');
 t.ok(await bar(p)==='現在等你定 2 題，已答 0 題','現況列算的是全部題數');
 await opt(p,'Q1',0);await act(p,'pgNext','#track');await p.waitForTimeout(400);
 t.ok(await p.locator('#pq-Q2').isVisible()&&await p.getAttribute('.pgTabBtn[data-k=style]','aria-selected')==='true'&&await p.evaluate(()=>document.activeElement?.id)==='pqt-Q2','「下一題未答」會自動換到風格試選那一頁');
 t.ok(await p.locator('#pq-Q2 .option.pgPic img').count()===3&&await p.getAttribute('#pq-Q2 .option.pgPic img >> nth=0','alt')==='淺藍底、深藍圓形和橫條','每個選項有圖和文字說明');
 t.ok(await p.locator('#pq-Q2 [data-pg=dis]').count()===0,'還沒選時不問最不喜歡哪裡');
 await opt(p,'Q2',1);await p.fill('#pq-Q2 [data-pg=dis]','橘色太亮');
 t.ok((await p.locator('.pgTabBtn').allTextContents()).join('|')==='本輪確認 1／1|風格試選 1／1','頁籤數字跟著變');
 await act(p,'pgCopy','#foot');await p.waitForSelector('#pgOutText');
 t.ok(await clipOf(p)===['Plansign 回覆｜報名表的樣子｜第 1 輪','Q1 提醒信：截止前一天寄一次','Q2 樣子：活力橘','最不喜歡 Q2：橘色太亮','版本｜sha1:'+shaOf(STYLE)].join('\n'),'回覆多一行最不喜歡哪裡',await clipOf(p));
 await p.click('.pgTabBtn[data-k=main]');t.ok(await p.locator('#pq-Q1').isVisible()&&!(await p.locator('#pq-Q2').isVisible()),'頁籤可以自己切回去');
 await p.click('#pgPrev [data-a=pgEdit][data-k="Q2"]');await p.waitForTimeout(400);t.ok(await p.locator('#pq-Q2').isVisible(),'從預覽按修改，也會換到對的頁籤');
 const m=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,vw:innerWidth,h:Math.min(...[...document.querySelectorAll('#pq-Q2 .option')].map(e=>e.getBoundingClientRect().height))}));t.ok(m.sw<=m.vw&&m.h>=44,'圖片選項不橫捲、夠高',JSON.stringify(m));
 const one=await t.open(embed(SIX));t.ok(await one.locator('.pgTabBtn').count()===0,'沒有風格試選題的頁不出現頁籤');
 await one.click('header [data-a=pgHelp]');const h=await one.textContent('#dlg');t.ok(h.includes('這一頁怎麼用')&&h.includes('複製回覆')&&h.includes('理解有誤'),'「?」說明講怎麼答、怎麼交',h.slice(0,40));
 await one.click('#dlg [data-a=close]');t.ok(!(await one.evaluate(()=>document.getElementById('dlg').open)),'說明可關閉');
 const bad=JSON.parse(JSON.stringify(STYLE));delete bad.questions[1].options[0].image;const b=await t.open(embed(bad));t.ok((await b.textContent('#main')).includes('是風格試選，選項「清爽藍」要有 image'),'風格試選缺圖會擋下')
});
await group('C19','逐句確認的分組寫法；「建議和為什麼直接顯示」的開關',async t=>{
 const g=await t.open(embed(GROUP));
 await opt(g,'S1',0);await opt(g,'S2',1);await g.fill('#pq-S2 [data-pg=t]','志願組別那一題要放第一題');await opt(g,'S3',2);
 await g.click('#pq-S1 [data-pgfold=note-S1] summary');await g.fill('#pq-S1 [data-pg=note]','三分鐘是上限');
 await act(g,'pgCopy','#foot');await g.waitForSelector('#pgOutText');
 t.ok(await clipOf(g)===['Plansign 回覆｜社團報名表改版的想法｜第 2 輪','N-12 報名表要求 sha256:3fa9c1d20b77','1 對','2 改：志願組別那一題要放第一題','N-13 舊資料 sha256:88e0a4b6c1d9','1 刪','補充 S1：三分鐘是上限','版本｜sha1:'+shaOf(GROUP)].join('\n'),'分組的逐句回覆：每組一行標題，底下每句「n 對／改／刪」',await clipOf(g));
 t.ok(await g.locator('[data-a=pgEditOpt]').count()===0,'逐句頁不出現調整選項文字（要改就選「改」）');
 const off=await t.open(embed(SIX));
 t.ok(await off.locator('#pq-Q1 .pgRec').count()===0&&!(await off.locator('#pq-Q1 details.whyMore').evaluate(e=>e.open)),'預設：建議的原因收起');
 const d=JSON.parse(JSON.stringify(SIX));d.showReason=true;const on=await t.open(embed(d));
 const lead=await on.textContent('#pq-Q1 .pgRec');t.ok(lead.includes('建議留 6 題，只問錄取要用的')&&lead.includes('為什麼多份公開的表單研究'),'開關打開：題目下第一行就是建議和為什麼',lead.slice(0,50));
 t.ok(await on.evaluate(()=>{const c=document.getElementById('pq-Q1'),r=c.querySelector('.pgRec'),h=c.querySelector('h2');return r.previousElementSibling===h&&r.getBoundingClientRect().height>0}),'這一行緊接在題目下面');
 t.ok((await on.textContent('#pq-Q1')).includes('這個建議什麼情況會錯')&&await on.locator('#pq-Q1 .pgDiff >> text=這個建議什麼情況會錯').isVisible(),'什麼情況會錯也直接看得到');
 t.ok((await on.textContent('#pq-Q1 details.whyMore summary')).includes('詳細說明'),'其餘收在「詳細說明」');
 t.ok(shaOf(d)!==shaOf(SIX),'開關算進指紋');
 const y=await on.evaluate(()=>document.getElementById('pq-Q1').getBoundingClientRect().top+scrollY);t.ok(y<844*3,'打開後第一題仍在前三屏內',y);
 const bl=JSON.parse(JSON.stringify(BLIND));bl.showReason=true;const b=await t.open(embed(bl));t.ok(await b.locator('.pgRec').count()===0,'盲測就算打開開關也不顯示建議')
});
await group('C20','回覆給讀答案的程式讀：每題只讀到一次、補充不蓋掉答案、否決認得到',async t=>{
 // 用讀回覆程式的同一組判斷式來讀：Q 加數字、可帶短名、冒號；「否決」「數字」「版本｜」開頭的不算附註
 const read=text=>{const ans={},extra=[],veto=[],dup=[];for(const l of text.split('\n').slice(1)){const s=l.trim(),m=s.match(/^(Q\d+)(?: [^：:\s]{1,12})?[：:](.*)$/);if(m){if(m[1] in ans)dup.push(m[1]);ans[m[1]]=m[2].trim()}else if(s&&!/^(否決|\d+ |版本｜)/.test(s))extra.push(s);else if(s.startsWith('否決'))veto.push(s)}return {ans,extra,veto,dup}};
 const p=await t.open(embed(SIX));await answerAll(p,SIX,q=>q.id==='Q6'?3:0);await p.fill('#pq-Q6 [data-pg=t]','找兩位新生試填');
 for(const q of ['Q1','Q3']){await p.click(`#pq-${q} [data-pgfold=note-${q}] summary`);await p.fill(`#pq-${q} [data-pg=note]`,q+' 的補充：要注意')}
 await p.click('#pq-Q2 [data-a=pgEditOpt]');await p.fill('#pq-Q2 [data-pg=edit]','只有姓名必填');
 await p.click('[data-pgfold=dec]>summary');await p.click('#pgd-A1 [data-a=pgVeto]');await p.fill('#pgd-A1 [data-pg=why]','不要沿用');
 await p.click('#pgPlan [data-k="進階方案"]');await act(p,'pgCopy','#foot');await p.waitForSelector('#pgOutText');
 const text=await clipOf(p),r=read(text);
 t.ok(Object.keys(r.ans).join()==='Q1,Q2,Q3,Q4,Q5,Q6'&&!r.dup.length,'六題各讀到一次，沒有重複',JSON.stringify(r.dup));
 t.ok(r.ans.Q1==='留 6 題，只問錄取要用的'&&r.ans.Q3==='博覽會後三天','有補充的題，答案沒被補充蓋掉',r.ans.Q1+' / '+r.ans.Q3);
 t.ok(r.ans.Q2==='只有姓名必填（改過）'&&r.ans.Q6==='其他：找兩位新生試填','改過的字和自填的字讀得到',r.ans.Q2+' / '+r.ans.Q6);
 t.ok(r.extra.join('|')==='補充 Q1：Q1 的補充：要注意|補充 Q3：Q3 的補充：要注意|明確同意｜這次要做的事第T3件（清空舊表單裡上學期的 180 筆資料）不能撤回，照做。|方案變了：一般方案 → 進階方案','補充和方案變了歸在「另外寫的」',r.extra.join('|'));
 t.ok(r.veto.length===1&&r.veto[0].startsWith('否決｜AI 已自行決定的事第A1件'),'否決行以「否決」開頭，認得到',r.veto[0]);
 t.ok(text.split('\n').pop().startsWith('版本｜'),'最後一行以「版本｜」開頭');
 const sys=JSON.parse(JSON.stringify(SIX));sys.replyHead='我的回覆';const s=await t.open(embed(sys));await answerAll(s,sys);await act(s,'pgCopy','#foot');await s.waitForSelector('#pgOutText');
 t.ok((await clipOf(s)).split('\n')[0]==='我的回覆｜社團報名表改版｜第 1 輪','第一行的開頭字可由資料指定',(await clipOf(s)).split('\n')[0]);
 const longShort=JSON.parse(JSON.stringify(SIX));longShort.questions[0].short='題 數：很長';const l=await t.open(embed(longShort));await answerAll(l,longShort);await act(l,'pgCopy','#foot');await l.waitForSelector('#pgOutText');
 t.ok((await clipOf(l)).split('\n')[1]==='Q1 題數很長：留 6 題，只問錄取要用的'&&read(await clipOf(l)).ans.Q1==='留 6 題，只問錄取要用的','短名裡的空白和冒號會拿掉，不會讓程式讀錯',(await clipOf(l)).split('\n')[1])
});
await group('C24','不能撤回的事：沒否決不算同意，要逐件按「我明確同意」，同意寫進回覆',async t=>{
 const d=JSON.parse(JSON.stringify(SIX)),red=[...(d.decisions||[]),...(d.todo||[]).filter(x=>typeof x==='object')].filter(x=>x.irreversible);
 t.ok(red.length>0,'樣本裡有不能撤回的事',red.length);
 const p=await t.open(embed(d));await answerAll(p,d,()=>0,false);
 t.ok((await p.textContent('#foot')).includes('件同意'),'題目答完、還沒同意：複製鍵寫還差幾件同意',await p.textContent('#foot'));
 await p.click('#foot [data-a=pgCopy]');
 t.ok(await clipOf(p)===null,'沒同意不能複製回覆');
 t.ok((await toastOf(p)).includes('不能撤回'),'提示要明確同意或否決',await toastOf(p));
 const id=red[0].id;
 t.ok(await p.locator('#pgd-'+id+' [data-a=pgOk]').isVisible(),'帶到那一件，同意鍵看得到');
 const n=await consentAll(p);t.ok(n===red.length,'每件不能撤回的事各有一個同意鍵',n);
 await act(p,'pgCopy','#foot');const out=await clipOf(p)||'';
 for(const x of red)t.ok(out.includes('明確同意｜')&&out.includes('第'+x.id+'件'),'回覆寫出明確同意第 '+x.id+' 件',out);
 t.ok(!/^Q\d/.test(out.split('\n').find(l=>l.startsWith('明確同意'))||'x'),'同意行不以題號開頭');
 await p.click('#pgd-'+id+' [data-a=pgVeto]');
 t.ok(!(await p.locator('#pgd-'+id+' [data-a=pgOk]').count()),'按了否決，同意鍵收起');
 await p.fill('#pgd-'+id+' textarea','先不要刪');await act(p,'pgCopy','#foot');const o2=await clipOf(p)||'';
 t.ok(o2.includes('否決｜')&&!o2.split('\n').some(l=>l.startsWith('明確同意')&&l.includes('第'+id+'件')),'否決的那件不再寫同意',o2);
 const p2=await t.open(embed(d));t.ok((await p2.textContent('#pgd-'+id).catch(()=>''))!==null,'重開可讀');
 await answerAll(p2,d,()=>0,false);await consentAll(p2);await p2.reload();
 t.ok(await p2.locator('[data-a=pgOk][aria-pressed="true"]').count()===red.length,'同意存在這台裝置，重開還在');
 const done=JSON.parse(JSON.stringify(d));done.result={at:'第 1 輪已答完',answers:Object.fromEntries(d.questions.map(q=>[q.id,{choice:q.options?q.options[0].label:'對'}])),consents:red.map(x=>x.id)};
 const p3=await t.open(embed(done));t.ok((await p3.textContent('body')).includes('你明確同意了這件'),'已答版顯示當時明確同意的事');
});
await group('C25','資料檢查對齊規格：缺 effect、壞的內嵌圖、同組句號重複、已答版缺答案都擋下',async t=>{
 const bad=async(d,word,name)=>{const p=await t.open(embed(d));const s=await p.textContent('#main');t.ok(s.includes('這一頁的資料有問題，沒辦法作答')&&s.includes(word),name,s.slice(0,200));};
 let d=JSON.parse(JSON.stringify(SIX));delete d.questions[0].options[0].effect;await bad(d,'effect','選項缺 effect 擋下');
 d=JSON.parse(JSON.stringify(SIX));d.questions[0].images=[{src:'data:image/png;base64,@@@不是圖@@@',alt:'壞圖'}];await bad(d,'images','壞的內嵌圖擋下');
 d=JSON.parse(JSON.stringify(SIX));d.kind='intent';d.questions=[{id:'Q1',title:'第一句對不對',quote:'甲',group:{id:'G1'},n:1},{id:'Q2',title:'第二句對不對',quote:'乙',group:{id:'G1'},n:1}];await bad(d,'句號不能重複','同組句號重複擋下');
 d=JSON.parse(JSON.stringify(SIX));d.result={at:'已答',answers:{}};await bad(d,'少了','已答版缺答案擋下');
 const b=JSON.parse(JSON.stringify(BLIND));const p=await t.open(embed(b));t.ok(!(await p.textContent('#main')).includes('這一頁的資料有問題，沒辦法作答')&&await p.locator('#pq-B1').count()===1,'盲測頁選項不寫 effect 照常打開');
});
await group('C26','一個連結就能開頁：資料在網址 # 後面；答完指紋和內嵌版相同；連結被截斷會講清楚',async t=>{
 const base='file://'+path.resolve(V08),pack=d=>require('zlib').deflateRawSync(Buffer.from(JSON.stringify(d),'utf8')).toString('base64url');
 let p=await t.open(base+'#p='+pack(SIX));await p.waitForSelector('#pq-Q1');
 t.ok(await p.locator('[data-a=pgExit]').count()===0,'連結開的頁沒有「回到任務」');
 await answerAll(p,SIX);await act(p,'pgCopy','#foot');const c=await clipOf(p);
 t.ok(c&&c.includes('sha1:'+shaOf(SIX)),'回覆指紋和頁面資料算的一樣',c&&c.slice(-80));
 const py=cp.execFileSync('python3',[path.join(here,'make_link.py'),path.join(here,'samples','sample_交付.json'),'--base',base],{encoding:'utf8'}).trim();
 t.ok(py.startsWith(base+'#p=')&&!/[+/=]/.test(py.split('#p=')[1]),'產連結工具：網址可用的字元',py.slice(0,80));
 p=await t.open(py);await p.waitForSelector('#main .card');const s=await p.evaluate(()=>document.body.innerText);
 t.ok(!s.includes('這一頁的資料有問題')&&s.includes(DELIVER.title),'產連結工具做的連結開得起來',s.slice(0,120));
 await p.evaluate(h=>{location.hash=h},'#p='+pack(BLIND));await p.waitForSelector('#pq-B1');t.ok(true,'同一個分頁換連結，換成新的頁');
 const half=pack(SIX);p=await t.open(base+'#p='+half.slice(0,half.length>>1));await p.waitForSelector('.pgBad');
 const cut=await p.textContent('#main');t.ok(cut.includes('連結裡的頁面資料讀不出來')||cut.includes('cannot be read'),'截斷的連結講清楚讀不出來（照瀏覽器語言，中文或英文）',cut.slice(0,120));
 p=await t.open(base);t.ok(await p.locator('#pq-Q1').count()===0,'沒帶資料照常是任務模式');
});
await group('C27','英文介面：lang:"en" 的頁看不到中文；回覆是英文固定格式；錯誤訊息是英文；中文頁不受影響',async t=>{
 const EN=sample('sample_en_start.json'),han=/\p{Script=Han}/u;
 const vis=p=>p.evaluate(()=>{for(const d of document.querySelectorAll('details'))d.open=true;const a=[document.body.innerText,document.title];for(const e of document.querySelectorAll('[aria-label],[placeholder],[title],[alt]'))if(e.checkVisibility())a.push(e.getAttribute('aria-label')||'',e.getAttribute('placeholder')||'',e.getAttribute('title')||'',e.getAttribute('alt')||'');return a.join('\n')});
 let p=await t.open(embed(EN));await p.waitForSelector('#pq-Q1');
 t.ok(await p.evaluate(()=>document.documentElement.lang)==='en','html lang 是 en');
 let v=await vis(p);t.ok(!han.test(v),'剛打開：畫面、標題、說明文字都沒有中文',(v.match(/.{0,20}\p{Script=Han}.{0,20}/u)||[''])[0]);
 t.ok(v.includes('What I understand you want')&&v.includes('Recommended')&&v.includes('I explicitly agree')&&v.includes('Cannot be undone'),'主要字樣是英文');
 await p.evaluate(()=>{document.querySelector('[data-pgfold=dec]').open=true});await p.click('#pgd-A1 [data-a=pgVeto]');await p.fill('#pgd-A1 [data-pg=why]','Keep the old title');
 await answerAll(p,EN);v=await vis(p);t.ok(!han.test(v),'答完、否決、同意之後也沒有中文',(v.match(/.{0,20}\p{Script=Han}.{0,20}/u)||[''])[0]);
 await act(p,'pgCopy','#foot');const c=await clipOf(p),L=(c||'').split('\n');
 t.ok(!han.test(c||''),'回覆沒有中文',c);
 t.ok(L[0]==='Plansign reply｜Club sign-up form redesign｜Round 1','第一行：頁名和輪次',L[0]);
 t.ok(L.includes('Q1 Length: Keep 6, only what admission needs'),'一般題：題號 短名: 選項',c);
 t.ok(L.some(l=>/^G?Q4|^Q4 /.test(l)||l==='Q4: Right'),'逐句題用英文選項',c);
 t.ok(L.some(l=>l.startsWith('Consent｜What will be done this time T2 (')&&l.endsWith(') cannot be undone. Go ahead.')),'不能撤回的同意行',c);
 t.ok(L.includes('Veto｜Decisions the AI already made A1 (Keep the form title "Club sign-up form".): do not do it. Reason: Keep the old title'),'否決行',c);
 t.ok(L[L.length-1]==='Version｜Draft 3｜sha1:'+shaOf(EN),'最後一行：版本和指紋',L[L.length-1]);
 const bad=JSON.parse(JSON.stringify(EN));delete bad.questions[0].options[0].effect;bad.questions[1].confidence='sure';
 p=await t.open(embed(bad));v=await p.textContent('#main');
 t.ok(v.includes('This page has data problems')&&v.includes('needs effect')&&v.includes('confidence: high, medium or low')&&!han.test(v),'壞資料的錯誤訊息是英文',v.slice(0,300));
 const wrongLang=JSON.parse(JSON.stringify(EN));wrongLang.lang='fr';p=await t.open(embed(wrongLang));t.ok((await p.textContent('#main')).includes('lang 只能是 zh 或 en'),'lang 寫錯會擋下');
 p=await t.open(embed(SIX));t.ok(await p.evaluate(()=>document.documentElement.lang)==='zh-Hant'&&(await p.textContent('#main')).includes('我理解你要的是'),'中文頁照舊');
});
await group('C28','回覆交給任務包：畫面上真的答完複製的回覆，任務包工具讀得懂、指紋對得上，否決的不做、不能撤回的有同意',async t=>{
 const pack=path.join(here,'..','..','task-pack','tools','make_pack.js'),dir=path.join(OUT,'pack_c28');
 const p=await t.open(embed(SIX));const last=SIX.questions[5].options.length;
 for(const q of SIX.questions.slice(0,5))await opt(p,q.id,1);await opt(p,'Q6',last);await p.fill('#pq-Q6 [data-pg=t]','找兩位新生試填');
 await p.click('#pq-Q3 [data-pgfold=note-Q3] summary');await p.type('#pq-Q3 [data-pg=note]','幹部會議提前要說');
 await p.click('[data-pgfold=todo]>summary');await p.click('#pgd-T2 [data-a=pgVeto]');await p.fill('#pgd-T2 [data-pg=why]','先不要');
 await p.click('#pgPlan [data-k="進階方案"]');await act(p,'pgCopy','#foot');await p.waitForSelector('#pgOutText');
 const reply=await clipOf(p),pageFile=path.join(OUT,'pack_c28.json');fs.writeFileSync(pageFile,JSON.stringify(SIX));
 const r=cp.spawnSync('node',[pack,pageFile,'-',dir],{input:reply,encoding:'utf8'});
 t.ok(r.status===0,'任務包工具接受畫面產生的回覆',r.stderr||r.stdout);
 if(r.status!==0)return;
 const k=JSON.parse(fs.readFileSync(path.join(dir,'pack.json'),'utf8'));
 t.ok(k.source.sha1===shaOf(SIX),'任務包記的指紋就是這頁的指紋');
 t.ok(k.ready===true&&k.doNow.every(x=>x.output&&x.acceptance),'頁上每件都有要交什麼和怎樣算完成，任務包可直接做');
 t.ok((await p.textContent('#pgd-T1')).includes('怎樣算完成：題數和你選的一樣'),'完成條件顯示在要做的事底下，看得到才算核可');
 t.ok(!k.doNow.some(x=>x.id==='T2')&&k.vetoed.some(x=>x.id==='T2'&&x.why==='先不要'),'被否決的 T2 不在要做的事，原因帶上');
 t.ok(k.doNow.some(x=>x.id==='T3'&&x.consent===true),'不能撤回的 T3 有明確同意才進要做的事');
 t.ok(k.answers.find(a=>a.id==='Q6').answer==='找兩位新生試填'&&k.answers.find(a=>a.id==='Q3').note==='幹部會議提前要說','自己寫的答案和補充都帶上');
 t.ok(k.plan&&k.plan.changed&&k.plan.chosen==='進階方案','方案改了有記');
 const md=fs.readFileSync(path.join(dir,'handoff.md'),'utf8');t.ok(md.includes('## 這次要做')&&md.includes('## 被否決，不要做'),'交接檔分出要做和不要做');
 const bad=cp.spawnSync('node',[pack,pageFile,'-',dir+'_x'],{input:reply.replace(/sha1:[0-9a-f]{40}/,'sha1:'+'0'.repeat(40)),encoding:'utf8'});
 t.ok(bad.status===2&&!fs.existsSync(dir+'_x'),'指紋不對就拒絕、什麼都不寫')
});
}
async function shots(){
 if(only&&!only.includes('SHOTS'))return;
 const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2}),go=async f=>{const p=await ctx.newPage();await p.addInitScript(()=>{try{localStorage.clear()}catch{};Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.resolve()}})});await p.goto('file://'+path.resolve(f));return p},quiet=p=>p.evaluate(()=>{document.getElementById('toast').hidden=true;document.activeElement?.blur()});
 let p=await go(embed(SIX));await p.screenshot({path:path.join(OUT,'01_確認頁_剛打開_390x844.png')});
 await opt(p,'Q1',0);await p.evaluate(()=>document.getElementById('pq-Q1').scrollIntoView());await quiet(p);await p.screenshot({path:path.join(OUT,'02_確認頁_答一題_390x844.png')});
 await answerAll(p,SIX);await act(p,'pgCopy','#foot');await p.waitForSelector('#pgOutText');await quiet(p);await p.screenshot({path:path.join(OUT,'03_確認頁_複製回覆_390x844.png')});
 p=await go(embed(SIX));await act(p,'pgWrong','#pgIntent');await p.fill('[data-pg=wrong]','我不是要改短，是要分成兩頁');await quiet(p);await p.screenshot({path:path.join(OUT,'04_確認頁_理解有誤_390x844.png')});
 p=await go(embed(DONE));await p.screenshot({path:path.join(OUT,'05_確認頁_已答唯讀_390x844.png')});
 p=await go(embed(DELIVER));await p.screenshot({path:path.join(OUT,'06_交付頁_390x844.png')});
 p=await go(embed(BLIND));await p.screenshot({path:path.join(OUT,'07_盲測頁_390x844.png')});
 p=await go(embed(many(15)));await p.setViewportSize({width:320,height:700});await p.evaluate(()=>document.getElementById('pq-Q8').scrollIntoView());await p.screenshot({path:path.join(OUT,'08_十五題_寬320.png')});
 p=await go(embed(SIX));await answerAll(p,SIX);await p.evaluate(()=>document.getElementById('pgPrev').scrollIntoView());await quiet(p);await p.setViewportSize({width:390,height:844});await p.screenshot({path:path.join(OUT,'09_回覆預覽與方案_390x844.png')});
 p=await go(embed(STYLE));await p.click('.pgTabBtn[data-k=style]');await p.evaluate(()=>document.getElementById('pgTabSlot').scrollIntoView());await quiet(p);await p.screenshot({path:path.join(OUT,'10_風格試選_390x844.png')});
 p=await go(embed(SIX));await p.click('[data-pgfold=todo]>summary');await p.click('#pgd-T3 [data-a=pgVeto]');await p.evaluate(()=>document.querySelector('[data-pgfold=todo]').scrollIntoView());await quiet(p);await p.screenshot({path:path.join(OUT,'11_否決與不能撤回_390x844.png')});
 await ctx.close();console.log('已截十一張畫面')
}
(async()=>{
 browser=await chromium.launch();await runAll();await shots();
 for(const f of fs.readdirSync(OUT))if(/^page_\d+\.html$|^made\.html$/.test(f))fs.unlinkSync(path.join(OUT,f));
 const pass=results.filter(r=>r.pass).length,sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
 const info={at:new Date().toISOString(),browser:'Chromium '+browser.version(),playwright:require('playwright/package.json').version,file:path.basename(V08),bytes:fs.statSync(V08).size,sha256:sha(V08),pass,fail:results.length-pass,total:results.length,checks:results.reduce((n,r)=>n+r.checks,0),results};
 if(!only)fs.writeFileSync(path.join(OUT,'results.json'),JSON.stringify(info,null,1));
 console.log('\n通過 '+pass+'／失敗 '+(results.length-pass)+'／共 '+results.length+' 組　'+info.checks+' 項　'+info.browser);
 await browser.close();process.exit(results.length-pass?1:0)
})();
