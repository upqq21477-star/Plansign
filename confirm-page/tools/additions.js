// ===== 0.9 確認頁模式：一頁多題、一次答完、複製回覆 =====
// 資料來自 <script id="pagedata"> 或選單貼上；不寫入任務暫存，不需要下載。
let PG=null,PG_LANG='zh';
// 0.10：介面語言。頁面資料寫 lang:"en" 就用英文；鍵是中文原句，中文頁照舊。英文字典在 PG_EN（檔尾）。
function T(s,v){let r=PG_LANG==='en'&&PG_EN[s]!==undefined?PG_EN[s]:s.split('#')[0];if(v)for(const k in v)r=r.split('{'+k+'}').join(String(v[k]));return r}
const PG_EN={"其他":"Other","上面都不合適，寫下你要的做法。":"None of these fit. Write what you want instead.","{n}要是文字":"{n} must be text","頁面資料不是一個物件":"Page data is not an object","lang 只能是 zh 或 en":"lang must be zh or en","format 要寫 plansign-page/1":"format must be plansign-page/1","kind 要是 start、deliver、intent、blind 其中一個":"kind must be start, deliver, intent or blind","title（頁名）要有文字":"title (page name) must have text","round（第幾輪）要是 1 以上的整數":"round must be a whole number, 1 or more","showReason 要是 true 或 false":"showReason must be true or false","labels 要是 {decisions, todo, steps} 的區塊名稱":"labels must be section names for {decisions, todo, steps}","intent.text（我理解你要的是）要有文字":"intent.text (\"What I understand you want\") must have text","intent 要是物件":"intent must be an object","交付頁要有 outcome.text（先講成果）":"A deliver page needs outcome.text (the result, first)","outcome.items 要是文字清單":"outcome.items must be a list of text","questions 至少要有一題":"questions needs at least one question","第 {i} 題":"Question {i}","{n}不是物件":"{n} is not an object","{n}的 id 只能用英文字母、數字、底線、減號，1 到 16 個字":"{n}: id may only use letters, digits, _ and -, 1 to 16 characters","題號 {id} 重複":"Question id {id} is used twice","{m} 的 title（題目）要有文字":"{m}: title (the question) must have text","{m} 的 {k}":"{m}.{k}","{m} 的 type 只能不寫，或寫 style（風格試選）":"{m}: type must be left out, or be style (style pick)","{m} 是逐句確認，要有 quote（那一句原話）":"{m} is a sentence check and needs quote (the original sentence)","{m} 的 group 只用在逐句題（逐句確認頁，或有 quote、沒給 options 的題）：要有 group.id，題目要有 n（第幾句）":"{m}: group is only for sentence questions (intent pages, or questions with quote and no options); it needs group.id, and the question needs n (sentence number)","{m} 跟 {o} 是同一組（{g}）的同一句 n={n}，句號不能重複":"{m} and {o} are both sentence n={n} of group {g}; sentence numbers must not repeat","{m} 的 why 要是 {goal, cause, change} 三段文字":"{m}: why must be text fields {goal, cause, change}","{m} 的 allowOther 要是 true 或 false":"{m}: allowOther must be true or false","{m} 至少要有三個選項":"{m} needs at least three options","{m} 的第 {k} 個選項缺 label":"{m}: option {k} has no label","{m} 的選項「{l}」重複":"{m}: option \"{l}\" appears twice","{m} 的選項不能叫「其他」（頁面會自己加）":"{m}: no option may be called \"Other\" (the page adds it)","{m} 選項「{l}」的 effect":"{m} option \"{l}\" effect","{m} 選項「{l}」要寫 effect（選了會怎樣）":"{m} option \"{l}\" needs effect (what happens if it is picked)","{m} 選項「{l}」的 image 要有 src（內嵌圖）和 alt":"{m} option \"{l}\": image needs src (an inline image) and alt","{m} 是風格試選，選項「{l}」要有 image":"{m} is a style pick, so option \"{l}\" needs image","{m} 的 recommend 必須和某個選項的 label 一字不差":"{m}: recommend must match an option label exactly","{m} 有建議就要寫 confidence：高、中、低":"{m} has a recommendation, so it needs confidence: high, medium or low","{m} 有建議就要寫 basis（依據）":"{m} has a recommendation, so it needs basis","{m} 的 images 每張要有 src（data:image/… 內嵌圖）和 alt（圖在講什麼）":"{m}: every image in images needs src (data:image/… inline) and alt (what it shows)","第 {i} 件{name}的 id 不合格":"{name} item {i}: id is invalid","編號 {id} 重複":"Id {id} is used twice","第 {i} 件{name}要有 text":"{name} item {i} needs text","{name}的 reason":"{name} reason","decisions 要是清單":"decisions must be a list"," AI 決定":"AI decision","todo 要是清單":"todo must be a list","要做的事":"To-do","steps 每一步要有 title；其餘五欄是文字；status 只能是 done、doing、todo":"every step needs title; the other five fields are text; status is done, doing or todo","progress 每一件要有 title；status 只能是 done、doing、todo；current 是 true 或 false":"every progress item needs title; status is done, doing or todo; current is true or false","related 每一件要有 text，ref 和 quote 是文字":"every related item needs text; ref and quote are text","plan 要有 suggest（建議用什麼）":"plan needs suggest (what is recommended)","plan.choices 要是不重複的文字清單":"plan.choices must be a list of different texts","plan 有 choices 就要寫 current（目前是哪一個）":"plan has choices, so it needs current (the one in use now)","result 要是物件":"result must be an object","result.answers 要是物件":"result.answers must be an object","result.done（因此做了什麼）要是文字清單":"result.done (what was done as a result) must be a list of text","result 要有 answers（各題答案）或 wrong（理解有誤的內容）":"result needs answers or wrong (what was misunderstood)","result.answers 少了 {ids} 的答案（choice）":"result.answers is missing the answer (choice) for {ids}","、":", ","result.consents（明確同意的不能撤回事項編號）要是文字清單":"result.consents (ids of irreversible items agreed to) must be a list of text","連結裡的頁面資料讀不出來：連結可能被截斷，或這個瀏覽器太舊。請對方重給連結，或改傳整個檔案。":"The page data in this link cannot be read. The link may have been cut off, or this browser is too old. Ask for a new link, or for the whole file.","頁面資料不是合格的 JSON":"Page data is not valid JSON","頁面資料有 {n} 個問題：":"Page data has {n} problem(s): ","；":"; ","：":": ","（改過）":" (edited)","版本｜":"Version｜","理解有誤：":"Misunderstood: ","Plansign 回覆":"Plansign reply","｜第 {n} 輪":"｜Round {n}","最不喜歡 {id}：":"Least liked {id}: ","補充 {id}：":"Note {id}: ","明確同意｜{lab}第{id}件（{name}）不能撤回，照做。":"Consent｜{lab} {id} ({name}) cannot be undone. Go ahead.","原因：":"Reason: ","改成：":"Change to: ","否決｜{lab}第{id}件（{name}）不要。":"Veto｜{lab} {id} ({name}): do not do it.","#sep":" ","方案變了：":"Plan changed: ","這一頁已經答完":"This page has been answered","內容只能看，不能再改":"You can read it but not change it","先不答題：等你寫哪裡理解錯":"Questions paused: write what was misunderstood","寫好後按最下面的「複製回覆」":"Then tap \"Copy reply\" at the bottom","等你定 {n} 題，已答 {x} 題":"Questions for you: {n} · answered: {x}","都答完了，按最下面的「複製回覆」":"All answered. Tap \"Copy reply\" at the bottom","去複製":"Copy","已答 {x}／共 {n}　下一題：":"Answered {x}/{n} · Next: ","下一題未答":"Next unanswered","下一題未答#foot":"Next","現在":"Now","。":". ","這一頁已經答完，內容不能再改。":"This page has been answered and can no longer be changed.","複製回覆（理解有誤）":"Copy reply (misunderstood)","複製回覆（還差 {n} 題）":"Copy reply ({n} left)","複製回覆（還差 {n} 件同意）":"Copy reply ({n} consent needed)","複製回覆":"Copy reply","建議":"Recommended","你要的做法（要寫才算答完）":"What you want instead (required)","改成怎樣（要寫才算答完）":"Change it to (required)","寫下你要怎麼做":"Write what you want done","寫下你要的說法":"Write the wording you want","調整這個選項的文字":"Adjust this option's wording","調整選項文字（改過的字會寫進回覆）":"Adjust the wording (your words go into the reply)","照你要的說法改":"Edit it to say what you mean","不調整，用原來的選項":"Keep the original option","這個風格裡，哪裡最不喜歡？（可留空）":"What do you like least in this style? (optional)","例如：字太小、顏色太暗":"e.g. text too small, colors too dark","放大看圖：":"Enlarge image: ","為什麼":"Why","這個建議什麼情況會錯":"When this recommendation would be wrong","把握":"Confidence","可能會錯":"Could be wrong if","目的":"Goal","原因":"Cause","改變":"Change","詳細說明":"Details","為什麼這樣建議":"Why this recommendation","這一題的目的和原因":"Goal and cause of this question","把握{c}":"Confidence: {c}","補充我的要求":"Add a requirement","補充（可不填）":"Note (optional)","有別的要求或條件就寫在這裡":"Any other requirement or condition","已答":"Answered","待回答":"To answer","對你的差別":"What changes for you","{id} 的選項":"Options for {id}","不能撤回":"Cannot be undone","你明確同意了這件。":"You explicitly agreed to this.","已明確同意（按一下取消）":"Agreed (tap to undo)","我明確同意":"I explicitly agree","取消否決":"Undo veto","否決":"Veto","原因、改成什麼，至少寫一欄":"Fill in a reason or a change, at least one","否決的原因":"Reason for the veto","為什麼不要這樣":"Why not","改成什麼":"Change to","你要改成怎樣":"What it should be instead","{n} 件":"Items: {n}","，{r} 件不能撤回":" · cannot be undone: {r}","（{w} 件等你明確同意）":" (waiting for your consent: {w})","，你否決了 {v} 件":" · you vetoed {v}","，不同意可否決":" · veto any you disagree with","{n} 步":"Steps: {n}","，完成 {d} 步":" · done: {d}","進度":"Progress","現在是第 {c} 件，":"Now on item {c} · ","共 {n} 件":"Items: {n}","目前這件":"Current","這一件沒有附說明。":"No details for this item.","跟這次有關的決定和原話":"Related decisions and quotes","還沒答":"Not answered","修改":"Edit","去回答":"Answer","建議的做法":"Suggested approach","目前方案（可改）":"Current plan (you can change it)","目前方案：":"Current plan: ","明確同意":"Agreed","另有 {u} 件已決定或要做的事，沒否決就是照做":"There are also {u} decided or planned item(s); anything not vetoed goes ahead","；其中 {r} 件不能撤回，要你逐件明確同意":"; {r} of them cannot be undone and need your explicit consent, one by one","去看":"View","回覆預覽":"Reply preview","還差 {n} 題":"{n} left","還差 {n} 件同意":"{n} consent needed","可以複製了":"Ready to copy","正在複製…":"Copying…","已複製回覆。":"Reply copied.","這裡不能自動複製。":"Cannot copy automatically here.","請按「全選文字」，再長按文字選「複製」，回到對話貼上。":"Tap \"Select all\", long-press the text, choose \"Copy\", then paste it in the chat.","回到對話貼上、送出，就完成了。":"Paste it in the chat and send. That's it.","要貼回對話的回覆":"Reply to paste back into the chat","全選文字":"Select all","這一頁回報了「理解有誤」":"This page reported a misunderstanding","唯讀":"Read only","下一步":"Next step","你當時選的":"What you chose","因此做了什麼":"What was done as a result","本輪確認":"This round","風格試選":"Style pick","／":"/","題目分頁":"Question tabs","回到任務":"Back to tasks","這一頁怎麼用":"How to use this page","Plansign · 頁面資料有問題":"Plansign · Page data problem","這一頁的資料有問題，沒辦法作答":"This page has data problems and cannot be answered","請把這個畫面截圖，交給出這一頁的人。":"Take a screenshot and send it to whoever made this page.","還有 {n} 個問題沒列出。":"{n} more problem(s) not listed."," · 第 {n} 輪 · Plansign":" · Round {n} · Plansign","暫存只在這台裝置":"Drafts are kept on this device only","已暫存":"Draft saved","不暫存":"Not saved","第 {n} 輪":"Round {n}","成果":"Result","我理解你要的是":"What I understand you want","理解有誤#btn":"Not what I meant","因為：":"Because: ","你說這段理解有誤":"You said this is not what you meant","當時寫的是：":"You wrote:","先不用答題。寫下哪裡不對，再按最下面的「複製回覆」貼回對話。":"No need to answer the questions. Write what is wrong, then tap \"Copy reply\" at the bottom and paste it in the chat.","哪裡理解錯了？正確的是什麼？":"What was misunderstood? What is right?","例如：我要的不是改短，是改成兩頁":"e.g. I did not want it shorter, I wanted it split into two pages","理解沒錯，回去答題":"It was right, back to the questions","這是盲測：每個選項都不加提示，照你自己的感覺選。":"Blind test: the options carry no hints. Pick by your own judgment.","當時的題目和答案":"Questions and answers at the time","{n} 題，點開看":"Questions: {n} · tap to view","這一頁不會傳送資料。答案要靠你複製回覆、貼回對話。":"This page sends nothing. Your answers reach the AI only when you copy the reply and paste it in the chat.","都答完了，按「複製回覆」。":"All answered. Tap \"Copy reply\".","請先寫下哪裡理解錯了。":"First write what was misunderstood.","還有 {n} 題沒答，先帶你到 {id}。":"{n} question(s) left. Taking you to {id}.","{id} 不能撤回：要按「我明確同意」，或按「否決」。還有 {n} 件。":"{id} cannot be undone: tap \"I explicitly agree\" or \"Veto\". {n} left.","{id} 按了否決，要寫原因或改成什麼，至少一欄。":"{id} is vetoed: fill in a reason or a change, at least one.","已複製回覆，回到對話貼上。":"Reply copied. Paste it in the chat.","這一頁不會傳送資料。沒貼回對話，對方就收不到你的答案。":"This page sends nothing. If you do not paste the reply into the chat, the AI never gets your answers.","知道了":"Got it","附圖":"Image","關閉":"Close","最上面那一列寫現在等你定幾題、答了幾題。按它會帶你到下一題還沒答的。":"The bar at the top shows how many questions wait for you and how many you have answered. Tap it to jump to the next unanswered one.","每題點一個選項。都不合適就選「其他」，寫下你要的做法。":"Tap one option per question. If none fits, pick \"Other\" and write what you want.","覺得上面那段「我理解你要的是」不對，按「理解有誤」，寫哪裡不對，不用答題。":"If \"What I understand you want\" is wrong, tap \"Not what I meant\" and write what is wrong. No need to answer.","答完看最下面的「回覆預覽」，要改就按那一題的「修改」。":"When done, check \"Reply preview\" at the bottom. Tap \"Edit\" on any answer to change it.","按「複製回覆」，回到對話貼上、送出，就完成了。":"Tap \"Copy reply\", paste it in the chat and send. That's it.","開工前確認":"Before work starts","交付確認":"Delivery check","逐句確認意圖":"Intent check, sentence by sentence","盲測":"Blind test","對":"Right","照這句記下。":"Record it as written.","改":"Change","寫下你要的說法，照你寫的記。":"Write your wording; it is recorded as you write it.","刪":"Delete","這句不算數，不會記下。":"This sentence does not count and is not recorded.","完成":"Done","正在做":"In progress","還沒做":"Not started","AI 已自行決定的事":"Decisions the AI already made","這次要做的事":"What will be done this time","任務步驟":"Task steps","做法":"Method","原理":"Principle","建議#advice":"Advice","尚未提供":"Not provided","換一頁":"Open another page","Plansign · 確認頁":"Plansign · Confirm page","確認頁":"Confirm page","一頁多題、一次答完。答完按「複製回覆」，把文字貼回對話。":"Many questions on one page, answered in one go. When done, tap \"Copy reply\" and paste the text back into the chat.","看範例":"See an example","或貼上頁面資料":"Or paste page data","貼上出頁的人給你的頁面資料（JSON）":"Paste the page data (JSON) you were given","開啟這一頁":"Open this page","操作無法完成。":"That did not work.","{name}的 {f}":"{name} {f}","用到：":"Uses: ","要交：":"Hands back: ","怎樣算完成：":"Done when: "};
const PG_KINDS={start:'開工前確認',deliver:'交付確認',intent:'逐句確認意圖',blind:'盲測'};
const PG_INTENT=[{label:'對',effect:'照這句記下。'},{label:'改',effect:'寫下你要的說法，照你寫的記。',needText:true},{label:'刪',effect:'這句不算數，不會記下。'}];
const PG_CONF=['高','中','低','high','medium','low'];
const PG_STATUS={done:['完成','done'],doing:['正在做','now'],todo:['還沒做','']};
const PG_SAMPLE=<<SAMPLE>>;
// 純計算的 SHA-1：不依賴瀏覽器的加密介面，離線檔和網頁沙盒算出來一樣
function sha1(str){
 const b=new TextEncoder().encode(str),l=b.length,n=(((l+8)>>6)+1)*16,w=new Uint32Array(n),x=new Uint32Array(80),rot=(v,s)=>(v<<s|v>>>(32-s))>>>0;
 for(let i=0;i<l;i++)w[i>>2]|=b[i]<<(24-(i%4)*8);
 w[l>>2]|=0x80<<(24-(l%4)*8);w[n-2]=Math.floor(l/0x20000000);w[n-1]=(l<<3)>>>0;
 let h=[0x67452301,0xEFCDAB89,0x98BADCFE,0x10325476,0xC3D2E1F0];
 for(let i=0;i<n;i+=16){
  for(let t=0;t<80;t++)x[t]=t<16?w[i+t]:rot(x[t-3]^x[t-8]^x[t-14]^x[t-16],1);
  let a=h[0],p=h[1],c=h[2],d=h[3],e=h[4];
  for(let t=0;t<80;t++){
   const f=t<20?(p&c|~p&d):t<40?(p^c^d):t<60?(p&c|p&d|c&d):(p^c^d),k=[0x5A827999,0x6ED9EBA1,0x8F1BBCDC,0xCA62C1D6][t/20|0];
   const tmp=(rot(a,5)+(f>>>0)+e+k+x[t])>>>0;e=d;d=c;c=rot(p,30);p=a;a=tmp
  }
  h=[(h[0]+a)>>>0,(h[1]+p)>>>0,(h[2]+c)>>>0,(h[3]+d)>>>0,(h[4]+e)>>>0]
 }
 return h.map(v=>v.toString(16).padStart(8,'0')).join('')
}
// 指紋：資料去掉 result 後，鍵名排序、不留空白的 JSON，再算 SHA-1。換一個字指紋就變。
function pgCanon(v){
 if(Array.isArray(v))return '['+v.map(pgCanon).join(',')+']';
 if(v&&typeof v==='object')return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+pgCanon(v[k])).join(',')+'}';
 return JSON.stringify(v)
}
function pgSha(d){const c={...d};delete c.result;return sha1(pgCanon(c))}
const pgBlind=()=>PG.d.kind==='blind',pgOne=s=>String(s??'').trim().replace(/\s*[\r\n]+\s*/g,' ');
const pgStyle=q=>q.type==='style';
// 逐句題：逐句確認頁的每一題，或其他頁種裡「有 quote、沒給 options」的題（選項自動是 對／改／刪）
const pgSent=(d,q)=>d.kind==='intent'||(typeof q.quote==='string'&&!!q.quote.trim()&&q.options===undefined);
function pgOptsOf(d,q){
 if(pgSent(d,q)&&!Array.isArray(q.options))return PG_INTENT.map(o=>({...o,label:T(o.label),effect:T(o.effect)}));
 const o=(Array.isArray(q.options)?q.options:[]).map(x=>({label:x?.label,effect:x?.effect||'',image:x?.image}));
 return q.allowOther===false?o:[...o,{label:T('其他'),effect:T('上面都不合適，寫下你要的做法。'),needText:true,other:true}]
}
const pgOpts=q=>pgOptsOf(PG.d,q);
// 這次要做的事可以只寫文字；沒給編號就自動編 T1、T2…
const pgTodoOf=d=>(Array.isArray(d.todo)?d.todo:[]).map((t,i)=>typeof t==='string'?{id:'T'+(i+1),text:t}:{id:t?.id??'T'+(i+1),text:t?.text,irreversible:!!t?.irreversible,reason:t?.reason,input:t?.input,output:t?.output,acceptance:t?.acceptance});
const pgLab=k=>PG.d.labels?.[k]||T({decisions:'AI 已自行決定的事',todo:'這次要做的事',steps:'任務步驟'}[k]);
function pgImgData(s){
 const i=s.indexOf(',');if(i<0)return false;const head=s.slice(0,i),body=s.slice(i+1);
 if(!/;base64$/.test(head))return /^data:image\/svg\+xml/.test(head)&&body.length>0;
 if(!body.length||body.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(body))return false;
 try{atob(body.slice(0,4096-4096%4)||body);return true}catch{return false}
}
function pgCheck(d){
 const gN=new Map(),E=[],text=v=>typeof v==='string'&&!!v.trim(),soft=(v,n)=>{if(v!==undefined&&typeof v!=='string')E.push(T('{n}要是文字',{n}))},idOk=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,16}$/.test(v),okImg=g=>g&&typeof g.src==='string'&&/^data:image\/(png|jpeg|gif|webp|svg\+xml)[;,]/.test(g.src)&&text(g.alt)&&pgImgData(g.src);
 if(!d||typeof d!=='object'||Array.isArray(d))return [T('頁面資料不是一個物件')];
 if(d.lang!==undefined&&d.lang!=='zh'&&d.lang!=='en')E.push(T('lang 只能是 zh 或 en'));
 if(d.format!=='plansign-page/1')E.push(T('format 要寫 plansign-page/1'));
 if(!Object.prototype.hasOwnProperty.call(PG_KINDS,d.kind))E.push(T('kind 要是 start、deliver、intent、blind 其中一個'));
 if(!text(d.title))E.push(T('title（頁名）要有文字'));
 if(!Number.isInteger(d.round)||d.round<1)E.push(T('round（第幾輪）要是 1 以上的整數'));
 soft(d.version,'version');soft(d.replyHead,'replyHead');
 if(d.showReason!==undefined&&typeof d.showReason!=='boolean')E.push(T('showReason 要是 true 或 false'));
 if(d.labels!==undefined&&(!d.labels||typeof d.labels!=='object'||['decisions','todo','steps'].some(k=>d.labels[k]!==undefined&&!text(d.labels[k]))))E.push(T('labels 要是 {decisions, todo, steps} 的區塊名稱'));
 if(d.kind!=='blind'&&!text(d.intent?.text))E.push(T('intent.text（我理解你要的是）要有文字'));
 if(d.intent!==undefined){if(!d.intent||typeof d.intent!=='object')E.push(T('intent 要是物件'));else{soft(d.intent.text,'intent.text');soft(d.intent.because,'intent.because')}}
 if(d.kind==='deliver'&&!text(d.outcome?.text))E.push(T('交付頁要有 outcome.text（先講成果）'));
 if(d.outcome?.items!==undefined&&!(Array.isArray(d.outcome.items)&&d.outcome.items.every(text)))E.push(T('outcome.items 要是文字清單'));
 const ids=new Set(),qs=Array.isArray(d.questions)?d.questions:[];
 if(!qs.length)E.push(T('questions 至少要有一題'));
 qs.forEach((q,i)=>{
  const n=T('第 {i} 題',{i:i+1});
  if(!q||typeof q!=='object'||Array.isArray(q)){E.push(T('{n}不是物件',{n}));return}
  if(!idOk(q.id))E.push(T('{n}的 id 只能用英文字母、數字、底線、減號，1 到 16 個字',{n}));
  else if(ids.has(q.id))E.push(T('題號 {id} 重複',{id:q.id}));else ids.add(q.id);
  const m=typeof q.id==='string'?q.id:n;
  if(!text(q.title))E.push(T('{m} 的 title（題目）要有文字',{m}));
  for(const k of ['short','background','difference','basis','wrongIf','quote','recommend'])soft(q[k],T('{m} 的 {k}',{m,k}));
  if(q.type!==undefined&&q.type!=='style')E.push(T('{m} 的 type 只能不寫，或寫 style（風格試選）',{m}));
  if(d.kind==='intent'&&!text(q.quote))E.push(T('{m} 是逐句確認，要有 quote（那一句原話）',{m}));
  if(q.group!==undefined&&!(pgSent(d,q)&&q.group&&text(q.group.id)&&Number.isInteger(q.n)&&q.n>0&&['label','mark'].every(k=>q.group[k]===undefined||typeof q.group[k]==='string')))E.push(T('{m} 的 group 只用在逐句題（逐句確認頁，或有 quote、沒給 options 的題）：要有 group.id，題目要有 n（第幾句）',{m}));
  if(q.group&&text(q.group.id)&&Number.isInteger(q.n)){const key=q.group.id+'#'+q.n;if(gN.has(key))E.push(T('{m} 跟 {o} 是同一組（{g}）的同一句 n={n}，句號不能重複',{m,o:gN.get(key),g:q.group.id,n:q.n}));else gN.set(key,q.id)}
  if(q.why!==undefined&&(!q.why||typeof q.why!=='object'||['goal','cause','change'].some(k=>q.why[k]!==undefined&&typeof q.why[k]!=='string')))E.push(T('{m} 的 why 要是 {goal, cause, change} 三段文字',{m}));
  if(q.allowOther!==undefined&&typeof q.allowOther!=='boolean')E.push(T('{m} 的 allowOther 要是 true 或 false',{m}));
  if(!(pgSent(d,q)&&q.options===undefined)){
   const o=q.options;
   if(!Array.isArray(o)||o.length<3)E.push(T('{m} 至少要有三個選項',{m}));
   else{
    const seen=new Set();
    o.forEach((x,k)=>{
     if(!x||typeof x!=='object'||!text(x.label)){E.push(T('{m} 的第 {k} 個選項缺 label',{m,k:k+1}));return}
     if(seen.has(x.label))E.push(T('{m} 的選項「{l}」重複',{m,l:x.label}));seen.add(x.label);
     if(x.label.trim()===T('其他')&&q.allowOther!==false)E.push(T('{m} 的選項不能叫「其他」（頁面會自己加）',{m}));
     if(d.kind==='blind')soft(x.effect,T('{m} 選項「{l}」的 effect',{m,l:x.label}));else if(!text(x.effect))E.push(T('{m} 選項「{l}」要寫 effect（選了會怎樣）',{m,l:x.label}));
     if(x.image!==undefined&&!okImg(x.image))E.push(T('{m} 選項「{l}」的 image 要有 src（內嵌圖）和 alt',{m,l:x.label}));
     if(q.type==='style'&&x.image===undefined)E.push(T('{m} 是風格試選，選項「{l}」要有 image',{m,l:x.label}))
    });
    if(q.recommend!==undefined&&d.kind!=='blind'){
     if(!seen.has(q.recommend))E.push(T('{m} 的 recommend 必須和某個選項的 label 一字不差',{m}));
     if(!PG_CONF.includes(q.confidence))E.push(T('{m} 有建議就要寫 confidence：高、中、低',{m}));
     if(!text(q.basis))E.push(T('{m} 有建議就要寫 basis（依據）',{m}))
    }
   }
  }
  if(q.images!==undefined&&!(Array.isArray(q.images)&&q.images.every(okImg)))E.push(T('{m} 的 images 每張要有 src（data:image/… 內嵌圖）和 alt（圖在講什麼）',{m}))
 });
 const unit=(list,name)=>list.forEach((x,i)=>{
  if(!x||!idOk(x.id))E.push(T('第 {i} 件{name}的 id 不合格',{i:i+1,name}));
  else if(ids.has(x.id))E.push(T('編號 {id} 重複',{id:x.id}));else ids.add(x.id);
  if(!text(x?.text))E.push(T('第 {i} 件{name}要有 text',{i:i+1,name}));soft(x?.reason,T('{name}的 reason',{name}));for(const f of ['input','output','acceptance'])soft(x?.[f],T('{name}的 {f}',{name,f}))
 });
 if(d.decisions!==undefined){if(!Array.isArray(d.decisions))E.push(T('decisions 要是清單'));else unit(d.decisions,T(' AI 決定'))}
 if(d.todo!==undefined){if(!Array.isArray(d.todo))E.push(T('todo 要是清單'));else unit(pgTodoOf(d),T('要做的事'))}
 const five=s=>['goal','cause','method','principle','advice'].every(k=>s[k]===undefined||typeof s[k]==='string'),st=s=>s.status===undefined||Object.prototype.hasOwnProperty.call(PG_STATUS,s.status);
 if(d.steps!==undefined&&!(Array.isArray(d.steps)&&d.steps.every(s=>s&&text(s.title)&&five(s)&&st(s))))E.push(T('steps 每一步要有 title；其餘五欄是文字；status 只能是 done、doing、todo'));
 if(d.progress!==undefined&&!(Array.isArray(d.progress)&&d.progress.every(s=>s&&text(s.title)&&five(s)&&st(s)&&(s.current===undefined||typeof s.current==='boolean'))))E.push(T('progress 每一件要有 title；status 只能是 done、doing、todo；current 是 true 或 false'));
 if(d.related!==undefined&&!(Array.isArray(d.related)&&d.related.every(r=>r&&text(r.text)&&['ref','quote'].every(k=>r[k]===undefined||typeof r[k]==='string'))))E.push(T('related 每一件要有 text，ref 和 quote 是文字'));
 if(d.plan!==undefined){
  const p=d.plan;
  if(!p||typeof p!=='object'||!text(p.suggest))E.push(T('plan 要有 suggest（建議用什麼）'));
  else{soft(p.label,'plan.label');soft(p.why,'plan.why');soft(p.current,'plan.current');
   if(p.choices!==undefined&&!(Array.isArray(p.choices)&&p.choices.length&&p.choices.every(text)&&new Set(p.choices).size===p.choices.length))E.push(T('plan.choices 要是不重複的文字清單'));
   if(p.choices&&!text(p.current))E.push(T('plan 有 choices 就要寫 current（目前是哪一個）'))}
 }
 if(d.result!==undefined){
  const r=d.result;
  if(!r||typeof r!=='object'||Array.isArray(r))E.push(T('result 要是物件'));
  else{
   soft(r.at,'result.at');soft(r.next,'result.next');soft(r.wrong,'result.wrong');soft(r.plan,'result.plan');
   if(r.answers!==undefined&&(!r.answers||typeof r.answers!=='object'))E.push(T('result.answers 要是物件'));
   if(r.done!==undefined&&!(Array.isArray(r.done)&&r.done.every(text)))E.push(T('result.done（因此做了什麼）要是文字清單'));
   if(!text(r.wrong)&&!r.answers)E.push(T('result 要有 answers（各題答案）或 wrong（理解有誤的內容）'));
   else if(!text(r.wrong)&&r.answers&&typeof r.answers==='object'){const miss=(Array.isArray(d.questions)?d.questions:[]).filter(q=>q&&!(r.answers[q.id]&&text(r.answers[q.id].choice)));if(miss.length)E.push(T('result.answers 少了 {ids} 的答案（choice）',{ids:miss.map(q=>q.id).join(T('、'))}))}
   if(r.consents!==undefined&&!(Array.isArray(r.consents)&&r.consents.every(text)))E.push(T('result.consents（明確同意的不能撤回事項編號）要是文字清單'))
  }
 }
 return E
}
const pgBlank=()=>({c:null,t:'',note:'',edit:null,dis:''});
// 0.10：一個連結就能開頁。資料放在網址 # 後面（不會送到伺服器），先壓縮再轉成網址可用的文字。
const PG_TITLE0=document.title;
function pgHashData(){const m=/#p=([A-Za-z0-9_-]+)$/.exec(document.URL);return m?m[1]:''}
async function pgInflate(b64){
 const s=b64.replace(/-/g,'+').replace(/_/g,'/'),bin=atob(s+'==='.slice((s.length+3)%4)),u=Uint8Array.from(bin,c=>c.charCodeAt(0));
 return new TextDecoder('utf-8',{fatal:true}).decode(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())
}
function pgFromHash(){
 pgInflate(pgHashData()).then(raw=>{pgStart(raw,true);pgRender()},()=>{PG_LANG=/^zh/i.test(navigator.language||'')?'zh':'en';PG={bad:[T('連結裡的頁面資料讀不出來：連結可能被截斷，或這個瀏覽器太舊。請對方重給連結，或改傳整個檔案。')],embedded:true};pgRender()})
}
addEventListener('hashchange',()=>{if(pgHashData()&&!($('pagedata')?.textContent||'').trim()){PG=null;window.scrollTo(0,0);pgFromHash()}});
function pgStart(raw,embedded){
 let d,errs;
 try{d=typeof raw==='string'?JSON.parse(raw):raw;PG_LANG=d&&d.lang==='en'?'en':'zh';document.documentElement.lang=PG_LANG==='en'?'en':'zh-Hant';errs=pgCheck(d)}catch{errs=[T('頁面資料不是合格的 JSON')]}
 if(errs.length){if(!embedded)throw Error(T('頁面資料有 {n} 個問題：',{n:errs.length})+errs.slice(0,3).join(T('；'))+(errs.length>3?'…':''));PG={bad:errs,embedded};return}
 const sha=pgSha(d);
 PG={d,sha,embedded,a:{},veto:{},ok:{},plan:d.plan?.current||'',wrong:{on:false,t:''},ro:!!d.result,out:'',copied:null,open:{},kept:false,tab:'main',todo:pgTodoOf(d)};
 for(const q of d.questions)PG.a[q.id]=pgBlank();
 if(!d.questions.some(q=>!pgStyle(q)))PG.tab='style';
 const units=[...(d.decisions||[]),...PG.todo],str=v=>typeof v==='string'?v:'';
 if(PG.ro){
  const r=d.result;
  if(r.wrong)PG.wrong={on:true,t:r.wrong};
  for(const q of d.questions){const v=r.answers?.[q.id],i=v?pgOpts(q).findIndex(o=>o.label===v.choice):-1;if(i>=0)PG.a[q.id]={c:i,t:str(v.text),note:str(v.note),edit:typeof v.edit==='string'?v.edit:null,dis:str(v.dislike)}}
  for(const x of units){const v=r.vetoes?.[x.id];if(v)PG.veto[x.id]={on:true,why:str(v.why),edit:str(v.edit)}}
  for(const x of units)if(x.irreversible&&r.consents?.includes(x.id))PG.ok[x.id]=true;
  if(r.plan&&d.plan?.choices?.includes(r.plan))PG.plan=r.plan
 }else pgLoadKept(units)
}
// 暫存只是方便：讀不到、寫不進都照常作答
function pgKeep(){
 if(!PG||PG.bad||PG.ro)return;
 try{localStorage.setItem('plansign-page-'+PG.sha,JSON.stringify({v:2,a:PG.a,veto:PG.veto,ok:PG.ok,plan:PG.plan,wrong:PG.wrong}));PG.kept=true}catch{PG.kept=false}
}
function pgLoadKept(units){
 try{
  const k=JSON.parse(localStorage.getItem('plansign-page-'+PG.sha)||'null'),str=v=>typeof v==='string'?v:'';PG.kept=true;if(!k||k.v!==2)return;
  for(const q of PG.d.questions){const v=k.a?.[q.id];if(v&&(v.c===null||Number.isInteger(v.c)&&v.c>=0&&v.c<pgOpts(q).length))PG.a[q.id]={c:v.c,t:str(v.t),note:str(v.note),edit:typeof v.edit==='string'?v.edit:null,dis:str(v.dis)}}
  for(const x of units){const v=k.veto?.[x.id];if(v&&v.on===true)PG.veto[x.id]={on:true,why:str(v.why),edit:str(v.edit)}}
  for(const x of units)if(x.irreversible&&k.ok?.[x.id]===true)PG.ok[x.id]=true;
  if(PG.d.plan?.choices?.includes(k.plan))PG.plan=k.plan;
  if(k.wrong&&typeof k.wrong.on==='boolean')PG.wrong={on:k.wrong.on,t:str(k.wrong.t)}
 }catch{PG.kept=false}
}
function pgDone(q){const a=PG.a[q.id],o=a.c===null?null:pgOpts(q)[a.c];return !!o&&(!o.needText||!!a.t.trim())}
const pgLeft=()=>PG.d.questions.filter(q=>!pgDone(q));
const pgVetoList=()=>[...(PG.d.decisions||[]).map(x=>({k:'decisions',x})),...PG.todo.map(x=>({k:'todo',x}))].filter(u=>PG.veto[u.x.id]?.on);
const pgVetoBad=()=>pgVetoList().filter(u=>{const v=PG.veto[u.x.id];return !v.why.trim()&&!v.edit.trim()});
// 不能撤回的事：沒否決也不算同意，要逐件按「我明確同意」（0.10 起）
const pgRedUnits=()=>[...(PG.d.decisions||[]).map(x=>({k:'decisions',x})),...PG.todo.map(x=>({k:'todo',x}))].filter(u=>u.x.irreversible&&!PG.veto[u.x.id]?.on);
const pgRedLeft=()=>pgRedUnits().filter(u=>!PG.ok[u.x.id]);
const pgRedOk=()=>pgRedUnits().filter(u=>PG.ok[u.x.id]);
const pgPlanChanged=()=>!!PG.d.plan?.choices&&PG.plan!==PG.d.plan.current;
// 一題的答案怎麼寫進回覆：改過選項文字的標（改過）；「其他」「改」帶上自己寫的字
// 回覆裡的事項名稱：中文 24 字、英文 60 字，超過加 …
const pgCut=t=>{const n=PG_LANG==='en'?60:24;return t.length>n?t.slice(0,n)+'…':t};
function pgAnswer(q){
 const a=PG.a[q.id],o=pgOpts(q)[a.c];if(!o)return '';
 if(o.needText)return o.label+T('：')+pgOne(a.t);
 const e=a.edit===null?'':pgOne(a.edit);
 return e&&e!==pgOne(o.label)?e+T('（改過）'):pgOne(o.label)
}
function pgReply(){
 const d=PG.d,ver=T('版本｜')+(d.version?pgOne(d.version)+'｜':'')+'sha1:'+PG.sha;
 if(PG.wrong.on)return T('理解有誤：')+pgOne(PG.wrong.t)+'\n'+ver;
 const L=[(d.replyHead?pgOne(d.replyHead):T('Plansign 回覆'))+'｜'+pgOne(d.title)+T('｜第 {n} 輪',{n:d.round})],notes=[],groups=new Map();
 for(const q of d.questions){
  const a=PG.a[q.id],o=pgOpts(q)[a.c];if(!o)continue;
  if(q.group){
   if(!groups.has(q.group.id))groups.set(q.group.id,[[q.group.id,q.group.label,q.group.mark].filter(Boolean).map(pgOne).join(' ')]);
   groups.get(q.group.id).push(q.n+(o.needText?' '+o.label+T('：')+pgOne(a.t):' '+o.label))
  }else{
   L.push(q.id+(q.short?' '+(PG_LANG==='en'?pgOne(q.short).replace(/[：:]+/g,'').trim():q.short.replace(/[\s：:]+/g,'')):'')+T('：')+pgAnswer(q));
   if(pgStyle(q)&&a.dis.trim())L.push(T('最不喜歡 {id}：',{id:q.id})+pgOne(a.dis))
  }
  if(a.note.trim())notes.push(T('補充 {id}：',{id:q.id})+pgOne(a.note))
 }
 for(const g of groups.values())L.push(...g);
 L.push(...notes);
 for(const u of pgRedOk()){const name=pgOne(u.x.text);L.push(T('明確同意｜{lab}第{id}件（{name}）不能撤回，照做。',{lab:pgLab(u.k),id:u.x.id,name:pgCut(name)}))}
 for(const u of pgVetoList()){
  const v=PG.veto[u.x.id],name=pgOne(u.x.text),parts=[];
  if(v.why.trim())parts.push(T('原因：')+pgOne(v.why));if(v.edit.trim())parts.push(T('改成：')+pgOne(v.edit));
  L.push(T('否決｜{lab}第{id}件（{name}）不要。',{lab:pgLab(u.k),id:u.x.id,name:pgCut(name)})+(parts.length?T('#sep')+parts.join(T('；')):''))
 }
 if(pgPlanChanged())L.push(T('方案變了：')+pgOne(d.plan.current)+' → '+pgOne(PG.plan));
 L.push(ver);return L.join('\n')
}
function pgStatus(){
 const d=PG.d,n=d.questions.length,left=pgLeft(),x=n-left.length;
 if(PG.ro)return {kind:'done',icon:'check',head:T('這一頁已經答完'),sub:T('內容只能看，不能再改'),go:''};
 if(PG.wrong.on)return {kind:'stop',icon:'alert',head:T('先不答題：等你寫哪裡理解錯'),sub:T('寫好後按最下面的「複製回覆」'),go:''};
 if(!left.length)return {kind:'done',icon:'check',head:T('等你定 {n} 題，已答 {x} 題',{n,x}),sub:T('都答完了，按最下面的「複製回覆」'),go:T('去複製')};
 return {kind:'you',icon:'target',head:T('等你定 {n} 題，已答 {x} 題',{n,x}),sub:T('已答 {x}／共 {n}　下一題：',{n,x})+left[0].id+(left[0].short?' '+left[0].short:''),go:T('下一題未答')}
}
function pgBar(){
 const s=pgStatus();
 return `<div class="frame">`+btn('pgNext',`<span class="nowIc">${ic(s.icon)}</span><span class="nowTx"><b><i>${T('現在')}</i>${esc(s.head)}</b><small>${esc(s.sub)}</small></span>${s.go?`<span class="nowGo">${esc(s.go)}${ic('right')}</span>`:''}`,'nowBar '+s.kind,'',`id="pgBar" aria-label="${esc(s.head)}${T('。')}${esc(s.sub)}"`)+`</div>`
}
function pgFoot(){
 if(PG.ro)return `<div class="frame row"><span class="pgFootNote">${ic('lock')}${T('這一頁已經答完，內容不能再改。')}</span></div>`;
 const left=pgLeft().length,bad=pgVetoBad().length,red=pgRedLeft().length;
 const label=PG.wrong.on?T('複製回覆（理解有誤）'):left?T('複製回覆（還差 {n} 題）',{n:left}):red?T('複製回覆（還差 {n} 件同意）',{n:red}):T('複製回覆');
 return `<div class="frame row">${!PG.wrong.on&&left?btn('pgNext',T('下一題未答#foot')+ic('down'),'outline'):''}${btn('pgCopy',ic('copy')+label,'primary'+(!PG.wrong.on&&(left||bad||red)?' pgWait':''))}</div>`
}
const pgRO=()=>PG.ro||PG.wrong.on;
const pgOpenAttr=(k,def=false)=>(PG.open[k]??def)?' open':'';
function pgArea(kind,k,value,label,ph,ro=pgRO()){
 return `<label class="field"><span class="label">${esc(label)}</span><textarea data-pg="${kind}" data-k="${esc(k)}" placeholder="${esc(ph)}"${ro?' readonly':''}>${esc(value)}</textarea></label>`
}
const pgTabOf=q=>pgStyle(q)?'style':'main',pgTabs=()=>PG.d.questions.some(pgStyle)&&PG.d.questions.some(q=>!pgStyle(q));
function pgCard(q){
 const a=PG.a[q.id],opts=pgOpts(q),blind=pgBlind(),ok=pgDone(q),off=pgRO(),cur=a.c===null?null:opts[a.c],rec=!blind&&q.recommend!==undefined,style=pgStyle(q),show=rec&&PG.d.showReason;
 const o=opts.map((x,i)=>{
  const isRec=rec&&x.label===q.recommend,sel=a.c===i,pic=style&&x.image?`<img class="pgPicImg" src="${esc(x.image.src)}" alt="${esc(x.image.alt)}">`:'';
  return btn('pgOpt',`${pic}<span class="radio"></span><span class="optLabel">${esc(x.label)}${isRec?'<span class="kind">'+T('建議')+'</span>':''}${x.effect?`<small>${esc(x.effect)}</small>`:''}</span>`,'option '+(pic?'pgPic ':'')+(isRec?'rec ':'')+(sel?'sel':''),q.id+'|'+i,`aria-pressed="${sel}"${off?' disabled':''}`)
 }).join('');
 const need=cur?.needText?pgArea('t',q.id,a.t,cur.other?T('你要的做法（要寫才算答完）'):T('改成怎樣（要寫才算答完）'),cur.other?T('寫下你要怎麼做'):T('寫下你要的說法')):'';
 // 自行調整選項文字：選了一般選項才出現；改過的字會取代選項原文寫進回覆
 const edit=cur&&!cur.needText&&!pgSent(PG.d,q)&&!(PG.ro&&a.edit===null)?(a.edit===null?btn('pgEditOpt',ic('edit')+T('調整這個選項的文字'),'text pgEditBtn',q.id,off?'disabled':''):pgArea('edit',q.id,a.edit,T('調整選項文字（改過的字會寫進回覆）'),T('照你要的說法改'))+(off?'':btn('pgEditOff',T('不調整，用原來的選項'),'text pgEditBtn',q.id))):'';
 const dis=style&&cur&&!(PG.ro&&!a.dis)?pgArea('dis',q.id,a.dis,T('這個風格裡，哪裡最不喜歡？（可留空）'),T('例如：字太小、顏色太暗')):'';
 const imgs=q.images?.length?`<div class="pgThumbs">${q.images.map((g,i)=>`<figure>${btn('pgZoom',`<img src="${esc(g.src)}" alt="${esc(g.alt)}">`,'pgThumb',q.id+'|'+i,`aria-label="${T('放大看圖：')}${esc(g.alt)}"`)}${g.caption?`<figcaption>${esc(g.caption)}</figcaption>`:''}</figure>`).join('')}</div>`:'';
 const lead=show?`<p class="pgRec"><b>${T('建議')}</b>${esc(q.recommend)}<b>${T('為什麼')}</b>${esc(q.basis)}</p>${q.wrongIf?`<p class="pgDiff"><b>${T('這個建議什麼情況會錯')}</b>${esc(q.wrongIf)}</p>`:''}`:'';
 const w=q.why||{},whyRows=(rec&&!show?pair(T('建議'),q.recommend)+pair(T('把握'),q.confidence+T('：')+q.basis)+(q.wrongIf?pair(T('可能會錯'),q.wrongIf):''):rec?pair(T('把握'),q.confidence):'')+(w.goal?pair(T('目的'),w.goal):'')+(w.cause?pair(T('原因'),w.cause):'')+(w.change?pair(T('改變'),w.change):'');
 const why=whyRows?`<details class="whyMore" data-pgfold="why-${esc(q.id)}"${pgOpenAttr('why-'+q.id)}><summary><span>${show?T('詳細說明'):rec?T('為什麼這樣建議'):T('這一題的目的和原因')}</span>${rec?badge(T('把握{c}',{c:q.confidence}),q.confidence==='高'||q.confidence==='high'?'done':q.confidence==='低'||q.confidence==='low'?'wait':''):''}${ic('down')}</summary><div class="stack">${whyRows}</div></details>`:'';
 const note=PG.ro&&!a.note?'':`<details data-pgfold="note-${esc(q.id)}"${pgOpenAttr('note-'+q.id,!!a.note)}><summary><span>${ic('edit')} ${T('補充我的要求')}</span>${ic('down')}</summary><div class="stack">${pgArea('note',q.id,a.note,T('補充（可不填）'),T('有別的要求或條件就寫在這裡'))}</div></details>`;
 return `<section class="card pq${ok?' done':''}" id="pq-${esc(q.id)}" aria-labelledby="pqt-${esc(q.id)}"${pgTabs()&&pgTabOf(q)!==PG.tab?' hidden':''}><div class="between"><span class="pqNo"><b>${esc(q.id)}</b>${esc(q.short||'')}</span><span id="pqb-${esc(q.id)}">${badge(ok?T('已答'):T('待回答'),ok?'done':'wait')}</span></div>`+
  `<h2 id="pqt-${esc(q.id)}" tabindex="-1">${esc(q.title)}</h2>${lead}${q.quote?`<blockquote class="pgQuote">${esc(q.quote)}</blockquote>`:''}${q.background?`<p class="pgBg">${esc(q.background)}</p>`:''}${q.difference?`<p class="pgDiff"><b>${T('對你的差別')}</b>${esc(q.difference)}</p>`:''}${imgs}`+
  `<div class="stack choices${style?' pgPics':''}" role="group" aria-label="${esc(T('{id} 的選項',{id:q.id}))}">${o}</div>${need}${edit}${dis}${why}${note}</section>`
}
// AI 決定和要做的事：每件一個否決鍵；按了要寫原因或改成什麼，至少一欄
function pgUnit(x){
 const v=PG.veto[x.id],on=!!v?.on,off=pgRO();
 return `<div class="decisionItem${on?' vetoed':''}" id="pgd-${esc(x.id)}"><h3><span class="pgDecNo">${esc(x.id)}</span>${x.irreversible?'<span class="pgRed">'+T('不能撤回')+'</span>':''}${esc(x.text)}</h3>${x.reason?`<p class="small">${T('原因：')}${esc(x.reason)}</p>`:''}${[['input','用到：'],['output','要交：'],['acceptance','怎樣算完成：']].map(([f,l])=>x[f]?`<p class="small pgUnitMore"><b>${T(l)}</b>${esc(x[f])}</p>`:'').join('')}`+
  (PG.ro&&!on?(x.irreversible&&PG.ok[x.id]?'<p class="small pgOkNote">'+T('你明確同意了這件。')+'</p>':''):`<div class="row wrap">${x.irreversible&&!on?btn('pgOk',PG.ok[x.id]?T('已明確同意（按一下取消）'):T('我明確同意'),'pgChip pgOkBtn'+(PG.ok[x.id]?' sel':''),x.id,`aria-pressed="${!!PG.ok[x.id]}"${off?' disabled':''}`):''}${btn('pgVeto',on?T('取消否決'):T('否決'),'pgChip'+(on?' sel':''),x.id,`aria-pressed="${on}"${off?' disabled':''}`)}${on?'<span class="small pgVetoHint">'+T('原因、改成什麼，至少寫一欄')+'</span>':''}</div>`)+
  (on?pgArea('why',x.id,v.why,T('否決的原因'),T('為什麼不要這樣'))+pgArea('vedit',x.id,v.edit,T('改成什麼'),T('你要改成怎樣')):'')+`</div>`
}
const pgUnitSub=(list,tail)=>{const n=list.filter(x=>PG.veto[x.id]?.on).length,red=list.filter(x=>x.irreversible).length,wait=list.filter(x=>x.irreversible&&!PG.veto[x.id]?.on&&!PG.ok[x.id]).length;return T('{n} 件',{n:list.length})+(red?T('，{r} 件不能撤回',{r:red})+(wait?T('（{w} 件等你明確同意）',{w:wait}):''):'')+(n?T('，你否決了 {v} 件',{v:n}):T(tail))};
function pgFolds(){
 const d=PG.d,out=[],box=(k,title,sub,body,cls='')=>`<details class="card pgFold ${cls}" data-pgfold="${k}"${pgOpenAttr(k)}><summary><h3>${esc(title)}</h3><small>${esc(sub)}</small>${ic('down')}</summary><div class="stack">${body}</div></details>`;
 const five=s=>[['目的','goal'],['原因','cause'],['做法','method'],['原理','principle'],['建議#advice','advice']].filter(p=>s[p[1]]).map(p=>pair(T(p[0]),s[p[1]])).join(''),stb=s=>s.status?badge(T(PG_STATUS[s.status][0]),PG_STATUS[s.status][1]):'';
 if(d.decisions?.length)out.push(box('dec',pgLab('decisions'),pgUnitSub(d.decisions,'，不同意可否決'),d.decisions.map(pgUnit).join(''),d.decisions.some(x=>x.irreversible)?'hasRed':''));
 if(PG.todo.length)out.push(box('todo',pgLab('todo'),pgUnitSub(PG.todo,'，不同意可否決'),PG.todo.map(pgUnit).join(''),PG.todo.some(x=>x.irreversible)?'hasRed':''));
 if(d.steps?.length){const n=d.steps.filter(s=>s.status==='done').length;out.push(box('steps',pgLab('steps'),T('{n} 步',{n:d.steps.length})+(d.steps.some(s=>s.status)?T('，完成 {d} 步',{d:n}):''),d.steps.map((s,i)=>`<details class="pgStep" data-pgfold="step-${i}"${pgOpenAttr('step-'+i)}><summary><span><b>${i+1}</b> ${esc(s.title)}</span>${stb(s)}${ic('down')}</summary><div class="stack">${five(s)}</div></details>`).join('')))}
 if(d.progress?.length){const c=d.progress.findIndex(s=>s.current);out.push(box('progress',T('進度'),(c>=0?T('現在是第 {c} 件，',{c:c+1}):'')+T('共 {n} 件',{n:d.progress.length}),d.progress.map((s,i)=>`<details class="pgStep${s.current?' pgCurrent':''}" data-pgfold="prog-${i}"${pgOpenAttr('prog-'+i)}><summary><span><b>${i+1}</b> ${esc(s.title)}</span>${s.current?badge(T('目前這件'),'now'):''}${stb(s)}${ic('down')}</summary><div class="stack">${five(s)||'<p class="small">'+T('這一件沒有附說明。')+'</p>'}</div></details>`).join('')))}
 if(d.related?.length)out.push(box('related',T('跟這次有關的決定和原話'),T('{n} 件',{n:d.related.length}),d.related.map(r=>`<div class="pgRel">${r.ref?`<span class="pgDecNo">${esc(r.ref)}</span>`:''}<p>${esc(r.text)}</p>${r.quote?`<blockquote class="pgQuote">${esc(r.quote)}</blockquote>`:''}</div>`).join('')));
 return out.join('')
}
// 回覆預覽：送出前列出每題選了什麼，每題可回去改；模型與方案放在旁邊，不用點就看得到
function pgPreview(){
 if(PG.ro||PG.wrong.on)return '';
 const d=PG.d,rows=d.questions.map(q=>{const ok=pgDone(q),a=PG.a[q.id],o=pgOpts(q)[a.c];
  return `<div class="pgRow${ok?'':' miss'}"><span class="pgRowQ"><b>${esc(q.id)}</b>${esc(q.short||'')}</span><span class="pgRowA">${ok?esc(q.group?o.label+(o.needText?T('：')+pgOne(a.t):''):pgAnswer(q)):T('還沒答')}</span>${btn('pgEdit',ok?T('修改'):T('去回答'),'text',q.id,`aria-label="${ok?T('修改'):T('去回答')} ${esc(q.id)}"`)}</div>`}).join('');
 const vetoes=pgVetoList().map(u=>`<div class="pgRow"><span class="pgRowQ"><b>${esc(u.x.id)}</b>${T('否決')}</span><span class="pgRowA">${esc(pgOne(u.x.text))}</span>${btn('pgEditUnit',T('修改'),'text',u.x.id,`aria-label="${T('修改')} ${esc(u.x.id)}"`)}</div>`).join('');
 const p=d.plan,plan=p?`<div class="pgPlan" id="pgPlan"><p><b>${esc(p.label||T('建議的做法'))}</b>${esc(p.suggest)}</p>${p.why?`<p class="small">${esc(p.why)}</p>`:''}${p.choices?`<div class="pgPlanNow"><span class="small">${T('目前方案（可改）')}</span><div class="row wrap">${p.choices.map(c=>btn('pgPlan',esc(c),'pgChip'+(PG.plan===c?' sel':''),c,`aria-pressed="${PG.plan===c}"`)).join('')}</div></div>`:p.current?`<p class="small">${T('目前方案：')}${esc(p.current)}</p>`:''}</div>`:'';
 const oks=pgRedOk().map(u=>`<div class="pgRow"><span class="pgRowQ"><b>${esc(u.x.id)}</b>${T('明確同意')}</span><span class="pgRowA">${esc(pgOne(u.x.text))}</span>${btn('pgEditUnit',T('修改'),'text',u.x.id,`aria-label="${T('修改')} ${esc(u.x.id)}"`)}</div>`).join(''),redN=pgRedLeft().length;
 const units=(d.decisions?.length||0)+PG.todo.length,hint=units?`<p class="small pgUnitHint">${T('另有 {u} 件已決定或要做的事，沒否決就是照做',{u:units})}${redN?T('；其中 {r} 件不能撤回，要你逐件明確同意',{r:redN}):''}${T('。')}${btn('pgSee',T('去看'),'text')}</p>`:'';
 return `<section class="card pgPrev" id="pgPrev" aria-label="${T('回覆預覽')}"><div class="between"><h2>${T('回覆預覽')}</h2>${badge(pgLeft().length?T('還差 {n} 題',{n:pgLeft().length}):redN?T('還差 {n} 件同意',{n:redN}):T('可以複製了'),pgLeft().length||redN?'wait':'done')}</div><div class="pgRows">${rows}${oks}${vetoes}</div>${hint}${plan}</section>`
}
function pgOutBox(){
 if(!PG.out)return '';
 const lines=PG.out.split('\n').length;
 return `<section class="card pgOut" id="pgOut" aria-live="polite"><div class="${PG.copied===false?'caution':'ok'}"><b>${PG.copied===null?T('正在複製…'):PG.copied?T('已複製回覆。'):T('這裡不能自動複製。')}</b><p>${PG.copied===false?T('請按「全選文字」，再長按文字選「複製」，回到對話貼上。'):T('回到對話貼上、送出，就完成了。')}</p></div><textarea id="pgOutText" readonly rows="${Math.min(18,lines+3)}" aria-label="${T('要貼回對話的回覆')}">${esc(PG.out)}</textarea>${btn('pgSelect',ic('copy')+T('全選文字'),'outline')}</section>`
}
function pgResultBox(){
 const r=PG.d.result;if(!r)return '';
 return `<section class="card pgResult" id="pgResult"><div class="between"><h2>${r.wrong?T('這一頁回報了「理解有誤」'):T('這一頁已經答完')}</h2>${badge(T('唯讀'),'done')}</div>${r.at?`<p class="small">${esc(r.at)}</p>`:''}${r.next?`<div class="note"><b>${T('下一步')}</b><p>${esc(r.next)}</p></div>`:''}<h3>${T('你當時選的')}</h3><pre class="pgPre">${esc(pgReply())}</pre>${r.done?.length?`<h3>${T('因此做了什麼')}</h3><ul class="pgList" id="pgDid">${r.done.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''}</section>`
}
function pgTabBar(){
 if(!pgTabs())return '';
 const n=t=>PG.d.questions.filter(q=>pgTabOf(q)===t),lab=t=>(t==='main'?T('本輪確認'):T('風格試選'))+' '+n(t).filter(pgDone).length+T('／')+n(t).length;
 return `<div class="pgTabs" role="tablist" aria-label="${T('題目分頁')}">${['main','style'].map(t=>btn('pgTab',lab(t),'pgTabBtn'+(PG.tab===t?' sel':''),t,`role="tab" aria-selected="${PG.tab===t}"`)).join('')}</div>`
}
function pgRender(){
 document.body.dataset.view='page';
 const exit=PG.embedded?'':btn('pgExit',ic('back')+T(window.PG_LITE?'換一頁':'回到任務'),'','',`aria-label="${T(window.PG_LITE?'換一頁':'回到任務')}"`),helpBtn=btn('pgHelp',ic('guide'),'icon','',`aria-label="${T('這一頁怎麼用')}"`);
 if(PG.bad){
  document.title=T('Plansign · 頁面資料有問題');
  $('tools').innerHTML=exit;$('intro').innerHTML='';$('track').innerHTML='';$('foot').innerHTML='';
  $('main').innerHTML=`<section class="card pgBad" role="alert"><h2>${T('這一頁的資料有問題，沒辦法作答')}</h2><p>${T('請把這個畫面截圖，交給出這一頁的人。')}</p><ol class="pgList">${PG.bad.slice(0,20).map(e=>`<li>${esc(e)}</li>`).join('')}</ol>${PG.bad.length>20?`<p class="small">${T('還有 {n} 個問題沒列出。',{n:PG.bad.length-20})}</p>`:''}</section>`;
  return
 }
 const d=PG.d;
 document.title=d.title+T(' · 第 {n} 輪 · Plansign',{n:d.round});
 $('tools').innerHTML=`<span id="save" class="${PG.ro||PG.kept?'':'bad'}" title="${T('暫存只在這台裝置')}">${ic(PG.ro?'lock':PG.kept?'check':'alert')}${PG.ro?T('唯讀'):PG.kept?T('已暫存'):T('不暫存')}</span>`+helpBtn+exit;
 $('intro').innerHTML=`<div class="pgHead"><h1>${esc(d.title)}</h1>${badge(T(PG_KINDS[d.kind]),'now')}${badge(T('第 {n} 輪',{n:d.round}))}${d.version?`<span class="badge pgVer">${esc(d.version)}</span>`:''}</div>`;
 $('track').innerHTML=pgBar();
 const outcome=d.outcome?.text?`<section class="card pgOutcome"><h2>${ic('check')}${T('成果')}</h2><p class="pgSay">${esc(d.outcome.text)}</p>${d.outcome.items?.length?`<ul class="pgList">${d.outcome.items.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''}</section>`:'';
 const it=d.intent,intent=it?.text?`<section class="card pgIntent" id="pgIntent"><div class="between"><h2>${T('我理解你要的是')}</h2>${PG.ro||PG.wrong.on?'':btn('pgWrong',ic('edit')+T('理解有誤#btn'),'text')}</div><p class="pgSay">${esc(it.text)}</p>${it.because?`<p class="pgBg">${T('因為：')}${esc(it.because)}</p>`:''}`+
  (PG.wrong.on?`<div class="warning pgWrongBox"><b>${ic('alert')}${T('你說這段理解有誤')}</b><p>${PG.ro?T('當時寫的是：'):T('先不用答題。寫下哪裡不對，再按最下面的「複製回覆」貼回對話。')}</p>${pgArea('wrong','',PG.wrong.t,T('哪裡理解錯了？正確的是什麼？'),T('例如：我要的不是改短，是改成兩頁'),PG.ro)}${PG.ro?'':btn('pgWrongOff',T('理解沒錯，回去答題'),'outline')}</div>`:'')+`</section>`:'';
 const blindNote=pgBlind()?`<div class="note pgBlindNote">${ic('lock')}${T('這是盲測：每個選項都不加提示，照你自己的感覺選。')}</div>`:'';
 const qs=`<div id="pgTabSlot">${pgTabBar()}</div><div class="pgQs${PG.wrong.on&&!PG.ro?' off':''}" id="pgQs">${d.questions.map(pgCard).join('')}</div>`;
 // 題目在前；已答版把作答區收起來，最上面只留結果
 const body=PG.ro?`<details class="card pgFold" data-pgfold="roqs"${pgOpenAttr('roqs')}><summary><h3>${T('當時的題目和答案')}</h3><small>${T('{n} 題，點開看',{n:d.questions.length})}</small>${ic('down')}</summary><div class="stack">${blindNote}${qs}</div></details>`:blindNote+qs;
 $('main').innerHTML=`<div class="pgMain">${pgResultBox()}${outcome}${intent}${body}${pgFolds()}<div id="pgPrevSlot">${pgPreview()}</div><div id="pgOutSlot">${pgOutBox()}</div><p class="small row top offline">${ic('lock')}${T('這一頁不會傳送資料。答案要靠你複製回覆、貼回對話。')}</p></div>`;
 $('foot').innerHTML=pgFoot()
}
// 只更新變動的地方，不整頁重畫：題目再多也不會跳動或掉字
function pgTouch(){
 if(PG.out){PG.out='';PG.copied=null;const s=$('pgOutSlot');if(s)s.innerHTML=''}
 $('track').innerHTML=pgBar();$('foot').innerHTML=pgFoot();$('pgPrevSlot').innerHTML=pgPreview();
 const tabs=$('pgTabSlot');if(tabs&&pgTabs())tabs.innerHTML=pgTabBar();
 pgKeep();
 const sv=$('save');if(sv&&!PG.kept){sv.className='bad';sv.innerHTML=ic('alert')+T('不暫存')}
}
function pgMark(q){const ok=pgDone(q),b=$('pqb-'+q.id);if(b)b.innerHTML=badge(ok?T('已答'):T('待回答'),ok?'done':'wait');$('pq-'+q.id)?.classList.toggle('done',ok)}
function pgShowTab(t){
 if(!pgTabs()||PG.tab===t)return;
 PG.tab=t;for(const q of PG.d.questions){const el=$('pq-'+q.id);if(el)el.hidden=pgTabOf(q)!==t}
 $('pgTabSlot').innerHTML=pgTabBar()
}
function pgGo(id){
 const q=PG.d.questions.find(q=>q.id===id);if(!q)return;
 pgShowTab(pgTabOf(q));
 const el=$('pq-'+id);if(!el)return;
 el.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 $('pqt-'+id)?.focus({preventScroll:true})
}
function pgOpenFold(k){PG.open[k]=true;const f=document.querySelector(`[data-pgfold="${k}"]`);if(f)f.open=true;return f}
function pgNext(){
 if(PG.ro)return;
 if(PG.wrong.on){const t=document.querySelector('[data-pg=wrong]');t?.scrollIntoView({block:'center'});t?.focus({preventScroll:true});return}
 const left=pgLeft();
 if(!left.length){const b=$('foot').querySelector('[data-a=pgCopy]');b?.focus();return toast(T('都答完了，按「複製回覆」。'))}
 const line=($('track').getBoundingClientRect().bottom||0)+60; // 已經貼在現況列下面的那一題算「現在這題」，往下找
 const here=left.filter(q=>!pgTabs()||pgTabOf(q)===PG.tab);
 const t=here.find(q=>$('pq-'+q.id).getBoundingClientRect().top>line)||left.find(q=>!here.includes(q))||left[0];
 pgGo(t.id)
}
function pgCopy(){
 if(PG.ro)return;
 if(PG.wrong.on){
  if(!PG.wrong.t.trim()){const t=document.querySelector('[data-pg=wrong]');t?.focus();throw Error(T('請先寫下哪裡理解錯了。'))}
 }else{
  const left=pgLeft();
  if(left.length){pgGo(left[0].id);throw Error(T('還有 {n} 題沒答，先帶你到 {id}。',{n:left.length,id:left[0].id}))}
  const red=pgRedLeft();
  if(red.length){const u=red[0];pgOpenFold(u.k==='decisions'?'dec':'todo');$('pgd-'+u.x.id)?.scrollIntoView({block:'center'});$('pgd-'+u.x.id)?.querySelector('[data-a=pgOk]')?.focus({preventScroll:true});throw Error(T('{id} 不能撤回：要按「我明確同意」，或按「否決」。還有 {n} 件。',{id:u.x.id,n:red.length}))}
  const bad=pgVetoBad();
  if(bad.length){const u=bad[0];pgOpenFold(u.k==='decisions'?'dec':'todo');$('pgd-'+u.x.id)?.scrollIntoView({block:'center'});$('pgd-'+u.x.id)?.querySelector('textarea')?.focus({preventScroll:true});throw Error(T('{id} 按了否決，要寫原因或改成什麼，至少一欄。',{id:u.x.id}))}
 }
 const text=pgReply();PG.out=text;PG.copied=null;
 const show=ok=>{
  if(PG?.out!==text)return;
  PG.copied=ok;$('pgOutSlot').innerHTML=pgOutBox();$('pgOut').scrollIntoView({block:'center'});
  if(ok)toast(T('已複製回覆，回到對話貼上。'));else{const o=$('pgOutText');o.focus();o.select()}
 };
 $('pgOutSlot').innerHTML=pgOutBox();
 try{navigator.clipboard.writeText(text).then(()=>show(true),()=>show(false))}catch{show(false)}
}
function pgRedraw(q,focus){
 const el=$('pq-'+q.id),y=el.getBoundingClientRect().top;el.outerHTML=pgCard(q);
 const now=$('pq-'+q.id);window.scrollBy(0,now.getBoundingClientRect().top-y);pgTouch();
 now.querySelector(focus)?.focus({preventScroll:true})
}
function pgAct(a,k,b){
 if(a==='pgOpen')return modal('確認頁模式',`<div class="note">一頁多題、一次答完。答完按「複製回覆」，把文字貼回對話。這裡的答案不會寫進任務進度。</div>${btn('pgSample',ic('list')+'看 6 題範例','soft full')}<label class="field"><span class="label">或貼上頁面資料</span><textarea id="pgRaw" placeholder="貼上出頁的人給你的頁面資料（JSON）"></textarea></label>`,btn('close','取消','outline')+btn('pgLoad','開啟這一頁','primary'));
 if(a==='pgSample'||a==='pgLoad'){
  const raw=a==='pgSample'?PG_SAMPLE:val('pgRaw');need(raw,'請先貼上頁面資料。');
  pgStart(raw,false);if($('dlg').open)$('dlg').close();window.scrollTo(0,0);return pgRender()
 }
 if(!PG)return;
 if(a==='pgExit'){if(PG.embedded)return;PG=null;delete document.body.dataset.view;document.title=PG_TITLE0;window.scrollTo(0,0);return render()}
 if(a==='pgHelp')return modal(T('這一頁怎麼用'),`<ol class="pgList">${['最上面那一列寫現在等你定幾題、答了幾題。按它會帶你到下一題還沒答的。','每題點一個選項。都不合適就選「其他」，寫下你要的做法。','覺得上面那段「我理解你要的是」不對，按「理解有誤」，寫哪裡不對，不用答題。','答完看最下面的「回覆預覽」，要改就按那一題的「修改」。','按「複製回覆」，回到對話貼上、送出，就完成了。'].map(t=>'<li>'+T(t)+'</li>').join('')}</ol><div class="note">${T('這一頁不會傳送資料。沒貼回對話，對方就收不到你的答案。')}</div>`,btn('close',T('知道了'),'primary'));
 if(PG.bad)return;
 if(a==='pgNext')return pgNext();
 if(a==='pgCopy')return pgCopy();
 if(a==='pgSelect'){const o=$('pgOutText');o.focus();o.select();o.setSelectionRange(0,o.value.length);return}
 if(a==='pgZoom'){const [id,i]=k.split('|'),g=PG.d.questions.find(q=>q.id===id)?.images?.[+i];if(g)modal(g.caption||T('附圖'),`<img class="pgBig" src="${esc(g.src)}" alt="${esc(g.alt)}"><p class="small">${esc(g.alt)}</p>`,btn('close',T('關閉'),'primary'));return}
 if(a==='pgTab'){pgShowTab(k);$('pgTabSlot').querySelector(`[data-k="${k}"]`)?.focus({preventScroll:true});return}
 if(a==='pgEdit'){if(PG.ro)pgOpenFold('roqs');return pgGo(k)}
 if(a==='pgSee'||a==='pgEditUnit'){
  const isDec=a==='pgSee'?!!PG.d.decisions?.length:(PG.d.decisions||[]).some(x=>x.id===k),f=pgOpenFold(isDec?'dec':'todo'),t=a==='pgSee'?f:$('pgd-'+k);
  t?.scrollIntoView({block:'start'});(a==='pgSee'?f?.querySelector('summary'):t?.querySelector('textarea')||t?.querySelector('[data-a=pgOk]'))?.focus({preventScroll:true});return
 }
 if(PG.ro)return;
 if(a==='pgWrong'||a==='pgWrongOff'){
  PG.wrong.on=a==='pgWrong';PG.out='';PG.copied=null;pgKeep();pgRender();
  if(PG.wrong.on){const t=document.querySelector('[data-pg=wrong]');t?.focus()}else $('pgIntent')?.querySelector('[data-a=pgWrong]')?.focus();
  return
 }
 if(PG.wrong.on)return;
 if(a==='pgOpt'){
  const [id,i]=k.split('|'),q=PG.d.questions.find(q=>q.id===id);if(!q||!pgOpts(q)[+i])return;
  if(PG.a[id].c!==+i)PG.a[id].edit=null; // 換選項，先前調整的字不沿用
  PG.a[id].c=+i;
  return pgRedraw(q,pgOpts(q)[+i].needText?'[data-pg=t]':`[data-a=pgOpt][data-k="${CSS.escape(k)}"]`)
 }
 if(a==='pgEditOpt'||a==='pgEditOff'){
  const q=PG.d.questions.find(q=>q.id===k),o=q&&pgOpts(q)[PG.a[k].c];if(!o||o.needText)return;
  PG.a[k].edit=a==='pgEditOpt'?o.label:null;
  return pgRedraw(q,a==='pgEditOpt'?'[data-pg=edit]':'[data-a=pgEditOpt]')
 }
 if(a==='pgVeto'){
  const x=[...(PG.d.decisions||[]),...PG.todo].find(x=>x.id===k);if(!x)return;
  if(PG.veto[k]?.on)delete PG.veto[k];else{PG.veto[k]={on:true,why:'',edit:''};delete PG.ok[k]}
  const isDec=(PG.d.decisions||[]).includes(x);
  $('pgd-'+k).outerHTML=pgUnit(x);pgTouch();
  const sm=document.querySelector(`[data-pgfold=${isDec?'dec':'todo'}]>summary small`);if(sm)sm.textContent=pgUnitSub(isDec?PG.d.decisions:PG.todo,'，不同意可否決');
  (PG.veto[k]?$('pgd-'+k).querySelector('textarea'):$('pgd-'+k).querySelector('[data-a=pgVeto]'))?.focus({preventScroll:true});return
 }
 if(a==='pgOk'){
  const x=[...(PG.d.decisions||[]),...PG.todo].find(x=>x.id===k);if(!x||!x.irreversible||PG.veto[k]?.on)return;
  if(PG.ok[k])delete PG.ok[k];else PG.ok[k]=true;
  const isDec=(PG.d.decisions||[]).includes(x);
  $('pgd-'+k).outerHTML=pgUnit(x);pgTouch();
  const sm=document.querySelector(`[data-pgfold=${isDec?'dec':'todo'}]>summary small`);if(sm)sm.textContent=pgUnitSub(isDec?PG.d.decisions:PG.todo,'，不同意可否決');
  $('pgd-'+k).querySelector('[data-a=pgOk]')?.focus({preventScroll:true});return
 }
 if(a==='pgPlan'){
  if(!PG.d.plan?.choices?.includes(k))return;
  PG.plan=k;pgTouch();$('pgPlan')?.querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus({preventScroll:true})
 }
}
document.addEventListener('input',e=>{
 const t=e.target,kind=t?.dataset?.pg;if(!kind||!PG||PG.bad||PG.ro)return;
 const k=t.dataset.k;
 if(kind==='wrong')PG.wrong.t=t.value;
 else if(kind==='why'||kind==='vedit'){if(PG.veto[k])PG.veto[k][kind==='why'?'why':'edit']=t.value}
 else if(PG.a[k]){PG.a[k][kind]=t.value;if(kind==='t')pgMark(PG.d.questions.find(q=>q.id===k))}
 // 打字時只更新數字和預覽，不重畫正在打字的那一塊
 if(PG.out){PG.out='';PG.copied=null;const s=$('pgOutSlot');if(s)s.innerHTML=''}
 $('track').innerHTML=pgBar();$('foot').innerHTML=pgFoot();
 const keep=document.activeElement,inPrev=keep&&$('pgPrevSlot')?.contains(keep);if(!inPrev)$('pgPrevSlot').innerHTML=pgPreview();
 pgKeep()
});
document.addEventListener('toggle',e=>{const k=e.target?.dataset?.pgfold;if(k&&PG&&!PG.bad)PG.open[k]=e.target.open},true);
