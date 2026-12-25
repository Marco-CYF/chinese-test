/* 歷屆試題模式:題目以試題本原樣的圖片呈現,作答後對照官方答案。
   網址:#/past 首頁、#/past/c3 依分類、#/past/y115 依年度、#/past/w 重做錯題、#/past/run 作答中 */
(function(){
const P=window.PAST;if(!P)return;
const CATS=P.cats,YEARS=Object.keys(P.y).map(Number).sort((a,b)=>b-a);
const CU=['u11','u12','u01','u04','u07','u06','u06','u10'],ICON=['📜','📰','🔊','🧩','🀄','✒️','🧹','✉️'];
const pid=(y,n)=>'p'+y+'-'+String(n).padStart(2,'0');
const ALL=[];YEARS.forEach(y=>{const d=P.y[y];for(let n=1;n<=d.a.length;n++)ALL.push({y,n,c:+d.c[n-1],a:'ABCD'.indexOf(d.a[n-1]),id:pid(y,n)})});
const groupOf=(y,n)=>{const g=P.y[y].g;for(let i=0;i<g.length;i++)if(n>=g[i][0]&&n<=g[i][1])return i+1;return 0};
const packs={};
function load(y){
  return packs[y]||(packs[y]=fetch('past/'+y+'.bin').then(r=>{if(!r.ok)throw new Error('no pack');return r.arrayBuffer()}).then(buf=>{
    const d=P.y[y],u={};let off=0;const names=d.g.map((_,k)=>'g'+(k+1)).concat(Array.from({length:d.a.length},(_,k)=>'q'+(k+1)));
    names.forEach((nm,k)=>{u[nm]=URL.createObjectURL(new Blob([buf.slice(off,off+d.L[k])],{type:'image/webp'}));off+=d.L[k]});return u;
  }).catch(e=>{delete packs[y];throw e}));
}
function fill(){document.querySelectorAll('img[data-py]').forEach(im=>{const y=im.dataset.py,k=im.dataset.pk;im.removeAttribute('data-py');
  load(y).then(u=>{im.src=u[k]}).catch(()=>{im.replaceWith(Object.assign(document.createElement('div'),{className:'card muted',textContent:'題目圖片載入失敗。請確認已連上網路,或 past 資料夾已上傳。'}))})})}
const log=()=>window.KWAPI.pastLog();
const stat=list=>{const L=log();let n=0,c=0,w=0;list.forEach(q=>{const h=L[q.id];if(h){n++;if(h.ok)c++;else w++}});return{n,c,w}};
let Z=null;
function start(title,list,mode){if(!list.length){window.KWAPI.toast('這個範圍沒有題目');return}
  Z={title,list,mode,i:0,pick:null,ans:[],sid:Math.random().toString(36).slice(2,10),qs:Date.now(),t0:Date.now()};location.hash='#/past/run';window.KWAPI.render();window.scrollTo(0,0)}
function byCat(c){const L=log(),qs=ALL.filter(q=>q.c===c);
  const rank=q=>{const h=L[q.id];return h?(h.ok?2:1):0};          // 沒做過的優先,其次是答錯的
  return qs.slice().sort((a,b)=>rank(a)-rank(b)||b.y-a.y||a.n-b.n).slice(0,10)}
function vHub(H){
  const L=log(),all=stat(ALL),wrong=ALL.filter(q=>L[q.id]&&!L[q.id].ok);
  const cats=CATS.map((c,i)=>({c,i,qs:ALL.filter(q=>q.c===i)})).sort((a,b)=>b.qs.length-a.qs.length);
  return H.top('歷屆試題','107 到 115 年・共 '+ALL.length+' 題・題目與試題本相同')+
  `<div class="card grid3"><div class="stat"><b>${all.n}</b><span>已作答</span></div><div class="stat"><b>${all.n?Math.round(all.c/all.n*100)+'%':'–'}</b><span>答對率</span></div><div class="stat"><b>${wrong.length}</b><span>待訂正</span></div></div>
  ${wrong.length?`<button class="btn pri block" style="margin-bottom:12px" data-pact="w">重做答錯的 ${wrong.length} 題</button>`:''}
  <div class="card"><h3>依題型做(題數多的排前面)</h3>${cats.map(x=>{const s=stat(x.qs);return `<a class="item" data-pact="c" data-c="${x.i}"><span class="ico">${ICON[x.i]}</span><span class="grow"><b>${H.esc(x.c)}</b><div class="bar" style="margin-top:4px"><i style="width:${s.n/x.qs.length*100}%"></i></div></span><span class="muted">${s.n}/${x.qs.length}</span><span class="chev">›</span></a>`}).join('')}</div>
  <div class="card"><h3>依年度做整份</h3><div class="grid3" style="margin-top:8px">${YEARS.map(y=>{const s=stat(ALL.filter(q=>q.y===y));return `<button class="btn" data-pact="y" data-y="${y}">${y} 年<small class="ysub">${s.n}/${P.y[y].a.length}</small></button>`}).join('')}</div></div>
  <p class="muted center">題型是程式依題目文字自動分的,少數可能分錯。答案為各年度公布的參考答案。</p>`;
}
function vRun(H){
  if(!Z)return vHub(H);if(Z.i>=Z.list.length)return vDone(H);
  const q=Z.list[Z.i],g=groupOf(q.y,q.n),pk=Z.pick,shown=pk!==null;
  setTimeout(fill,0);
  return `<div class="row" style="margin-bottom:10px"><button class="back" data-pact="quit">✕</button><div class="grow"><div class="bar gold"><i style="width:${Z.i/Z.list.length*100}%"></i></div></div><span class="muted">${Z.i+1}/${Z.list.length}</span></div>
  <div class="muted" style="margin-bottom:6px">${H.esc(Z.title)}・<b>${q.y} 年第 ${q.n} 題</b>・${H.esc(CATS[q.c])}</div>
  ${g?`<details class="pgroup" open><summary>題組文章(第 ${P.y[q.y].g[g-1].join('–')} 題共用,點這裡收合)</summary><div class="pwrap"><img class="pimg" data-pact="zoom" data-py="${q.y}" data-pk="g${g}" alt="題組文章"></div></details>`:''}
  <div class="pwrap"><img class="pimg" data-pact="zoom" data-py="${q.y}" data-pk="q${q.n}" alt="${q.y} 年第 ${q.n} 題"></div><div class="muted zhint">字太小?點一下題目可以放大,再點一下縮回。</div>
  <div class="abcd">${'ABCD'.split('').map((l,i)=>`<button class="${shown?(i===q.a?'ok':i===pk?'no':''):''}" data-pact="pick" data-i="${i}" ${shown?'disabled':''}>${l}</button>`).join('')}</div>
  ${shown?`<div class="expl"><b>${pk===q.a?'✅ 答對了':'❌ 答錯了'}</b>,參考答案是 ${'ABCD'[q.a]}。</div><button class="btn pri block" data-pact="next">${Z.i+1<Z.list.length?'下一題':'看結果'}</button>`:''}`;
}
function vDone(H){
  const n=Z.ans.length,c=Z.ans.filter(a=>a.ok).length,bad=Z.ans.filter(a=>!a.ok),used=Math.round((Date.now()-Z.t0)/1000);
  return H.top(Z.title,'作答結果')+`<div class="card hero center"><div class="num">${c}<span style="font-size:1.1rem"> / ${n}</span></div><div>答對率 ${n?Math.round(c/n*100):0}%・用時 ${Math.floor(used/60)} 分 ${used%60} 秒</div></div>
  ${bad.length?`<div class="card"><h3>答錯的題目</h3><div class="tags">${bad.map(a=>`<span class="pill red">${a.q.y} 年第 ${a.q.n} 題</span>`).join('')}</div><button class="btn pri block" style="margin-top:10px" data-pact="redo">馬上重做這 ${bad.length} 題</button></div>`:''}
  <div class="grid2"><a class="btn" href="#/past" data-pact="end">回歷屆試題</a><a class="btn" href="#/home" data-pact="end">回今日任務</a></div>`;
}
window.KWV=window.KWV||{};
window.KWV.past=(a,H)=>{
  if(a==='run')return vRun(H);
  if(a&&a[0]==='c'&&CATS[+a.slice(1)]){setTimeout(()=>start(CATS[+a.slice(1)],byCat(+a.slice(1)),'cat'),0);return H.top('歷屆試題','準備題目中…')}
  if(a&&a[0]==='y'&&P.y[a.slice(1)]){const y=+a.slice(1);setTimeout(()=>start(y+' 年整份',ALL.filter(q=>q.y===y).sort((x,z)=>x.n-z.n),'year'),0);return H.top('歷屆試題','準備題目中…')}
  return vHub(H);
};
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-pact]');if(!el)return;const act=el.dataset.pact,L=log();
  if(act==='c')start(CATS[+el.dataset.c],byCat(+el.dataset.c),'cat');
  else if(act==='y'){const y=+el.dataset.y;start(y+' 年整份',ALL.filter(q=>q.y===y).sort((x,z)=>x.n-z.n),'year')}
  else if(act==='w')start('訂正錯題',ALL.filter(q=>L[q.id]&&!L[q.id].ok).slice(0,20),'wrong');
  else if(act==='redo')start('訂正錯題',Z.ans.filter(a=>!a.ok).map(a=>a.q),'wrong');
  else if(act==='pick'&&Z&&Z.pick===null){const q=Z.list[Z.i],i=+el.dataset.i,ok=i===q.a;Z.pick=i;Z.ans.push({q,ok});
    window.KWAPI.past(q.id,CU[q.c],ok,i,Date.now()-Z.qs,Z.sid);window.KWAPI.render()}
  else if(act==='next'){Z.pick=null;Z.qs=Date.now();Z.i++;if(Z.i>=Z.list.length){window.KWAPI.done('past');window.KWAPI.flush()}window.KWAPI.render();window.scrollTo(0,0)}
  else if(act==='quit'){if(confirm('要離開嗎?已作答的題目會保留紀錄。')){Z=null;window.KWAPI.flush();location.hash='#/past'}}
  else if(act==='end'){Z=null}
  else if(act==='zoom'){el.classList.toggle('big')}
});
})();
