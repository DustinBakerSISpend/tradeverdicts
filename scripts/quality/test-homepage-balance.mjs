// Regression: every desktop homepage row must balance its real content, not just have no overflow.
const fs=await import('node:fs');const assert=(await import('node:assert/strict')).default;
const cdp=process.env.TV_CDP_URL||'http://127.0.0.1:62506';const base=process.env.TV_PREVIEW_URL||'http://127.0.0.1:62513';
const t=await(await fetch(cdp+'/json/new?about:blank',{method:'PUT'})).json();const w=new WebSocket(t.webSocketDebuggerUrl);
await new Promise(r=>w.addEventListener('open',r,{once:true}));let i=0;const p=new Map();
w.onmessage=e=>{const x=JSON.parse(e.data);if(x.id&&p.has(x.id)){p.get(x.id)(x.result);p.delete(x.id)}};
const c=(method,params={})=>new Promise(r=>{let id=++i;p.set(id,r);w.send(JSON.stringify({id,method,params}))});
await c('Page.enable');const ev=async expression=>(await c('Runtime.evaluate',{expression,returnByValue:true})).result.value;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const results=[],errors=[];
try{for(const width of [1440,1125,900,850,768,390]){
 await c('Emulation.setDeviceMetricsOverride',{width,height:950,deviceScaleFactor:1,mobile:width<500});
 for(const route of ['/','/nba/','/mlb/','/nhl/']){
  await c('Page.navigate',{url:base+route});
  let ready=false;for(let j=0;j<120;j++){ready=await ev("location.pathname==="+JSON.stringify(route)+"&&document.readyState==='complete'&&!!document.querySelector('.home-primary-grid')").catch(()=>false);if(ready)break;await sleep(150)}
  if(!ready){errors.push(route+' '+width+' readiness timeout');continue}
  await sleep(250);
  const data=JSON.parse(await ev(`JSON.stringify({width:innerWidth,overflow:document.documentElement.scrollWidth-innerWidth,grids:[...document.querySelectorAll('.home-primary-grid,.home-secondary-grid')].map(g=>({name:g.className,columns:getComputedStyle(g).gridTemplateColumns,items:[...g.children].map(col=>({name:col.className,bottom:Math.round(col.lastElementChild.getBoundingClientRect().bottom),top:Math.round(col.firstElementChild.getBoundingClientRect().top),height:Math.round(col.lastElementChild.getBoundingClientRect().bottom-col.firstElementChild.getBoundingClientRect().top)}))})),angles:document.querySelectorAll('.home-discovery .tv-angle-preview').length,angleColumns:getComputedStyle(document.querySelector('.home-discovery .tv-angle-previews')).gridTemplateColumns,featureCount:document.querySelectorAll('.editorial-feature').length,topFeatureCount:document.querySelectorAll('.home-primary-grid .editorial-feature').length,reportedCount:[...document.querySelectorAll('.home-primary-grid .tv-ledger-title')].filter(e=>/\(reported\)/i.test(e.innerText)).length,ledgerCount:document.querySelectorAll('.tv-ledger').length,brokenImages:[...document.images].filter(x=>x.complete&&!x.naturalWidth).map(x=>x.src)})`));
  let gaps=data.grids.map(g=>Math.abs(g.items[0].bottom-g.items[1].bottom));
  if(width>850)for(let j=0;j<gaps.length;j++){if(gaps[j]>200)errors.push(route+' '+width+' row '+j+' blank gap '+gaps[j]+'px')}
  if(data.overflow>1||data.angles!==3||data.ledgerCount!==1||data.brokenImages.length)errors.push(route+' '+width+' structural check failed '+JSON.stringify(data));
  if(data.topFeatureCount!==((route==="/"||route==="/nba/")?2:1))errors.push(route+' '+width+' featured article not in top editorial column');
  if(width<=850&&data.grids[0].items[1].top>=data.grids[0].items[0].top)errors.push(route+' '+width+' editorial should precede ledger on mobile');
  if(route==='/nba/'&&data.reportedCount!==1)errors.push(route+' '+width+' reported trade labels missing: '+data.reportedCount);
  if(data.featureCount!==((route==="/"||route==="/nba/")?2:1))errors.push(route+' '+width+' featured article missing/duplicated');
  results.push({route,...data,gaps});console.log(route,width,'gaps:',gaps.join(','),'overflow:',data.overflow);
  if(width===1125&&route==='/mlb/'){const s=await c('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,fromSurface:true,clip:{x:0,y:360,width:1125,height:1600,scale:1}});if(s?.data&&process.env.TEMP)fs.writeFileSync(process.env.TEMP+'/tv-mlb-rebalanced-desktop.png',Buffer.from(s.data,'base64'))}
 }
}}finally{w.close();await fetch(cdp+'/json/close/'+t.id)}
const report={results,errors};if(process.env.TEMP)fs.writeFileSync(process.env.TEMP+'/tv-home-balance-after.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({checks:results.length,errors}));assert.equal(errors.length,0,'Desktop page balance regression');
