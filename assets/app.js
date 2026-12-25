(()=>{'use strict';
const C=window.CONFIG,UNITS=window.UNITS,QS=window.QUESTIONS,PS=window.PASSAGES,PLAN=window.PLAN,AU=window.AUTHORS,TX=window.TEXTS;
const CARDS=window.CARDS.map((c,i)=>({id:'c'+String(i+1).padStart(3,'0'),u:c[0],f:c[1],b:c[2]}));
const QMAP=Object.fromEntries(QS.map(q=>[q.id,q])),UMAP=Object.fromEntries(UNITS.map(u=>[u.id,u]));
const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='kw116-v1',WD='日一二三四五六';
/* ---------- 日期 ---------- */
const fmt=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const parse=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const today=()=>fmt(new Date());
const addDays=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return fmt(d)};
const diff=(a,b)=>Math.round((parse(a)-parse(b))/864e5);
const md=s=>{const d=parse(s);return (d.getMonth()+1)+'/'+d.getDate()};
/* ---------- 狀態 ---------- */
const rid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
const def=()=>({profile:{sid:rid(),cls:'',seat:'',name:'',ver:'',code:''},hist:{},wrong:{},cards:{},tasks:{},act:{},lore:{},past:{},queue:[]});
let S=(()=>{try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.profile)return Object.assign(def(),s)}catch(e){}return def()})();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('show'),1800)};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* ---------- 題目挑選 ---------- */
const pool=us=>(!us||us==='all')?QS.slice():QS.filter(q=>us.split(',').includes(q.u));
// 優先出「沒做過、做得少、上次答錯」的題
const pick=(arr,n)=>shuffle(arr).sort((a,b)=>score(a)-score(b)).slice(0,n);
const score=q=>{const h=S.hist[q.id];return h?h.n+(h.c/h.n>.99?2:0):-1};
const dueWrong=()=>Object.keys(S.wrong).filter(id=>QMAP[id]&&S.wrong[id].due<=today()).map(id=>QMAP[id]);
const studiedUnits=()=>{const t=today(),s=new Set();PLAN.days.forEach(d=>{if(d.d<=t&&d.u!=='all')d.u.split(',').forEach(u=>s.add(u))});return [...s]};
function dailyList(){
  const n=C.DAILY_COUNT,day=dayOf(today()),used=new Set(),out=[];
  const put=(arr,k)=>{for(const q of arr){if(out.length>=n||k<=0)break;if(!used.has(q.id)){used.add(q.id);out.push(q);k--}}};
  put(shuffle(dueWrong()),3);
  put(pick(pool('u11'),4),2);put(pick(pool('u12'),4),2); // 會考六成是閱讀:每天至少 2 題文言、2 題白話
  if(day&&day.u!=='all')put(pick(pool(day.u),6),3);
  const su=studiedUnits();if(su.length)put(pick(pool(su.join(',')),n),n);
  put(pick(QS,n),n);return shuffle(out);
}
const unitStat=u=>{let n=0,c=0;QS.forEach(q=>{if(q.u===u&&S.hist[q.id]){n+=S.hist[q.id].n;c+=S.hist[q.id].c}});return{n,c,r:n?Math.round(c/n*100):null}};
const weakUnits=()=>UNITS.map(u=>({u,s:unitStat(u.id)})).filter(x=>x.s.n>=3).sort((a,b)=>a.s.r-b.s.r);
/* ---------- 記錄與同步 ---------- */
function record(q,ok,pickIdx,ms,sess){
  const t=today(),h=S.hist[q.id]||(S.hist[q.id]={n:0,c:0});h.n++;if(ok)h.c++;h.last=t;
  if(!ok)S.wrong[q.id]={streak:0,due:addDays(t,1),add:(S.wrong[q.id]&&S.wrong[q.id].add)||t};
  else if(S.wrong[q.id]){const w=S.wrong[q.id];w.streak++;if(w.streak>=2)delete S.wrong[q.id];else w.due=addDays(t,3)}
  S.act[t]=(S.act[t]||0)+1;
  const p=S.profile;
  S.queue.push({t:new Date().toISOString(),sid:p.sid,c:p.cls,s:p.seat,n:p.name,v:p.ver,m:sess.mode,u:q.u,q:q.id,ok:ok?1:0,p:pickIdx,ms:ms,ss:sess.sid});
  if(S.queue.length>3000)S.queue.splice(0,S.queue.length-3000);
  save();
}
let syncing=false;
async function flush(manual){
  if(!C.API_URL){if(manual)toast('老師尚未設定後台網址');return}
  if(syncing||!S.queue.length){if(manual&&!S.queue.length)toast('已全部同步');return}
  syncing=true;
  try{
    while(S.queue.length){
      const batch=S.queue.slice(0,150);
      const r=await fetch(C.API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'submit',code:S.profile.code,records:batch})});
      const j=await r.json();if(!j.ok)throw new Error(j.error||'fail');
      S.queue.splice(0,batch.length);save();
    }
    if(manual)toast('同步完成');
  }catch(e){if(manual)toast('同步失敗:'+(e.message==='bad code'?'班級代碼不正確':'稍後會自動重試'))}
  syncing=false;if(location.hash==='#/me')render();
}
window.addEventListener('online',()=>flush());
/* ---------- 日程與任務 ---------- */
const dayOf=d=>PLAN.days.find(x=>x.d===d)||null;
const unitName=u=>u==='all'?'綜合':u.split(',').map(x=>UMAP[x]?UMAP[x].name:x).join('、');
function tasksOf(day){
  const u=day.u,first=day.d===PLAN.start,T=[];
  const w=weakUnits()[0],ru=u==='all'||u.includes(',')?(w?w.u.id:'u01'):u;
  const A={
    profile:['profile','填寫個人資料(班級、座號)','#/me'],
    read:['read','讀重點:'+UMAP[ru].name,'#/unit/'+ru],
    unit:['unit','單元練習 10 題:'+(u==='all'?UMAP[ru].name:unitName(u)),'go:unit:'+(u==='all'?ru:u)],
    daily:['daily','每日複習 '+C.DAILY_COUNT+' 題','go:daily'],
    wrong:['wrong','錯題複習(目前 '+Object.keys(S.wrong).length+' 題)','go:wrong'],
    cards:['cards','圖卡 20 張','#/cards'],
    test:['test','週測 '+C.WEEKLY_COUNT+' 題:'+unitName(u),'go:test:'+u],
    mock:['mock',first?'診斷測驗 20 題(綜合)':'全真模擬 '+C.MOCK_COUNT+' 題/'+C.MOCK_MINUTES+' 分鐘',first?'go:diag':'go:mock'],
    past:['past','做歷屆試題'+(/(\d{3})\s*年/.test(day.t)?':'+RegExp.$1+' 年整份(站內作答)':''),'#/past'+(/(\d{3})\s*年/.test(day.t)?'/y'+RegExp.$1:'')],
    lore:['lore','文言圖鑑:'+(day.tx||[]).map(id=>(TX.find(t=>t.id===id)||{}).t).join('、'),'#/text/'+((day.tx||[])[0]||'')],
    write:['write','寫作練習一篇(50 分鐘,請交給老師批改)',null]
  };
  const k=day.k;
  if(k==='learn')T.push(A.read,A.unit,A.daily);
  else if(k==='lore')T.push(A.lore,A.unit,A.daily);
  else if(k==='past')T.push(A.past,A.wrong,A.daily);
  else if(k==='mock'){if(first)T.push(A.profile);T.push(A.mock);if(!first)T.push(A.wrong)}
  else if(k==='light'){T.push(A.daily,A.cards);if(day.t.includes('圖鑑'))T.push(['lore','逛文言圖鑑','#/lore'])}
  else if(k==='test')T.push(A.test,A.wrong);
  else if(k==='review'){T.push(A.wrong,A.cards);if(day.t.includes('寫作'))T.push(A.write)}
  return T;
}
const isDone=(d,k)=>!!(S.tasks[d]&&S.tasks[d][k]);
const setDone=(d,k,v)=>{(S.tasks[d]||(S.tasks[d]={}))[k]=v?1:0;save()};
const dayDone=day=>tasksOf(day).every(t=>isDone(day.d,t[0]));
const streak=()=>{let n=0,d=today();if(!S.act[d])d=addDays(d,-1);while(S.act[d]){n++;d=addDays(d,-1)}return n};
/* ---------- 版面小工具 ---------- */
const top=(title,sub,back)=>`<div class="top">${back?`<button class="back" data-act="back">‹ 返回</button>`:`<div class="seal">文</div>`}<div><h1>${esc(title)}</h1>${sub?`<small>${esc(sub)}</small>`:''}</div></div>`;
function dayCard(day,isToday){
  const ts=tasksOf(day),d=parse(day.d);
  return `<div class="card"><div class="row"><div class="grow"><span class="pill red">${esc(day.ph)}</span> <span class="pill">${md(day.d)}(${WD[d.getDay()]})</span>
  <h2 style="margin-top:6px">${esc(day.t)}</h2><div class="muted">${esc(day.th)}</div></div>${dayDone(day)?'<span class="pill green">已完成</span>':''}</div>
  <div style="margin-top:8px">${ts.map(t=>{const on=isDone(day.d,t[0]);
    const link=!t[2]?'':t[2].startsWith('go:')?`<button class="btn" data-act="go" data-go="${esc(t[2].slice(3))}" data-day="${day.d}" data-key="${t[0]}">開始</button>`
      :`<a class="btn" href="${esc(t[2])}" ${t[2].startsWith('http')?'target="_blank" rel="noopener"':''} data-act="mark" data-day="${day.d}" data-key="${t[0]}">前往</a>`;
    return `<div class="task ${on?'done':''}"><button class="chk ${on?'on':''}" data-act="chk" data-day="${day.d}" data-key="${t[0]}" aria-label="完成">${on?'✓':''}</button><div class="grow">${esc(t[1])}</div>${link}</div>`}).join('')}</div></div>`;
}
/* ---------- 頁面:今日 ---------- */
function vHome(){
  const t=today(),left=diff(C.EXAM_DATE,t),day=dayOf(t);
  let tot=0,cor=0;Object.values(S.hist).forEach(h=>{tot+=h.n;cor+=h.c});
  const done=PLAN.days.filter(d=>d.d<=t&&dayDone(d)).length,passed=PLAN.days.filter(d=>d.d<=t).length;
  let body;
  if(day)body=dayCard(day,true);
  else if(t<PLAN.start)body=`<div class="card">日程將於 ${md(PLAN.start)} 開始。可以先到「練習」暖身。</div>`;
  else body=`<div class="card"><h2>考前一週:穩住節奏</h2><p class="muted">不再學新東西。每天做每日複習、清錯題,作息比照考試時段。</p>
    <button class="btn pri block" data-act="go" data-go="daily">每日複習</button></div>`;
  return top(C.TITLE,S.profile.name?`${S.profile.cls} ${S.profile.seat}號 ${S.profile.name}`:'尚未填寫個人資料 → 到「我的」設定')+
  `<div class="card hero"><div class="row"><div class="grow"><div class="muted">距離 116 年會考</div><div class="num">${left>=0?left:0}<span style="font-size:1rem"> 天</span></div></div>
   <div class="center"><div style="font-size:1.6rem">🔥</div><div><b>${streak()}</b> 天連續</div></div></div></div>
  ${body}
  <a class="card examcard" href="#/exam"><span>🔥</span><div class="grow"><b>會考常考排行</b><div class="muted">13 年統計:哪種題最多、哪種題大家最常錯</div></div><span class="chev">›</span></a>
  <div class="card grid3"><div class="stat"><b>${tot}</b><span>累計作答</span></div><div class="stat"><b>${tot?Math.round(cor/tot*100)+'%':'–'}</b><span>正確率</span></div><div class="stat"><b>${Object.keys(S.wrong).length}</b><span>錯題待清</span></div></div>
  <div class="card"><div class="row"><div class="grow">日程完成度</div><div class="muted">${done}/${passed} 天</div></div><div class="bar" style="margin-top:6px"><i style="width:${passed?done/passed*100:0}%"></i></div></div>
  <div class="grid2"><a class="btn" href="#/lore">🎴 文言圖鑑</a><a class="btn" href="#/maps">🧠 國學圖解</a></div>`;
}
/* ---------- 頁面:日程 ---------- */
function vPlan(){
  const t=today(),ws={};PLAN.days.forEach(d=>(ws[d.w]||(ws[d.w]=[])).push(d));
  return top('複習日程',`${md(PLAN.start)} – ${md(PLAN.days[PLAN.days.length-1].d)}・共 ${PLAN.days.length} 天`)+
  Object.keys(ws).map(k=>{const ds=ws[k],cur=ds.some(d=>d.d===t),n=ds.filter(dayDone).length;
   return `<details class="card week" ${cur?'open':''}><summary><div class="grow"><span class="pill ${cur?'red':''}">${k==='0'?'暖身':'第 '+k+' 週'}</span> <span class="muted">${md(ds[0].d)}–${md(ds[ds.length-1].d)}</span><h3>${esc(ds[0].th)}</h3><div class="muted">${esc(ds[0].ph)}</div></div><span class="muted">${n}/${ds.length}</span></summary>
   <div style="margin-top:8px">${ds.map(d=>`<a class="day ${d.d===t?'today':''}" href="#/day/${d.d}"><span class="dt">${md(d.d)}<br>週${WD[parse(d.d).getDay()]}</span><span class="grow">${esc(d.t)}</span><span class="dot ${dayDone(d)?'on':''}"></span></a>`).join('')}</div></details>`}).join('');
}
function vDay(d){const day=dayOf(d);return top('當日任務','',true)+(day?dayCard(day):'<div class="card">找不到這一天。</div>')}
/* ---------- 頁面:學習 ---------- */
const seg=on=>`<div class="seg"><a href="#/learn" class="${on==='u'?'on':''}">單元重點</a><a href="#/maps" class="${on==='m'?'on':''}">圖解</a><a href="#/lore" class="${on==='a'?'on':''}">作者圖鑑</a><a href="#/texts" class="${on==='t'?'on':''}">各課重點</a></div>`;
function vLearn(){
  return top('學習','先讀重點,再看圖解,最後練習')+seg('u')+`<div class="card">${UNITS.map(u=>{const s=unitStat(u.id);
   return `<a class="item" href="#/unit/${u.id}"><span class="ico">${u.icon}</span><span class="grow"><b>${esc(u.name)}</b><div class="bar ${s.r!==null&&s.r<60?'red':''}" style="margin-top:4px"><i style="width:${s.r||0}%"></i></div></span><span class="muted">${s.r===null?'未練習':s.r+'%'}</span><span class="chev">›</span></a>`}).join('')}</div>`;
}
function vUnit(id){
  const u=UMAP[id];if(!u)return vLearn();const n=QS.filter(q=>q.u===id).length,cn=CARDS.filter(c=>c.u===id).length;
  return top(u.icon+' '+u.name,`題庫 ${n} 題・圖卡 ${cn} 張`,true)+
  `${u.k?`<div class="hook">💡 一句口訣:${esc(u.k)}</div>`:''}<div class="card notes">${u.notes.map(s=>`<h3>${esc(s[0])}</h3><ul>${s[1].map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`).join('')}</div>
  ${id==='u11'?'<a class="btn block" href="#/lore" style="margin-bottom:10px">🎴 看不懂背景?打開文言圖鑑</a>':''}
  <div class="grid2"><button class="btn pri" data-act="go" data-go="unit:${id}">練習 10 題</button><a class="btn" href="#/cards/${id}">圖卡</a></div>`;
}
/* ---------- 頁面:文言圖鑑 ---------- */
function vLore(){
  const got=AU.filter(a=>S.lore[a.id]).length;
  return top('文言圖鑑',`已收集 ${got}/${AU.length} 位・讀完按「收集」`)+seg('a')+
  `<div class="dex">${AU.map(a=>`<a class="mon ${S.lore[a.id]?'':'lock'}" href="#/author/${a.id}"><span class="rar ${a.r}">${a.r}</span>${S.lore[a.id]?'<span class="got">✅</span>':''}${avatar(a.av)}<div class="nm">${esc(a.name)}</div><div class="tt">${esc(a.title)}</div></a>`).join('')}</div>`;
}
function vAuthor(id){
  const a=AU.find(x=>x.id===id);if(!a)return vLore();
  const ws=TX.filter(t=>t.a===id);
  return top(a.name,a.era,true)+
  `<div class="card"><div class="profile">${avatar(a.av)}<div><span class="pill gold">${a.r}</span> <span class="pill">${esc(a.era)}</span><h2 style="margin:6px 0 2px">${esc(a.name)}</h2><div class="muted">${esc(a.title)}</div></div></div>
   <div class="bubble">${esc(a.persona)}</div>
   <h3>📖 人物故事</h3><p style="margin:4px 0 10px">${esc(a.story)}</p>
   <h3>⚔️ 技能(寫作特色)</h3><div class="tags">${a.traits.map(t=>`<span class="pill blue">${esc(t)}</span>`).join('')}</div>
   <h3>🎯 必考</h3><ul class="list">${a.exam.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
   <div class="hook">💡 記憶點:${esc(a.hook)}</div>
   ${ws.length?`<h3>代表選文</h3>${ws.map(t=>`<a class="item" href="#/text/${t.id}"><span class="ico">📜</span><span class="grow"><b>${esc(t.t)}</b><div class="muted">${esc(t.pitch)}</div></span><span class="chev">›</span></a>`).join('')}`:''}
  </div><button class="btn ${S.lore[id]?'':'pri'} block" data-act="collect" data-id="${id}">${S.lore[id]?'✅ 已收集(再按取消)':'我記住了,收集這張卡!'}</button>`;
}
function vTexts(){
  const got=TX.filter(t=>S.lore[t.id]).length;
  return top('各課重點',`已讀 ${got}/${TX.length} 篇`)+seg('t')+`<div class="card">${TX.map(t=>`<a class="item" href="#/text/${t.id}"><span class="ico">${S.lore[t.id]?'✅':'📜'}</span><span class="grow"><b>${esc(t.t)}</b> <span class="pill">${esc(t.g)}</span>${t.ver?` <span class="pill gold">${esc(t.ver)}</span>`:''}<div class="muted">${esc(t.pitch)}</div></span><span class="chev">›</span></a>`).join('')}</div>`;
}
function vText(id){
  const t=TX.find(x=>x.id===id);if(!t)return vTexts();const a=AU.find(x=>x.id===t.a);
  return top(t.t,t.src,true)+
  `<div class="card txt"><span class="pill">${esc(t.g)}</span>${t.ver?` <span class="pill gold">${esc(t.ver)}</span>`:''}
   <h2 style="margin:8px 0">🎬 ${esc(t.pitch)}</h2>
   <h3>🕰️ 當時發生什麼事</h3><p style="margin:4px 0 10px">${esc(t.bg)}</p>
   <h3>🎯 主旨</h3><p style="margin:4px 0 10px">${esc(t.theme)}</p>
   <h3>📌 考點</h3><ul class="list">${t.pts.map(p=>`<li>${esc(p)}</li>`).join('')}</ul>
   ${window.KWREL?window.KWREL(id):''}
   <div class="hook">💡 記憶點:${esc(t.hook)}</div>
   ${a?`<a class="item" href="#/author/${a.id}"><span style="width:52px;flex:none;border-radius:10px;overflow:hidden">${avatar(a.av)}</span><span class="grow"><b>作者:${esc(a.name)}</b><div class="muted">${esc(a.persona)}</div></span><span class="chev">›</span></a>`:''}
  </div><div class="grid2"><button class="btn ${S.lore[id]?'':'pri'}" data-act="collect" data-id="${id}">${S.lore[id]?'✅ 已讀':'我讀懂了'}</button><button class="btn" data-act="go" data-go="unit:u11">文言練習</button></div>`;
}
/* ---------- 頁面:練習 ---------- */
function vPractice(){
  const w=Object.keys(S.wrong).length,dw=dueWrong().length;
  return top('練習','選一種方式開始')+
  `<div class="card"><a class="item" data-act="go" data-go="daily"><span class="ico">☀️</span><span class="grow"><b>每日複習</b><div class="muted">${C.DAILY_COUNT} 題:到期錯題、文言和白話閱讀各 2 題、今日單元</div></span><span class="chev">›</span></a>
   <a class="item" data-act="go" data-go="wrong"><span class="ico">📕</span><span class="grow"><b>錯題複習</b><div class="muted">共 ${w} 題,今天到期 ${dw} 題・連續答對 2 次才移出</div></span><span class="chev">›</span></a>
   <a class="item" href="#/cards"><span class="ico">🃏</span><span class="grow"><b>圖卡測驗</b><div class="muted">翻卡自評,不熟的會更常出現</div></span><span class="chev">›</span></a>
   <a class="item" data-act="go" data-go="mock"><span class="ico">⏱️</span><span class="grow"><b>全真模擬</b><div class="muted">${Math.min(C.MOCK_COUNT,QS.length)} 題・${C.MOCK_MINUTES} 分鐘・照會考比例出題</div></span><span class="chev">›</span></a></div>
  <a class="card examcard" href="#/past"><span>📝</span><div class="grow"><b>歷屆試題</b><div class="muted">107 到 115 年原題,依題型或依年度作答</div></div><span class="chev">›</span></a>
  <a class="card examcard" href="#/exam"><span>🔥</span><div class="grow"><b>會考常考排行</b><div class="muted">照出題頻率挑題型練習</div></div><span class="chev">›</span></a>
  <div class="card"><h3>單元練習</h3><div class="grid2" style="margin-top:8px">${UNITS.map(u=>`<button class="btn" data-act="go" data-go="unit:${u.id}">${u.icon} ${esc(u.name)}</button>`).join('')}</div></div>
  ${w?`<div class="card"><h3>錯題本</h3><ul class="list">${Object.keys(S.wrong).filter(i=>QMAP[i]).slice(0,30).map(i=>`<li><span class="pill">${esc(UMAP[QMAP[i].u].name)}</span> ${esc(QMAP[i].q)}</li>`).join('')}</ul></div>`:''}`;
}
/* ---------- 測驗引擎 ---------- */
// 模擬考照會考比例出題:文言閱讀約 27%、白話閱讀約 37%
const EXW={u11:.27,u12:.37,u04:.07,u01:.03,u02:.03,u03:.03,u05:.05,u06:.05,u07:.03,u09:.04,u10:.02,u08:.01};
function examMix(n){const out=[],used=new Set();for(const u in EXW)shuffle(pool(u)).slice(0,Math.round(n*EXW[u])).forEach(q=>{out.push(q);used.add(q.id)});shuffle(QS).forEach(q=>{if(out.length<n&&!used.has(q.id)){out.push(q);used.add(q.id)}});return shuffle(out).slice(0,n)}
let Z=null,timer=null;
function start(go,dayKey){
  const [m,arg]=go.split(/:(.*)/);let list,title,instant=true,mins=0;
  if(m==='daily'){list=dailyList();title='每日複習'}
  else if(m==='wrong'){const dw=dueWrong();list=shuffle(dw.length?dw:Object.keys(S.wrong).filter(i=>QMAP[i]).map(i=>QMAP[i])).slice(0,20);title='錯題複習';if(!list.length){toast('目前沒有錯題,太棒了!');if(dayKey){setDone(dayKey[0],dayKey[1],1);render()}return}}
  else if(m==='unit'){list=shuffle(pick(pool(arg),10));title='單元練習:'+unitName(arg)}
  else if(m==='test'){list=shuffle(pick(pool(arg),C.WEEKLY_COUNT));title='週測:'+unitName(arg)}
  else if(m==='diag'){list=shuffle(UNITS.flatMap(u=>shuffle(pool(u.id)).slice(0,2))).slice(0,20);title='診斷測驗'}
  else if(m==='mock'){list=examMix(C.MOCK_COUNT);title='全真模擬';instant=false;mins=C.MOCK_MINUTES}
  else return;
  if(!list.length){toast('這個範圍還沒有題目');return}
  Z={mode:m,title,list,i:0,ans:[],instant,sid:rid(),ord:list.map(q=>shuffle(q.o.map((_,i)=>i))),t0:Date.now(),qs:Date.now(),end:mins?Date.now()+mins*6e4:0,dayKey,picked:null};
  clearInterval(timer);if(Z.end)timer=setInterval(tick,1000);
  location.hash='#/quiz';render();
}
function tick(){if(!Z||!Z.end)return clearInterval(timer);const left=Z.end-Date.now(),el=$('#clock');if(left<=0){clearInterval(timer);finish();return}if(el)el.textContent=Math.floor(left/6e4)+':'+String(Math.floor(left/1000)%60).padStart(2,'0')}
function vQuiz(){
  if(!Z)return vPractice();if(Z.done)return vResult();
  const q=Z.list[Z.i],ord=Z.ord[Z.i],pk=Z.picked,shown=pk!==null&&Z.instant;
  return `<div class="row" style="margin-bottom:10px"><button class="back" data-act="quit">✕</button><div class="grow"><div class="bar gold"><i style="width:${Z.i/Z.list.length*100}%"></i></div></div><span class="muted">${Z.i+1}/${Z.list.length}</span>${Z.end?`<span class="pill red" id="clock">–</span>`:''}</div>
  <div class="muted" style="margin-bottom:6px">${esc(Z.title)}・${esc(UMAP[q.u].name)}</div>
  ${q.p?`<div class="passage">${esc(PS[q.p])}</div>`:''}
  <div class="stem">${esc(q.q)}</div>
  ${ord.map((oi,k)=>{let c='';if(shown){if(oi===q.a)c='ok';else if(oi===pk)c='no'}else if(oi===pk)c='sel';
    return `<button class="opt ${c}" data-act="pick" data-i="${oi}" ${shown?'disabled':''}><b>${'ABCD'[k]}</b><span>${esc(q.o[oi])}</span></button>`}).join('')}
  ${shown?`<div class="expl"><b>${pk===q.a?'✅ 答對了':'❌ 正解:'+esc(q.o[q.a])}</b><br>${esc(q.e)}</div><button class="btn pri block sticky" data-act="next">${Z.i+1<Z.list.length?'下一題':'看結果'}</button>`:''}`;
}
function answer(oi){
  if(!Z||Z.picked!==null)return;const q=Z.list[Z.i],ok=oi===q.a;
  Z.picked=oi;Z.ans.push({q,ok,oi});record(q,ok,oi,Date.now()-Z.qs,Z);
  if(Z.instant)render();else next();
}
function next(){Z.picked=null;Z.qs=Date.now();if(Z.i+1<Z.list.length){Z.i++;render();window.scrollTo(0,0)}else finish()}
function finish(){
  clearInterval(timer);Z.done=true;Z.used=Math.round((Date.now()-Z.t0)/1000);
  const keyMap={daily:'daily',wrong:'wrong',unit:'unit',test:'test',mock:'mock',diag:'mock'},t=today();
  if(Z.dayKey)setDone(Z.dayKey[0],Z.dayKey[1],1);else{const d=dayOf(t);if(d&&tasksOf(d).some(x=>x[0]===keyMap[Z.mode])&&Z.mode!=='unit'&&Z.mode!=='test')setDone(t,keyMap[Z.mode],1)}
  flush();render();window.scrollTo(0,0);
}
function vResult(){
  const n=Z.ans.length,c=Z.ans.filter(a=>a.ok).length,r=n?Math.round(c/n*100):0,bad=Z.ans.filter(a=>!a.ok);
  const by={};Z.ans.forEach(a=>{const b=by[a.q.u]||(by[a.q.u]={n:0,c:0});b.n++;if(a.ok)b.c++});
  return top(Z.title,'作答結果')+
  `<div class="card hero center"><div class="num">${c}<span style="font-size:1.1rem"> / ${n}</span></div><div>正確率 ${r}%・用時 ${Math.floor(Z.used/60)} 分 ${Z.used%60} 秒</div><div class="muted">${r>=90?'太強了,保持下去!':r>=70?'不錯,把錯的弄懂就更穩。':'別灰心,錯題已自動加入錯題本,明天會再考你。'}</div></div>
  ${Object.keys(by).length>1?`<div class="card"><h3>各單元表現</h3>${Object.keys(by).map(u=>`<div class="row" style="margin-top:8px"><span style="width:7em">${esc(UMAP[u].name)}</span><div class="bar grow ${by[u].c/by[u].n<.6?'red':''}"><i style="width:${by[u].c/by[u].n*100}%"></i></div><span class="muted">${by[u].c}/${by[u].n}</span></div>`).join('')}</div>`:''}
  ${bad.length?`<div class="card"><h3>答錯的題目(${bad.length})</h3>${bad.map(a=>`<div style="padding:10px 0;border-top:1px dashed var(--line)">${a.q.p?`<details><summary class="muted">看文本</summary><div class="passage">${esc(PS[a.q.p])}</div></details>`:''}<b>${esc(a.q.q)}</b><div class="muted">你選:${esc(a.q.o[a.oi])}</div><div style="color:var(--green)">正解:${esc(a.q.o[a.q.a])}</div><div class="expl">${esc(a.q.e)}</div></div>`).join('')}</div>`:''}
  <div class="grid2"><a class="btn pri" href="#/home" data-act="endquiz">回今日任務</a><a class="btn" href="#/practice" data-act="endquiz">繼續練習</a></div>`;
}
/* ---------- 圖卡(Leitner 盒) ---------- */
const GAP=[0,1,3,7,14];let F=null;
function vCards(u){
  if(!F||F.u!==(u||'')){const t=today();
    const due=CARDS.filter(c=>(!u||c.u===u)&&(!S.cards[c.id]||S.cards[c.id].due<=t));
    F={u:u||'',list:shuffle(due).sort((a,b)=>((S.cards[a.id]||{}).box||0)-((S.cards[b.id]||{}).box||0)).slice(0,20),i:0,flip:false,ok:0};}
  const hd=top('圖卡測驗',u?UMAP[u].name:'全部單元',!!u);
  const chips=`<div class="tags"><a class="pill ${!u?'red':''}" href="#/cards">全部</a>${UNITS.filter(x=>CARDS.some(c=>c.u===x.id)).map(x=>`<a class="pill ${u===x.id?'red':''}" href="#/cards/${x.id}">${esc(x.name)}</a>`).join('')}</div>`;
  if(!F.list.length)return hd+chips+`<div class="card center"><div style="font-size:2rem">🎉</div>這個範圍今天沒有到期的圖卡。<div class="muted">不熟的卡明天會再出現。</div></div>`;
  if(F.i>=F.list.length)return hd+chips+`<div class="card center"><div style="font-size:2rem">🃏</div><h2>完成 ${F.list.length} 張</h2><div class="muted">記得 ${F.ok} 張,不熟 ${F.list.length-F.ok} 張</div></div><button class="btn pri block" data-act="cardsagain">再來一輪</button>`;
  const c=F.list[F.i],[b1,b2]=c.b.split('|');
  return hd+chips+`<div class="muted center">${F.i+1}/${F.list.length}・${esc(UMAP[c.u].name)}・點卡片翻面</div>
  <div class="flash ${F.flip?'flip':''}" data-act="flip"><div class="in"><div class="f fr">${esc(c.f)}</div><div class="f bk"><b>${esc(b1)}</b>${b2?`<span>${esc(b2)}</span>`:''}</div></div></div>
  ${F.flip?`<div class="grid2"><button class="btn" data-act="card" data-ok="0">😵 不熟</button><button class="btn pri" data-act="card" data-ok="1">😎 記得</button></div>`:`<button class="btn block" data-act="flip">翻面看答案</button>`}`;
}
function cardMark(ok){
  const c=F.list[F.i],t=today(),s=S.cards[c.id]||{box:0};
  s.box=ok?Math.min(4,s.box+1):0;s.due=addDays(t,ok?GAP[s.box]:1);S.cards[c.id]=s;S.act[t]=(S.act[t]||0)+1;
  if(ok)F.ok++;F.i++;F.flip=false;
  if(F.i>=F.list.length){const d=dayOf(t);if(d&&tasksOf(d).some(x=>x[0]==='cards'))setDone(t,'cards',1)}
  save();render();
}
/* ---------- 頁面:我的 ---------- */
function vMe(){
  const p=S.profile;
  return top('我的','個人資料・學習紀錄')+
  `<div class="card"><h3>個人資料</h3><div class="muted">老師的後台會用這些資料辨識你。可以用座號或代號,不一定要寫本名。</div>
   <div class="grid2"><div><label>班級</label><input id="pcls" value="${esc(p.cls)}" placeholder="例:901" maxlength="10"></div><div><label>座號</label><input id="pseat" value="${esc(p.seat)}" inputmode="numeric" placeholder="例:12" maxlength="4"></div></div>
   <label>姓名或代號</label><input id="pname" value="${esc(p.name)}" maxlength="20">
   <div class="grid2"><div><label>課本版本</label><select id="pver">${['','康軒','翰林','南一','其他'].map(v=>`<option ${p.ver===v?'selected':''} value="${v}">${v||'請選擇'}</option>`).join('')}</select></div><div><label>班級代碼(老師提供)</label><input id="pcode" value="${esc(p.code)}" maxlength="20" autocomplete="off"></div></div>
   <button class="btn pri block" style="margin-top:12px" data-act="saveprofile">儲存</button></div>
  <div class="card"><div class="row"><div class="grow"><h3>成績同步</h3><div class="muted">${C.API_URL?(S.queue.length?`有 ${S.queue.length} 筆尚未上傳(連上網路會自動補傳)`:'全部已上傳'):'單機模式:老師尚未設定後台,紀錄只存在這台裝置'}</div></div>${C.API_URL?'<button class="btn" data-act="sync">立即同步</button>':''}</div></div>
  <div class="card"><h3>各單元正確率</h3>${UNITS.map(u=>{const s=unitStat(u.id);return `<div class="row" style="margin-top:8px"><span style="width:8.5em;flex:none">${u.icon} ${esc(u.name)}</span><div class="bar grow ${s.r!==null&&s.r<60?'red':''}"><i style="width:${s.r||0}%"></i></div><span class="muted" style="width:5.5em;text-align:right">${s.r===null?'–':s.r+'%('+s.n+')'}</span></div>`}).join('')}</div>
  <div class="card"><h3>備份</h3><div class="muted">換手機前先匯出,到新手機再匯入。</div><div class="grid2" style="margin-top:8px"><button class="btn" data-act="export">匯出進度</button><label class="btn" style="margin:0;color:var(--ink);font-size:.97rem">匯入進度<input type="file" id="imp" accept="application/json,.json" hidden></label></div>
   <button class="btn block" style="margin-top:10px;color:var(--red)" data-act="reset">清除這台裝置的所有紀錄</button></div>
  <p class="muted center">加到主畫面:iPhone 用 Safari「分享 → 加入主畫面」;Android 用 Chrome「⋮ → 安裝應用程式」。</p>`;
}
/* ---------- 路由 ---------- */
function render(){
  const h=(location.hash||'#/home').slice(2).split('/'),r=h[0]||'home',a=h[1];
  const V={home:vHome,plan:vPlan,day:()=>vDay(a),learn:vLearn,unit:()=>vUnit(a),lore:vLore,author:()=>vAuthor(a),texts:vTexts,text:()=>vText(a),practice:vPractice,quiz:vQuiz,cards:()=>vCards(a),me:vMe};
  if(r!=='cards')F=null;
  app.innerHTML=(V[r]||(window.KWV&&window.KWV[r]&&(()=>window.KWV[r](a,{top,seg,esc})))||vHome)();
  const tab={home:'home',plan:'plan',day:'plan',learn:'learn',unit:'learn',lore:'learn',author:'learn',texts:'learn',text:'learn',practice:'practice',quiz:'practice',cards:'practice',me:'me',maps:'learn',exam:'practice',past:'practice'}[r]||'home';
  document.querySelectorAll('#tab a').forEach(x=>x.classList.toggle('on',x.dataset.t===tab));
  $('#tab').style.display=((r==='quiz'&&Z&&!Z.done)||(r==='past'&&a==='run'))?'none':'flex';
  if(Z&&Z.end&&!Z.done)tick();
}
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)});
app.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const act=el.dataset.act,d=el.dataset;
  if(act==='back'){history.length>1?history.back():(location.hash='#/home')}
  else if(act==='chk'){setDone(d.day,d.key,!isDone(d.day,d.key));render()}
  else if(act==='mark'){setDone(d.day,d.key,1)}
  else if(act==='go'){start(d.go,d.day?[d.day,d.key]:null)}
  else if(act==='pick'){answer(+d.i)}
  else if(act==='next'){next()}
  else if(act==='quit'){if(confirm('要離開這次測驗嗎?已作答的題目會保留紀錄。')){clearInterval(timer);Z=null;flush();location.hash='#/practice'}}
  else if(act==='endquiz'){Z=null}
  else if(act==='flip'){F.flip=!F.flip;render()}
  else if(act==='card'){cardMark(d.ok==='1')}
  else if(act==='cardsagain'){F=null;render()}
  else if(act==='collect'){if(S.lore[d.id])delete S.lore[d.id];else{S.lore[d.id]=today();toast('已收集!')}save();render()}
  else if(act==='saveprofile'){const p=S.profile;p.cls=$('#pcls').value.trim();p.seat=$('#pseat').value.trim();p.name=$('#pname').value.trim();p.ver=$('#pver').value;p.code=$('#pcode').value.trim();
    const t=today(),day=dayOf(t);if(day&&day.d===PLAN.start)setDone(t,'profile',1);save();toast('已儲存');render()}
  else if(act==='sync'){flush(true)}
  else if(act==='export'){const b=new Blob([JSON.stringify(S)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='國文116進度-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
  else if(act==='reset'){if(confirm('確定清除?這台裝置上的作答紀錄、錯題、圖卡進度都會消失,無法復原。')){localStorage.removeItem(KEY);S=def();render();toast('已清除')}}
});
app.addEventListener('change',e=>{
  if(e.target.id!=='imp'||!e.target.files[0])return;const fr=new FileReader();
  fr.onload=()=>{try{const s=JSON.parse(fr.result);if(!s.profile||!s.hist)throw 0;if(!confirm('匯入會覆蓋這台裝置目前的紀錄,確定嗎?'))return;S=Object.assign(def(),s);save();render();toast('匯入完成')}catch(x){toast('檔案格式不正確')}};
  fr.readAsText(e.target.files[0]);
});
// 給歷屆試題模式用的介面
window.KWAPI={render,toast,flush,pastLog:()=>S.past||(S.past={}),
  past(id,u,ok,p,ms,ss){const t=today(),P=S.past||(S.past={}),h=P[id]||(P[id]={n:0});h.n++;h.ok=ok?1:0;h.last=t;S.act[t]=(S.act[t]||0)+1;
    const pr=S.profile;S.queue.push({t:new Date().toISOString(),sid:pr.sid,c:pr.cls,s:pr.seat,n:pr.name,v:pr.ver,m:'past',u:u,q:id,ok:ok?1:0,p:p,ms:ms,ss:ss});save()},
  done(k){const t=today(),d=dayOf(t);if(d&&tasksOf(d).some(x=>x[0]===k))setDone(t,k,1)}};
document.title=C.TITLE;render();flush();
})();
