import assert from "node:assert/strict";
const dev=process.env.TV_CDP_URL||"http://127.0.0.1:62506";
const site=process.env.TV_SITE_URL||"http://127.0.0.1:62504";
const publicRelease=process.env.TV_PUBLIC_RELEASE==="1"||site.includes("tradeverdicts.com");
const target=await(await fetch(dev+"/json/new?about:blank",{method:"PUT"})).json();
const ws=new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r=>ws.addEventListener("open",r,{once:true}));
let seq=0,errors=[];
const pending=new Map();
ws.onmessage=e=>{const x=JSON.parse(e.data);if(x.id&&pending.has(x.id)){pending.get(x.id)(x);pending.delete(x.id);}else if(x.method==="Runtime.exceptionThrown"){errors.push(x.params.exceptionDetails?.exception?.description||x.params.exceptionDetails?.text);}};
const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,x=>x.error?reject(x.error):resolve(x.result));ws.send(JSON.stringify({id,method,params}));});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ev=async expression=>{const r=await call("Runtime.evaluate",{expression,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
async function waitFor(check,label,timeout=45000){
 const until=Date.now()+timeout;
 while(Date.now()<until){try{const result=await check();if(result)return result;}catch{}await sleep(150);}
 throw Error("Timeout: "+label);
}
async function open(path,input){
 await call("Page.navigate",{url:site+path});
 await waitFor(()=>ev("location.pathname==="+JSON.stringify(path)+"&&document.readyState!=='loading'&&!!document.querySelector("+JSON.stringify(input)+")"),path);
 await sleep(300);
}
async function type(input,query){
 await ev("(()=>{const i=document.querySelector("+JSON.stringify(input)+");i.focus();i.value="+JSON.stringify(query)+";i.dispatchEvent(new Event('input',{bubbles:true}));})()");
}
async function enter(){
 const key={key:"Enter",code:"Enter",windowsVirtualKeyCode:13,nativeVirtualKeyCode:13};
 await call("Input.dispatchKeyEvent",{type:"keyDown",...key,text:"\r",unmodifiedText:"\r"});
 await call("Input.dispatchKeyEvent",{type:"keyUp",...key});
}
const failures=[],checks=[];
async function check(label,fn){try{const data=await fn();checks.push({label,data});console.log(JSON.stringify({label,PASS:data}));}catch(e){failures.push({label,error:String(e),page:await ev("location.href").catch(()=>null),status:await ev("document.querySelector('#gm-search-status,#draft-status,#master-status,#player-count,#nhl-player-count,#liveResultCount')?.textContent").catch(()=>null)});console.log(JSON.stringify(failures.at(-1)));}}
const exactCases=[
 ["/gms/","#gm-q","Kwesi Adofo-Mensah","/gms/kwesi-adofo-mensah/"],
 ["/nba/gms/","#gm-q","Jerry West","/nba/gms/jerry-west/"],
 ["/mlb/gms/","#gm-q","Theo Epstein","/mlb/gms/theo-epstein/"],
 ["/nhl/gms/","#gm-q","Sam Pollock","/nhl/gms/sam-pollock/"],
 ["/draft/","#draft-q","Blake Brandel","/draft/2020/203-blake-brandel/"],
 ["/nba/draft/","#draft-q","Michael Jordan","/nba/draft/1984/3-michael-jordan/"],
 ["/mlb/draft/","#draft-q","Joe Mauer","/mlb/draft/2001/1-joe-mauer/"],
 ["/nhl/draft/","#draft-q","Gavin McKenna","/nhl/draft/2026/1-gavin-mckenna/"],
 ["/players/","#playerSearch","Blake Brandel","/players/blake-brandel/"],
 ["/nba/players/","#playerSearch","Michael Jordan","/nba/players/michael-jordan/"],
 ["/mlb/players/","#player-filter","Joe Mauer","/mlb/players/joe-mauer/"],
 ["/nhl/players/","#nhl-player-filter","Gavin McKenna","/nhl/players/gavin-mckenna/"],
];
try{
 await call("Page.enable");await call("Runtime.enable");
 if(process.env.TV_SEARCH_TEST_MODE!=="forms"){
 for(let [path,input,query,expected] of exactCases){
  if(publicRelease&&["/mlb/gms/","/mlb/draft/"].includes(path))continue;
  if(publicRelease&&path==="/mlb/players/"){query="Nolan Ryan";expected="/mlb/players/nolan-ryan/";}
  await check(path+" "+query,async()=>{await open(path,input);await type(input,query);await enter();await waitFor(()=>ev("location.pathname==="+JSON.stringify(expected)+"&&document.readyState!=='loading'"),expected);return await ev("({path:location.pathname,h:document.querySelector('h1')?.textContent})");});
 }
 await check("GM multiple results, no arbitrary navigation",async()=>{
  await open("/gms/","#gm-q");await type("#gm-q","vikings");await enter();
  const result=await waitFor(()=>ev("(()=>{const links=[...document.querySelectorAll('#gm-cards a:not([hidden])')];return links.length>1&&document.activeElement===links[0]?{count:links.length,focus:links[0].href,pathname:location.pathname}:null})()"),"multiple GM results");
  assert.equal(result.pathname,"/gms/");assert.ok(await ev("document.querySelector('#gm-browse').hidden"));return result;
 });
 await check("GM zero and reset",async()=>{
  await open("/gms/","#gm-q");await type("#gm-q","zzzznotanexecutive");await enter();
  assert.equal(await ev("location.pathname"),"/gms/");assert.match(await ev("document.querySelector('#gm-search-status').textContent"),/^0 matching executives/);
  await type("#gm-q","");assert.equal(await ev("document.querySelector('#gm-browse').hidden"),false);return "no navigation; reset restored team browse";
 });
 await check("Master exact GM",async()=>{
  await open("/master-search/","#master-query");
  await ev("document.querySelector('#master-league').value='nfl';document.querySelector('#master-type').value='executive'");
  await type("#master-query","kwesi adofo mensah");await enter();
  await waitFor(()=>ev("location.pathname==='/gms/kwesi-adofo-mensah/'&&document.readyState!=='loading'"),"master GM");return await ev("location.pathname");
 });
 await check("Draft multiple",async()=>{
  await open("/draft/","#draft-q");await type("#draft-q","2021");await enter();
  const result=await waitFor(()=>ev("(()=>{const links=[...document.querySelectorAll('#draft-results a')];return links.length>1&&document.activeElement===links[0]?{count:links.length,pathname:location.pathname}:null})()"),"multiple picks");assert.equal(result.pathname,"/draft/");return result;
 });
 }
 if(process.env.TV_SEARCH_TEST_MODE!=="directories"){
 for(const [home,search,input,query,followup,resultSelector,statusSelector] of [
  ["/","/search/","#q","Herschel Walker","Randy Moss","#resultsGrid a","#resultsTitle"],
  ["/nba/","/nba/search/","#q","Luka Doncic","Kareem Abdul-Jabbar","#resultsGrid a","#resultsTitle"],
  ["/mlb/","/mlb/search/","#q","Nolan Ryan","Ryne Sandberg","#resultsGrid a","#resultsTitle"],
  ["/nhl/","/nhl/search/","#nhl-query","Wayne Gretzky","Mark Messier","#nhl-results a","#nhl-status"]
 ]){
  await check(home+" home and search Enter",async()=>{
   await open(home,"#siteSearch");await type("#siteSearch",query);await enter();
   await waitFor(()=>ev("location.pathname==="+JSON.stringify(search)+"&&new URL(location.href).searchParams.get('q')==="+JSON.stringify(query)+"&&document.readyState!=='loading'"),search+" initial navigation");
   const initial=await waitFor(()=>ev("document.querySelectorAll("+JSON.stringify(resultSelector)+").length||null"),search+" results");
   await type(input,followup);await enter();
   await waitFor(()=>ev("new URL(location.href).searchParams.get('q')==="+JSON.stringify(followup)+"&&document.readyState!=='loading'"),search+" follow-up query");
   const count=await waitFor(()=>ev("document.querySelectorAll("+JSON.stringify(resultSelector)+").length||null"),search+" updated results");
   return {initial,count,status:await ev("document.querySelector("+JSON.stringify(statusSelector)+")?.textContent")};
  });
 }
 await check("MLB other clubs exact key navigation",async()=>{
  await open("/mlb/other-clubs/","#club-filter");
  const item=await ev("(()=>{const a=[...document.querySelectorAll('[data-club]')].find(a=>[...document.querySelectorAll('[data-club]')].filter(b=>b.dataset.club===a.dataset.club).length===1);return {q:a.dataset.club,path:new URL(a.href).pathname}})()");
  await type("#club-filter",item.q);await enter();await waitFor(()=>ev("location.pathname==="+JSON.stringify(item.path)+"&&document.readyState!=='loading'"),item.path);return item;
 });
 }
 if(publicRelease)await check("Private MLB routes remain closed",async()=>{const paths=["/mlb/draft/","/mlb/gms/","/mlb/draft/data/search.json/"];const statuses=await Promise.all(paths.map(async path=>(await fetch(site+path,{redirect:"manual"})).status));assert.deepEqual(statuses,[404,404,404]);return statuses;});
 await check("Mobile GM search layout and Enter",async()=>{await call("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});await open("/gms/","#gm-q");assert.ok(await ev("document.documentElement.scrollWidth-document.documentElement.clientWidth<=2"));await type("#gm-q","Kwesi Adofo Mensah");await enter();await waitFor(()=>ev("location.pathname==='/gms/kwesi-adofo-mensah/'&&document.readyState!=='loading'"),"mobile executive");return "390px; no horizontal overflow; direct navigation";});
}finally{ws.close();await fetch(dev+"/json/close/"+target.id);}
console.log(JSON.stringify({checks:checks.length,failures,scriptErrors:errors}));
if(failures.length||errors.length)process.exitCode=1;
