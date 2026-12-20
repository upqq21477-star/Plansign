// ===== 0.10 精簡確認頁（只有確認頁模式）=====
// 共用工具和樣式在建置時從 base/Plansign_v0.6.html 取出（build_lite.py），這裡只放開頁和按鍵分流。
window.PG_LITE=true;
const PG_SAMPLE_EN=<<SAMPLE_EN>>;
function render(){if(PG)return pgRender();pgLanding()}
// 沒帶頁面資料：開頁畫面（看範例或貼上資料）
function pgLanding(){
 PG_LANG=/^zh/i.test(navigator.language||'')?'zh':'en';document.documentElement.lang=PG_LANG==='en'?'en':'zh-Hant';
 delete document.body.dataset.view;document.title=T('Plansign · 確認頁');
 $('tools').innerHTML='';$('track').innerHTML='';$('foot').innerHTML='';
 $('intro').innerHTML=`<div class="pgHead"><h1>${T('確認頁')}</h1></div>`;
 $('main').innerHTML=`<section class="card stack"><p>${T('一頁多題、一次答完。答完按「複製回覆」，把文字貼回對話。')}</p>${btn('pgSample',ic('list')+T('看範例'),'soft full')}<label class="field"><span class="label">${T('或貼上頁面資料')}</span><textarea id="pgRaw" placeholder="${esc(T('貼上出頁的人給你的頁面資料（JSON）'))}"></textarea></label>${btn('pgLoad',T('開啟這一頁'),'primary full')}<p class="small row top offline">${ic('lock')}${T('這一頁不會傳送資料。答案要靠你複製回覆、貼回對話。')}</p></section>`
}
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('button[data-a]');if(!b)return;
 $('err').hidden=true;
 try{
  const a=b.dataset.a;
  if(a==='close')return close();
  if(a==='pgSample'){pgStart(PG_LANG==='en'?PG_SAMPLE_EN:PG_SAMPLE,false);window.scrollTo(0,0);return pgRender()}
  pgAct(a,b.dataset.k,b)
 }catch(err){fail(err.message||T('操作無法完成。'))}
});
function boot(){
 const raw=($('pagedata')?.textContent||'').trim();
 if(raw){pgStart(raw,true);pgRender();return}
 if(pgHashData()){pgFromHash();return}
 render()
}
boot();
