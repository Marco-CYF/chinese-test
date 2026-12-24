/* 原創 Q 版頭像產生器:依設定畫出 SVG(不使用任何外部圖片) */
window.avatar=function(av){
  av=av||{};const bg=av.bg||'#777',hat=av.hat||'bun';
  let hair='<path d="M27 47c-2-22 12-31 23-31s25 9 23 31c-4-9-10-15-23-15s-19 6-23 15z" fill="#2b2420"/>',top='';
  if(hat==='bun')top='<circle cx="50" cy="14" r="8" fill="#2b2420"/><rect x="39" y="12" width="22" height="3" rx="1.5" fill="#d9b36c"/>';
  if(hat==='guan')top='<rect x="40" y="5" width="20" height="14" rx="3" fill="#1d2a44"/><rect x="34" y="11" width="32" height="3" rx="1.5" fill="#d9b36c"/>';
  if(hat==='official')top='<rect x="36" y="6" width="28" height="13" rx="4" fill="#1b1b1f"/><rect x="12" y="13" width="24" height="4" rx="2" fill="#1b1b1f"/><rect x="64" y="13" width="24" height="4" rx="2" fill="#1b1b1f"/>';
  if(hat==='straw'){hair='';top='<path d="M12 36 50 6l38 30z" fill="#d9b36c" stroke="#a9813d" stroke-width="2" stroke-linejoin="round"/><path d="M26 36h48" stroke="#a9813d" stroke-width="2"/>';}
  if(hat==='helm'){hair='';top='<path d="M26 40c0-18 11-27 24-27s24 9 24 27z" fill="#8a2a22"/><rect x="24" y="37" width="52" height="5" rx="2" fill="#d9b36c"/><path d="M50 13V3" stroke="#d6452f" stroke-width="4" stroke-linecap="round"/>';}
  if(hat==='lady')top='<circle cx="34" cy="17" r="8" fill="#2b2420"/><circle cx="66" cy="17" r="8" fill="#2b2420"/><circle cx="50" cy="24" r="3" fill="#e0685e"/>';
  const beard=av.beard?'<path d="M43 66q7 13 14 0" fill="none" stroke="#4a4038" stroke-width="2.4" stroke-linecap="round"/><path d="M50 67v8" stroke="#4a4038" stroke-width="2.4" stroke-linecap="round"/>':'';
  return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" role="img">'+
   '<rect width="100" height="100" fill="'+bg+'"/><circle cx="50" cy="42" r="46" fill="#fff" opacity=".13"/>'+
   '<path d="M14 100c2-20 16-28 36-28s34 8 36 28z" fill="#fbf6ea"/><path d="M38 73l12 14 12-14" fill="none" stroke="'+bg+'" stroke-width="4" stroke-linejoin="round"/>'+
   '<circle cx="50" cy="47" r="23" fill="#f8dcc0"/>'+hair+top+
   '<ellipse cx="41" cy="50" rx="4" ry="5.5" fill="#2b2420"/><ellipse cx="59" cy="50" rx="4" ry="5.5" fill="#2b2420"/>'+
   '<circle cx="42.4" cy="48" r="1.6" fill="#fff"/><circle cx="60.4" cy="48" r="1.6" fill="#fff"/>'+
   '<circle cx="34" cy="57" r="4" fill="#f2a7a0" opacity=".7"/><circle cx="66" cy="57" r="4" fill="#f2a7a0" opacity=".7"/>'+
   '<path d="M46 60q4 4 8 0" fill="none" stroke="#7a3b30" stroke-width="2" stroke-linecap="round"/>'+beard+
   (av.prop?'<text x="80" y="92" font-size="24" text-anchor="middle">'+av.prop+'</text>':'')+'</svg>';
};
