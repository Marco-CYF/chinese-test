/* 會考常考排行。資料來源:逐點通「題目分布分析」,103~115 年正式會考國文科。
   每列:[題型, 13 年總題數, 全國平均答對率, 對應本站單元, 近三年題數(113,114,115)或 null]
   「做原題」會進入站內的歷屆試題(107~115 年),依 PC 對應到歷屆試題的分類。 */
(function(){
const PC={'古文閱讀理解':0,'文言詞義':0,'韻文賞析':0,'韻文閱讀理解':0,'說明文閱讀':1,'文學作品閱讀':1,'議論文閱讀':1,'抒情文理解':1,'多元文本閱讀':1,'圖表判讀':1,'寫作特色分析':1,'修辭辨識':1,'字形字音字義':2,'語詞使用':3,'六書造字':4,'書體碑帖':4,'標點符號':5,'語句邏輯':6,'句型結構':6,'應用文':7};
const AVG=[['白話閱讀',16.8,'#2f5d7c'],['文言閱讀',12.3,'#b5352c'],['語法修辭',3.4,'#3d7a52'],['詞語成語',3,'#b98a2b'],['語文常識',2.7,'#7a4b6b'],['字音字形',2.5,'#55606b'],['寫作手法',2.2,'#4f7d73'],['素養題組',1.5,'#9a5b1e'],['文言字詞',1.2,'#8a2a22']];
const ROWS=[
['古文閱讀理解',132,53,'u11',[10,9,8]],['說明文閱讀',84,72,'u12',[10,9,13]],['文學作品閱讀',61,71,'u12',[6,5,3]],['議論文閱讀',49,70,'u12',null],
['語詞使用',39,66,'u04',[1,2,1]],['字形字音字義',33,63,'u01,u02',[3,2,3]],['語句邏輯',27,73,'u06',null],['寫作特色分析',25,65,'u05',null],
['圖表判讀',19,72,'u12',null],['多元文本閱讀',19,80,'u12',null],['應用文',17,66,'u10',null],['文言詞義',16,50,'u03',null],
['韻文賞析',15,61,'u09',null],['韻文閱讀理解',13,59,'u09',null],['標點符號',10,73,'u06',null],['六書造字',10,68,'u07',null],
['書體碑帖',8,75,'u07',null],['抒情文理解',6,73,'u12',null],['句型結構',4,55,'u06',null],['修辭辨識',3,71,'u05',null]];
const EVERY=['古文閱讀理解','說明文閱讀','文學作品閱讀','語詞使用','字形字音字義'];
window.KWV=window.KWV||{};
window.KWV.exam=(tab,H)=>{
  const esc=H.esc,hard=tab==='hard',tot=AVG.reduce((s,a)=>s+a[1],0),mx=ROWS[0][1];
  const rows=(hard?ROWS.filter(r=>r[1]>=2).slice().sort((a,b)=>a[2]-b[2]):ROWS);
  return H.top('會考常考排行','103 到 115 年・共 13 次會考')+
  `<div class="card"><h3>一份考卷平均 45.7 題,長這樣</h3><div class="stack">${AVG.map(a=>`<i style="flex:${a[1]};background:${a[2]}"></i>`).join('')}</div>
   <div class="legend">${AVG.map(a=>`<span><i style="background:${a[2]}"></i>${esc(a[0])} ${a[1]} 題</span>`).join('')}</div>
   <div class="hook">閱讀就佔了 ${Math.round((16.8+12.3)/tot*100)}%。其中古文閱讀題數最多、答對率最低,最值得花時間。</div></div>
  <div class="seg seg2"><a href="#/exam" class="${hard?'':'on'}">最常考</a><a href="#/exam/hard" class="${hard?'on':''}">大家最常錯</a></div>
  ${rows.map((r,i)=>`<div class="card exrow"><div class="row"><span class="rank ${i<3?'top':''}">${i+1}</span><div class="grow"><b>${esc(r[0])}</b>${EVERY.includes(r[0])?' <span class="pill red">年年考</span>':''}
    <div class="bar ${r[2]<60?'red':'gold'}" style="margin-top:5px"><i style="width:${r[1]/mx*100}%"></i></div></div><div class="exn"><b>${r[1]}</b><span>題</span></div></div>
   <div class="row exmeta"><span class="pill ${r[2]<60?'red':''}">全國答對 ${r[2]}%</span>${r[4]?`<span class="muted">近三年 ${r[4].join('、')} 題</span>`:''}<span class="grow"></span>
    <button class="btn sm" data-act="go" data-go="unit:${r[3]}">練習</button><a class="btn sm pri" href="#/past/c${PC[r[0]]}">做原題</a></div></div>`).join('')}
  <p class="muted center">「做原題」是 107 到 115 年的會考原題;「練習」是本站照題型另外出的題目。</p>`;
};
})();
